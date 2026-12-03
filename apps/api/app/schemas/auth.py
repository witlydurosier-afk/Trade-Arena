from typing import Optional
from pydantic import BaseModel, EmailStr

class UserRegister(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    username_or_email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    username: str
    role: str

class ProfileUpdate(BaseModel):
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    country_code: Optional[str] = None
    is_available_for_transfer: Optional[bool] = None
    asking_price_tc: Optional[float] = None

class ProfileOut(BaseModel):
    id: str
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    country_code: Optional[str] = None
    vpr_score: float
    win_rate: float
    profit_factor: float
    avg_drawdown: float
    total_competitions_played: int
    podium_gold: int
    podium_silver: int
    podium_bronze: int
    is_available_for_transfer: bool
    asking_price_tc: Optional[float] = None

    class Config:
        from_attributes = True

class UserOut(BaseModel):
    id: str
    username: str
    email: str
    role: str
    kyc_tier: str
    is_2fa_enabled: bool
    profile: Optional[ProfileOut] = None

    class Config:
        from_attributes = True
