from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel

class TeamCreate(BaseModel):
    name: str
    tag: str
    description: Optional[str] = None
    logo_url: Optional[str] = None

class TeamMemberOut(BaseModel):
    id: str
    user_id: str
    username: str
    avatar_url: Optional[str] = None
    role_in_team: str
    vpr_score: float
    joined_at: datetime

class TeamOut(BaseModel):
    id: str
    name: str
    tag: str
    logo_url: Optional[str] = None
    description: Optional[str] = None
    captain_user_id: str
    is_roster_locked: bool
    recruitment_balance_tc: float
    created_at: datetime
    member_count: int = 1
    members: Optional[List[TeamMemberOut]] = None

    class Config:
        from_attributes = True

class TransferOfferCreate(BaseModel):
    target_user_id: str
    gross_amount_tc: float
    message: Optional[str] = None

class TransferOfferOut(BaseModel):
    id: str
    buyer_team_id: str
    buyer_team_name: str
    target_user_id: str
    gross_amount_tc: float
    platform_fee_tc: float
    net_player_amount_tc: float
    status: str
    message: Optional[str] = None
    created_at: datetime
    expires_at: datetime
