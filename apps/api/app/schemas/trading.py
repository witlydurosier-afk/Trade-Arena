from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel

class OrderCreate(BaseModel):
    contest_account_id: str
    symbol: str  # ex: EURUSD, BTCUSD, US100
    direction: str  # BUY, SELL
    volume_lot: float
    stop_loss: Optional[float] = None
    take_profit: Optional[float] = None

class PositionOut(BaseModel):
    id: str
    contest_account_id: str
    symbol: str
    direction: str
    volume_lot: float
    entry_price: float
    current_price: float
    exit_price: Optional[float] = None
    stop_loss: Optional[float] = None
    take_profit: Optional[float] = None
    unrealized_pnl: float
    realized_pnl: float
    status: str
    opened_at: datetime
    closed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class AccountSummary(BaseModel):
    account_id: str
    balance: float
    equity: float
    margin_used: float
    free_margin: float
    margin_level_percent: float
    high_water_mark: float
    current_drawdown: float
    max_drawdown_limit: float
    is_disqualified: bool
    # MetaTrader Sync Status
    mt_login: Optional[str] = None
    mt_password: Optional[str] = None
    mt_server: Optional[str] = None
    mt_platform: Optional[str] = "MT5"
    is_mt_connected: bool = False
    last_mt_sync_at: Optional[datetime] = None
    open_positions: List[PositionOut] = []

class MetaTraderConnectPayload(BaseModel):
    mt_server: str
    mt_login: str
    mt_password: str
    mt_platform: Optional[str] = "MT5"

class AccountHistoryOut(BaseModel):
    total_trades: int
    winning_trades: int
    losing_trades: int
    win_rate_percent: float
    total_realized_pnl: float
    profit_factor: float
    best_trade_pnl: float
    worst_trade_pnl: float
    trades: List[PositionOut] = []
