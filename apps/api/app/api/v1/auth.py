from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.core.security import get_password_hash, verify_password, create_access_token
from app.models.user import User, Profile
from app.models.wallet import Wallet
from app.schemas.auth import UserRegister, UserLogin, Token, UserOut, ProfileUpdate
from app.services.auth_service import get_current_user

router = APIRouter()

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegister, db: AsyncSession = Depends(get_db)):
    # Check existing user
    stmt = select(User).where((User.username == payload.username) | (User.email == payload.email))
    existing = (await db.execute(stmt)).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email already registered"
        )

    # Create User
    user = User(
        username=payload.username,
        email=payload.email,
        password_hash=get_password_hash(payload.password),
        role="TRADER",
        status="ACTIVE"
    )
    db.add(user)
    await db.flush()

    # Create Initial Profile
    profile = Profile(
        user_id=user.id,
        bio=f"Hello, I am {user.username} on VANTEX!",
        vpr_score=150.0,
        win_rate=50.0,
        profit_factor=1.2,
        avg_drawdown=3.5,
        total_competitions_played=1
    )
    db.add(profile)

    # Create Initial Wallet with 100 Free Welcome Candles for Instant Testing
    wallet = Wallet(
        user_id=user.id,
        candle_balance=100.0,
        transfer_coin_balance=50.0
    )
    db.add(wallet)

    await db.commit()
    await db.refresh(user)

    token = create_access_token(subject=user.id)
    return Token(
        access_token=token,
        user_id=user.id,
        username=user.username,
        role=user.role
    )

@router.post("/login", response_model=Token)
async def login(payload: UserLogin, db: AsyncSession = Depends(get_db)):
    stmt = select(User).where(
        (User.username == payload.username_or_email) | (User.email == payload.username_or_email)
    )
    user = (await db.execute(stmt)).scalar_one_or_none()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username/email or password"
        )

    token = create_access_token(subject=user.id)
    return Token(
        access_token=token,
        user_id=user.id,
        username=user.username,
        role=user.role
    )

@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.put("/profile", response_model=UserOut)
async def update_profile(
    payload: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    profile = current_user.profile
    if not profile:
        profile = Profile(user_id=current_user.id)
        db.add(profile)

    if payload.bio is not None:
        profile.bio = payload.bio
    if payload.avatar_url is not None:
        profile.avatar_url = payload.avatar_url
    if payload.country_code is not None:
        profile.country_code = payload.country_code
    if payload.is_available_for_transfer is not None:
        profile.is_available_for_transfer = payload.is_available_for_transfer
    if payload.asking_price_tc is not None:
        profile.asking_price_tc = payload.asking_price_tc

    await db.commit()
    await db.refresh(current_user)
    return current_user
