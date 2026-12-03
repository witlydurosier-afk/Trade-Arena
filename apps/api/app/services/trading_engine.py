import asyncio
import json
import random
from datetime import datetime
from typing import Dict, Any, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status
from app.models.tournament import ContestAccount
from app.models.trading import Position, Order, AuditBreachLog

# Standard contract sizes
LOT_SIZES = {
    "EURUSD": 100000.0,
    "GBPUSD": 100000.0,
    "USDJPY": 100000.0,
    "BTCUSD": 1.0,
    "ETHUSD": 10.0,
    "US100": 20.0,
    "XAUUSD": 100.0,  # 100 oz of Gold
}

class TradingEngine:
    """
    In-memory high-performance trading engine for VANTEX Trading Arena.
    Simulates ticks, checks margins, executes orders, tracks Trailing Drawdown,
    and enforces immediate breach liquidation.
    """
    _instance = None
    _quotes: Dict[str, Dict[str, float]] = {
        "EURUSD": {"bid": 1.08500, "ask": 1.08515, "spread": 0.00015},
        "GBPUSD": {"bid": 1.29200, "ask": 1.29220, "spread": 0.00020},
        "BTCUSD": {"bid": 68450.0, "ask": 68470.0, "spread": 20.0},
        "ETHUSD": {"bid": 3480.00, "ask": 3481.50, "spread": 1.50},
        "US100":  {"bid": 19800.0, "ask": 19802.5, "spread": 2.50},
        "XAUUSD": {"bid": 2735.00, "ask": 2735.50, "spread": 0.50},
    }

    @classmethod
    def get_quotes(cls) -> Dict[str, Dict[str, float]]:
        return cls._quotes

    @classmethod
    def get_symbol_price(cls, symbol: str) -> Dict[str, float]:
        symbol = symbol.upper()
        if symbol not in cls._quotes:
            # Default fallback for unlisted pairs
            cls._quotes[symbol] = {"bid": 100.00, "ask": 100.05, "spread": 0.05}
        return cls._quotes[symbol]

    @classmethod
    def update_tick(cls, symbol: str, bid: float, ask: float):
        symbol = symbol.upper()
        cls._quotes[symbol] = {"bid": bid, "ask": ask, "spread": round(ask - bid, 5)}

    @classmethod
    def simulate_next_tick(cls, symbol: str) -> Dict[str, float]:
        """Realistic slight price movement simulation for demo testing."""
        symbol = symbol.upper()
        current = cls.get_symbol_price(symbol)
        spread = current["spread"]
        
        # Volatility scale
        volatility = current["bid"] * 0.0002  # 0.02% move
        delta = random.uniform(-volatility, volatility)
        
        new_bid = max(0.0001, round(current["bid"] + delta, 5 if "USD" in symbol and "BTC" not in symbol else 2))
        new_ask = round(new_bid + spread, 5 if "USD" in symbol and "BTC" not in symbol else 2)
        
        cls._quotes[symbol] = {"bid": new_bid, "ask": new_ask, "spread": spread}
        return cls._quotes[symbol]

    @classmethod
    def get_historical_candles(
        cls,
        symbol: str = "EURUSD",
        timeframe: str = "1m",
        limit: int = 150
    ) -> List[Dict[str, Any]]:
        """
        Generates realistic historical OHLCV bars leading up to the current price.
        """
        symbol = symbol.upper()
        current = cls.get_symbol_price(symbol)
        current_price = current["bid"]

        tf_map = {
            "1m": 60,
            "5m": 300,
            "15m": 900,
            "1h": 3600,
            "4h": 14400,
            "1D": 86400,
        }
        interval = tf_map.get(timeframe, 60)
        limit = min(max(limit, 20), 500)

        # Base volatility scale per step
        is_crypto = "BTC" in symbol or "ETH" in symbol
        is_index = "US100" in symbol or "XAU" in symbol
        volatility = current_price * (0.0012 if is_crypto else 0.0006 if is_index else 0.0002)

        now = int(datetime.utcnow().timestamp())
        # Snap now to interval
        current_bar_time = (now // interval) * interval

        # Work backwards from current_price or generate forward from seed
        # To make it smooth, generate random walk backward from current_price
        prices = [current_price]
        temp_price = current_price
        random.seed(int(current_bar_time) + hash(symbol) % 10000)

        for _ in range(limit):
            delta = random.gauss(0, volatility)
            temp_price = max(0.0001, temp_price - delta)
            prices.append(temp_price)

        # Reverse so oldest is first
        prices.reverse()

        candles = []
        for i in range(limit):
            bar_time = current_bar_time - (limit - 1 - i) * interval
            p_open = prices[i]
            p_close = prices[i + 1] if i + 1 < len(prices) else current_price
            
            # Wicks
            high_diff = abs(random.gauss(0, volatility * 0.7))
            low_diff = abs(random.gauss(0, volatility * 0.7))
            p_high = max(p_open, p_close) + high_diff
            p_low = min(p_open, p_close) - low_diff
            p_low = max(0.0001, p_low)

            precision = 2 if is_crypto or is_index else 5
            vol_base = 50 if is_crypto else 500 if is_index else 1200
            volume = round(random.uniform(vol_base * 0.5, vol_base * 2.5), 2)

            candles.append({
                "time": bar_time,
                "open": round(p_open, precision),
                "high": round(p_high, precision),
                "low": round(p_low, precision),
                "close": round(p_close, precision),
                "volume": volume
            })

        return candles


    @classmethod
    async def execute_order(
        cls,
        db: AsyncSession,
        contest_account_id: str,
        symbol: str,
        direction: str,
        volume_lot: float,
        stop_loss: Optional[float] = None,
        take_profit: Optional[float] = None
    ) -> Position:
        symbol = symbol.upper()
        direction = direction.upper()

        if direction not in ["BUY", "SELL"]:
            raise HTTPException(status_code=400, detail="Direction must be BUY or SELL")
        if volume_lot <= 0:
            raise HTTPException(status_code=400, detail="Volume must be greater than 0")

        # Fetch contest account
        stmt = (
            select(ContestAccount)
            .where(ContestAccount.id == contest_account_id)
            .options(selectinload(ContestAccount.tournament), selectinload(ContestAccount.positions))
        )
        result = await db.execute(stmt)
        account = result.scalar_one_or_none()

        if not account:
            raise HTTPException(status_code=404, detail="Contest account not found")
        if account.is_disqualified:
            raise HTTPException(status_code=403, detail="Account is disqualified. Orders forbidden.")
        if account.tournament.status not in ["IN_PROGRESS", "REGISTRATION_LOCKED"]:
            # Allowed during competition active time
            pass

        # Price quote
        quote = cls.get_symbol_price(symbol)
        entry_price = quote["ask"] if direction == "BUY" else quote["bid"]
        lot_size = LOT_SIZES.get(symbol, 100000.0)
        leverage = account.tournament.max_leverage or 30

        # Margin check
        required_margin = (volume_lot * lot_size * entry_price) / leverage
        free_margin = account.equity - account.margin_used
        if required_margin > free_margin:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Insufficient free margin. Required: {required_margin:.2f} USD, Available: {free_margin:.2f} USD"
            )

        # Create position
        pos = Position(
            contest_account_id=account.id,
            symbol=symbol,
            direction=direction,
            volume_lot=volume_lot,
            entry_price=entry_price,
            current_price=entry_price,
            stop_loss=stop_loss,
            take_profit=take_profit,
            unrealized_pnl=0.0,
            realized_pnl=0.0,
            status="OPEN",
            opened_at=datetime.utcnow()
        )
        db.add(pos)

        # Create executed order record
        order = Order(
            contest_account_id=account.id,
            symbol=symbol,
            order_type=f"{direction}_MARKET",
            volume_lot=volume_lot,
            requested_price=entry_price,
            executed_price=entry_price,
            status="FILLED",
            created_at=datetime.utcnow()
        )
        db.add(order)

        # Update account margin used
        account.margin_used += required_margin
        await db.commit()
        await db.refresh(pos)
        return pos

    @classmethod
    async def close_position(
        cls,
        db: AsyncSession,
        position_id: str
    ) -> Position:
        stmt = (
            select(Position)
            .where(Position.id == position_id)
            .options(selectinload(Position.contest_account).selectinload(ContestAccount.tournament))
        )
        result = await db.execute(stmt)
        pos = result.scalar_one_or_none()

        if not pos:
            raise HTTPException(status_code=404, detail="Position not found")
        if pos.status != "OPEN":
            raise HTTPException(status_code=400, detail="Position is already closed")

        account = pos.contest_account
        quote = cls.get_symbol_price(pos.symbol)
        exit_price = quote["bid"] if pos.direction == "BUY" else quote["ask"]
        lot_size = LOT_SIZES.get(pos.symbol, 100000.0)

        # Calculate final realized PnL
        if pos.direction == "BUY":
            pnl = pos.volume_lot * lot_size * (exit_price - pos.entry_price)
        else:
            pnl = pos.volume_lot * lot_size * (pos.entry_price - exit_price)

        pos.exit_price = exit_price
        pos.current_price = exit_price
        pos.realized_pnl = pnl
        pos.unrealized_pnl = 0.0
        pos.status = "CLOSED"
        pos.closed_at = datetime.utcnow()

        # Update Account Balance and Equity
        account.balance += pnl
        account.equity = account.balance  # will be recomputed with remaining open positions
        
        # Release margin
        leverage = account.tournament.max_leverage or 30
        released_margin = (pos.volume_lot * lot_size * pos.entry_price) / leverage
        account.margin_used = max(0.0, account.margin_used - released_margin)

        # Update High Water Mark
        if account.equity > account.high_water_mark:
            account.high_water_mark = account.equity

        await db.commit()
        await db.refresh(pos)
        return pos

    @classmethod
    async def update_account_state_and_check_risk(
        cls,
        db: AsyncSession,
        contest_account_id: str
    ) -> ContestAccount:
        """
        Recalculates floating equity across all open positions.
        Enforces Stop-Loss, Take-Profit, and Trailing Drawdown breach rules.
        """
        stmt = (
            select(ContestAccount)
            .where(ContestAccount.id == contest_account_id)
            .options(selectinload(ContestAccount.tournament), selectinload(ContestAccount.positions))
        )
        result = await db.execute(stmt)
        account = result.scalar_one_or_none()

        if not account or account.is_disqualified:
            return account

        # Fetch open positions directly
        pos_stmt = select(Position).where(Position.contest_account_id == contest_account_id, Position.status == "OPEN")
        pos_result = await db.execute(pos_stmt)
        open_positions = pos_result.scalars().all()

        total_unrealized_pnl = 0.0
        max_dd_limit_pct = account.tournament.max_drawdown_percent or 10.0

        for pos in open_positions:
            quote = cls.get_symbol_price(pos.symbol)
            current_price = quote["bid"] if pos.direction == "BUY" else quote["ask"]
            lot_size = LOT_SIZES.get(pos.symbol, 100000.0)

            if pos.direction == "BUY":
                u_pnl = pos.volume_lot * lot_size * (current_price - pos.entry_price)
            else:
                u_pnl = pos.volume_lot * lot_size * (pos.entry_price - current_price)

            pos.current_price = current_price
            pos.unrealized_pnl = u_pnl
            total_unrealized_pnl += u_pnl

            # Automated Stop Loss Trigger
            if pos.stop_loss:
                if (pos.direction == "BUY" and current_price <= pos.stop_loss) or \
                   (pos.direction == "SELL" and current_price >= pos.stop_loss):
                    await cls.close_position(db, pos.id)
                    continue

            # Automated Take Profit Trigger
            if pos.take_profit:
                if (pos.direction == "BUY" and current_price >= pos.take_profit) or \
                   (pos.direction == "SELL" and current_price <= pos.take_profit):
                    await cls.close_position(db, pos.id)
                    continue

        # Recompute Equity
        account.equity = account.balance + total_unrealized_pnl

        # Update High Water Mark
        if account.equity > account.high_water_mark:
            account.high_water_mark = account.equity

        # Trailing Drawdown Calculation
        if account.high_water_mark > 0:
            current_dd_pct = ((account.high_water_mark - account.equity) / account.high_water_mark) * 100.0
            account.current_drawdown = max(0.0, round(current_dd_pct, 2))


            # BREACH EVENT CHECK
            if account.current_drawdown >= max_dd_limit_pct:
                account.is_disqualified = True
                account.disqualification_reason = f"Max Drawdown of {max_dd_limit_pct}% exceeded (Current: {account.current_drawdown:.2f}%)"

                # Liquidate all open positions immediately
                for pos in open_positions:
                    pos.status = "LIQUIDATED"
                    pos.exit_price = pos.current_price
                    pos.realized_pnl = pos.unrealized_pnl
                    pos.closed_at = datetime.utcnow()
                    account.balance += pos.realized_pnl

                account.margin_used = 0.0
                account.equity = account.balance

                # Log breach for audit
                breach_log = AuditBreachLog(
                    contest_account_id=account.id,
                    breach_type="MAX_DRAWDOWN_EXCEEDED",
                    severity="DISQUALIFICATION",
                    telemetry_data=json.dumps({
                        "hwm": account.high_water_mark,
                        "equity_at_breach": account.equity,
                        "drawdown_pct": account.current_drawdown,
                        "timestamp": datetime.utcnow().isoformat()
                    })
                )
                db.add(breach_log)

        await db.commit()
        await db.refresh(account)
        return account
