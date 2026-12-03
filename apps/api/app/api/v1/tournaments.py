from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.models.tournament import Tournament, ContestAccount
from app.models.user import User
from app.schemas.tournament import TournamentOut, TournamentCreate, ContestAccountOut, LeaderboardItem
from app.services.auth_service import get_current_user, get_current_admin
from app.services.wallet_service import WalletService

router = APIRouter()

@router.get("", response_model=List[TournamentOut])
async def list_tournaments(
    category: Optional[str] = None,
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    query = select(Tournament).options(selectinload(Tournament.contest_accounts)).order_by(Tournament.created_at.desc())
    
    if category:
        query = query.where(Tournament.category == category.upper())
    if status:
        query = query.where(Tournament.status == status.upper())

    result = await db.execute(query)
    tournaments = result.scalars().all()

    output = []
    for t in tournaments:
        t_dict = {
            "id": t.id,
            "title": t.title,
            "slug": t.slug,
            "category": t.category,
            "tournament_type": t.tournament_type,
            "status": t.status,
            "candle_entry_cost": t.candle_entry_cost,
            "guaranteed_prize_pool": t.guaranteed_prize_pool,
            "initial_virtual_capital": t.initial_virtual_capital,
            "max_leverage": t.max_leverage,
            "max_drawdown_percent": t.max_drawdown_percent,
            "max_participants": t.max_participants,
            "start_date": t.start_date,
            "end_date": t.end_date,
            "created_at": t.created_at,
            "participant_count": len(t.contest_accounts)
        }
        output.append(TournamentOut(**t_dict))
    return output

@router.get("/{id}", response_model=TournamentOut)
async def get_tournament(id: str, db: AsyncSession = Depends(get_db)):
    stmt = select(Tournament).where((Tournament.id == id) | (Tournament.slug == id)).options(selectinload(Tournament.contest_accounts))
    t = (await db.execute(stmt)).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Tournament not found")

    return TournamentOut(
        id=t.id,
        title=t.title,
        slug=t.slug,
        category=t.category,
        tournament_type=t.tournament_type,
        status=t.status,
        candle_entry_cost=t.candle_entry_cost,
        guaranteed_prize_pool=t.guaranteed_prize_pool,
        initial_virtual_capital=t.initial_virtual_capital,
        max_leverage=t.max_leverage,
        max_drawdown_percent=t.max_drawdown_percent,
        max_participants=t.max_participants,
        start_date=t.start_date,
        end_date=t.end_date,
        created_at=t.created_at,
        participant_count=len(t.contest_accounts)
    )

@router.post("/{id}/join", response_model=ContestAccountOut)
async def join_tournament(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Tournament).where((Tournament.id == id) | (Tournament.slug == id))
    t = (await db.execute(stmt)).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Tournament not found")

    # Admins and Super Admins CANNOT participate in tournaments
    if current_user.role in ["ADMIN", "SUPER_ADMIN"] or current_user.email == "witlydurosier@gmail.com":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Les administrateurs et arbitres ne sont pas autorisés à participer aux tournois afin de préserver l'équité sportive et l'intégrité de la compétition."
        )

    # Check tournament status
    if t.status not in ["REGISTRATION_OPEN", "IN_PROGRESS"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Les inscriptions pour ce tournoi ne sont pas ouvertes (Statut actuel: {t.status})"
        )

    # Check if already joined
    check_stmt = select(ContestAccount).where(
        ContestAccount.tournament_id == t.id,
        ContestAccount.user_id == current_user.id
    )
    existing = (await db.execute(check_stmt)).scalar_one_or_none()
    if existing:
        return existing

    # Debit Candles via WalletService
    await WalletService.debit_candles_for_tournament(
        db=db,
        user_id=current_user.id,
        cost=t.candle_entry_cost,
        tournament_id=t.id
    )

    # Provision Contest Account
    account = ContestAccount(
        tournament_id=t.id,
        user_id=current_user.id,
        balance=t.initial_virtual_capital,
        equity=t.initial_virtual_capital,
        high_water_mark=t.initial_virtual_capital,
        current_drawdown=0.0,
        margin_used=0.0,
        is_disqualified=False
    )
    db.add(account)
    await db.commit()
    await db.refresh(account)
    return account

@router.get("/{id}/my-account", response_model=Optional[ContestAccountOut])
async def get_my_contest_account(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Tournament).where((Tournament.id == id) | (Tournament.slug == id))
    t = (await db.execute(stmt)).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Tournament not found")

    acc_stmt = (
        select(ContestAccount)
        .where(ContestAccount.tournament_id == t.id, ContestAccount.user_id == current_user.id)
    )
    return (await db.execute(acc_stmt)).scalar_one_or_none()

@router.get("/{id}/leaderboard", response_model=List[LeaderboardItem])
async def get_leaderboard(id: str, db: AsyncSession = Depends(get_db)):
    stmt = select(Tournament).where((Tournament.id == id) | (Tournament.slug == id))
    t = (await db.execute(stmt)).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Tournament not found")

    # Fetch accounts ordered by equity descending
    acc_stmt = (
        select(ContestAccount)
        .where(ContestAccount.tournament_id == t.id)
        .options(selectinload(ContestAccount.user).selectinload(User.profile))
        .order_by(ContestAccount.is_disqualified.asc(), ContestAccount.equity.desc())
    )
    accounts = (await db.execute(acc_stmt)).scalars().all()

    leaderboard = []
    for rank, acc in enumerate(accounts, start=1):
        pnl_pct = ((acc.equity - t.initial_virtual_capital) / t.initial_virtual_capital) * 100.0
        leaderboard.append(
            LeaderboardItem(
                rank=rank,
                user_id=acc.user_id,
                username=acc.user.username,
                avatar_url=acc.user.profile.avatar_url if acc.user.profile else None,
                equity=round(acc.equity, 2),
                balance=round(acc.balance, 2),
                pnl_percent=round(pnl_pct, 2),
                current_drawdown=acc.current_drawdown,
                is_disqualified=acc.is_disqualified
            )
        )
    return leaderboard
