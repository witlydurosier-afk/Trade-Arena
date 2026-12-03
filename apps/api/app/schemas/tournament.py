from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel

class TournamentBase(BaseModel):
    title: str
    category: str
    tournament_type: str = "INDIVIDUAL"
    candle_entry_cost: int = 0
    guaranteed_prize_pool: float = 0.0
    initial_virtual_capital: float = 50000.0
    max_leverage: int = 30
    max_drawdown_percent: float = 10.0
    max_participants: int = 500
    start_date: datetime
    end_date: datetime

class TournamentCreate(TournamentBase):
    slug: Optional[str] = None

class TournamentOut(TournamentBase):
    id: str
    slug: str
    status: str
    created_at: datetime
    participant_count: Optional[int] = 0

    class Config:
        from_attributes = True

class ContestAccountOut(BaseModel):
    id: str
    tournament_id: str
    user_id: str
    balance: float
    equity: float
    high_water_mark: float
    current_drawdown: float
    margin_used: float
    is_disqualified: bool
    disqualification_reason: Optional[str] = None
    rank_final: Optional[int] = None

    # MetaTrader MT4 / MT5 Integration
    mt_login: Optional[str] = None
    mt_password: Optional[str] = None
    mt_server: Optional[str] = None
    mt_platform: Optional[str] = "MT5"
    is_mt_connected: bool = False
    last_mt_sync_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class LeaderboardItem(BaseModel):
    rank: int
    user_id: str
    username: str
    avatar_url: Optional[str] = None
    team_tag: Optional[str] = None
    equity: float
    balance: float
    pnl_percent: float
    current_drawdown: float
    is_disqualified: bool
