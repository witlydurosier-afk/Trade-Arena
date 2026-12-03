from typing import Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.models.tournament import ContestAccount
from app.models.trading import Position
from app.models.user import User
from app.schemas.trading import OrderCreate, PositionOut, AccountSummary, AccountHistoryOut, MetaTraderConnectPayload
from app.services.auth_service import get_current_user
from app.services.trading_engine import TradingEngine
from app.services.metatrader_bridge import MetaTraderBridgeService

router = APIRouter()

@router.get("/quotes")
async def get_market_quotes() -> Dict[str, Dict[str, float]]:
    return TradingEngine.get_quotes()

@router.get("/candles")
async def get_candles(
    symbol: str = "EURUSD",
    timeframe: str = "1m",
    limit: int = 150
) -> List[Dict[str, Any]]:
    return TradingEngine.get_historical_candles(symbol=symbol, timeframe=timeframe, limit=limit)

@router.post("/simulate-tick")
async def simulate_market_tick(symbol: str = "EURUSD") -> Dict[str, float]:
    """Allows manual trigger of price movement for interactive testing."""
    return TradingEngine.simulate_next_tick(symbol)

@router.post("/orders", response_model=PositionOut)
async def create_trading_order(
    payload: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Verify account ownership
    stmt = select(ContestAccount).where(ContestAccount.id == payload.contest_account_id)
    account = (await db.execute(stmt)).scalar_one_or_none()
    if not account:
        raise HTTPException(status_code=404, detail="Contest account not found")
    if account.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Unauthorized account access")

    pos = await TradingEngine.execute_order(
        db=db,
        contest_account_id=payload.contest_account_id,
        symbol=payload.symbol,
        direction=payload.direction,
        volume_lot=payload.volume_lot,
        stop_loss=payload.stop_loss,
        take_profit=payload.take_profit
    )
    return pos

@router.post("/positions/{id}/close", response_model=PositionOut)
async def close_trading_position(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Verify ownership
    stmt = select(Position).where(Position.id == id).options(selectinload(Position.contest_account))
    pos = (await db.execute(stmt)).scalar_one_or_none()
    if not pos:
        raise HTTPException(status_code=404, detail="Position not found")
    if pos.contest_account.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Unauthorized access")

    closed_pos = await TradingEngine.close_position(db, id)
    return closed_pos

@router.get("/accounts/{id}/summary", response_model=AccountSummary)
async def get_account_summary(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Update risk check & floating PnL
    account = await TradingEngine.update_account_state_and_check_risk(db, id)
    if not account:
        raise HTTPException(status_code=404, detail="Contest account not found")

    # Fetch open positions
    pos_stmt = select(Position).where(
        Position.contest_account_id == id,
        Position.status == "OPEN"
    ).order_by(Position.opened_at.desc())
    positions = (await db.execute(pos_stmt)).scalars().all()

    free_margin = max(0.0, account.equity - account.margin_used)
    margin_level = (account.equity / account.margin_used * 100.0) if account.margin_used > 0 else 0.0

    return AccountSummary(
        account_id=account.id,
        balance=round(account.balance, 2),
        equity=round(account.equity, 2),
        margin_used=round(account.margin_used, 2),
        free_margin=round(free_margin, 2),
        margin_level_percent=round(margin_level, 2),
        high_water_mark=round(account.high_water_mark, 2),
        current_drawdown=account.current_drawdown,
        max_drawdown_limit=account.tournament.max_drawdown_percent if account.tournament else 10.0,
        is_disqualified=account.is_disqualified,
        mt_login=account.mt_login,
        mt_password=account.mt_password,
        mt_server=account.mt_server,
        mt_platform=account.mt_platform or "MT5",
        is_mt_connected=account.is_mt_connected or False,
        last_mt_sync_at=account.last_mt_sync_at,
        open_positions=positions
    )

@router.get("/accounts/{id}/history", response_model=AccountHistoryOut)
async def get_account_trade_history(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Verify account
    stmt = select(ContestAccount).where(ContestAccount.id == id)
    account = (await db.execute(stmt)).scalar_one_or_none()
    if not account:
        raise HTTPException(status_code=404, detail="Contest account not found")
    if account.user_id != current_user.id and current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Unauthorized access to account history")

    # Fetch closed positions
    pos_stmt = (
        select(Position)
        .where(
            Position.contest_account_id == id,
            Position.status.in_(["CLOSED", "FORCE_CLOSED", "LIQUIDATED"])
        )
        .order_by(Position.closed_at.desc())
    )
    closed_positions = (await db.execute(pos_stmt)).scalars().all()

    total_trades = len(closed_positions)
    winning = [p for p in closed_positions if p.realized_pnl > 0]
    losing = [p for p in closed_positions if p.realized_pnl < 0]

    winning_trades = len(winning)
    losing_trades = len(losing)
    win_rate = (winning_trades / total_trades * 100.0) if total_trades > 0 else 0.0

    total_pnl = sum(p.realized_pnl for p in closed_positions)
    gross_profit = sum(p.realized_pnl for p in winning)
    gross_loss = abs(sum(p.realized_pnl for p in losing))
    profit_factor = (gross_profit / gross_loss) if gross_loss > 0 else (gross_profit if gross_profit > 0 else 0.0)

    best_pnl = max([p.realized_pnl for p in closed_positions], default=0.0)
    worst_pnl = min([p.realized_pnl for p in closed_positions], default=0.0)

    return AccountHistoryOut(
        total_trades=total_trades,
        winning_trades=winning_trades,
        losing_trades=losing_trades,
        win_rate_percent=round(win_rate, 2),
        total_realized_pnl=round(total_pnl, 2),
        profit_factor=round(profit_factor, 2),
        best_trade_pnl=round(best_pnl, 2),
        worst_trade_pnl=round(worst_pnl, 2),
        trades=closed_positions
    )

@router.post("/accounts/{id}/connect-metatrader")
async def connect_metatrader_account(
    id: str,
    payload: MetaTraderConnectPayload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Binds an existing MT4/MT5 demo account to the competition account."""
    account = await MetaTraderBridgeService.connect_account(
        db=db,
        contest_account_id=id,
        mt_server=payload.mt_server,
        mt_login=payload.mt_login,
        mt_password=payload.mt_password,
        mt_platform=payload.mt_platform or "MT5"
    )
    return {
        "status": "connected",
        "message": f"Compte {account.mt_platform} #{account.mt_login} synchronisé avec succès.",
        "account_id": account.id,
        "mt_login": account.mt_login,
        "mt_server": account.mt_server,
        "mt_platform": account.mt_platform,
        "is_mt_connected": account.is_mt_connected
    }

@router.post("/accounts/{id}/generate-demo-credentials")
async def generate_metatrader_demo_credentials(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Auto-provisions official tournament demo credentials for MT5."""
    account = await MetaTraderBridgeService.provision_and_connect_demo(db=db, contest_account_id=id)
    return {
        "status": "provisioned",
        "message": f"Identifiants officiels {account.mt_platform} générés avec succès.",
        "mt_login": account.mt_login,
        "mt_password": account.mt_password,
        "mt_server": account.mt_server,
        "mt_platform": account.mt_platform,
        "is_mt_connected": account.is_mt_connected
    }

@router.post("/accounts/{id}/sync-metatrader")
async def sync_metatrader_positions(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Forces an instant synchronization with MetaTrader positions and trailing drawdown calculation."""
    account = await MetaTraderBridgeService.sync_metatrader_state(db=db, contest_account_id=id)
    return {
        "status": "synchronized",
        "message": "Synchronisation MetaTrader effectuée en temps réel.",
        "equity": account.equity,
        "balance": account.balance,
        "last_sync": account.last_mt_sync_at
    }

@router.post("/accounts/{id}/disconnect-metatrader")
async def disconnect_metatrader_account(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Disconnects MetaTrader from the competition account."""
    account = await MetaTraderBridgeService.disconnect_account(db=db, contest_account_id=id)
    return {
        "status": "disconnected",
        "message": "Passerelle MetaTrader déconnectée."
    }


