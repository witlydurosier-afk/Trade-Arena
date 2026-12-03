from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.models.user import User, Profile
from app.models.team import Team, TeamMember, TransferOffer

router = APIRouter()

@router.get("/traders")
async def get_global_traders_ranking(db: AsyncSession = Depends(get_db)):
    """Permanent ranking of all VANTEX Traders based on VPR (VANTEX Player Rating)."""
    stmt = (
        select(User)
        .join(Profile)
        .options(selectinload(User.profile), selectinload(User.team_membership).selectinload(TeamMember.team))
        .order_by(Profile.vpr_score.desc())
        .limit(50)
    )
    users = (await db.execute(stmt)).scalars().all()

    ranking = []
    for rank, u in enumerate(users, start=1):
        p = u.profile
        ranking.append({
            "rank": rank,
            "user_id": u.id,
            "username": u.username,
            "avatar_url": p.avatar_url if p else None,
            "vpr_score": round(p.vpr_score, 2) if p else 100.0,
            "win_rate": p.win_rate if p else 0.0,
            "profit_factor": p.profit_factor if p else 0.0,
            "avg_drawdown": p.avg_drawdown if p else 0.0,
            "competitions_played": p.total_competitions_played if p else 0,
            "podiums": {
                "gold": p.podium_gold if p else 0,
                "silver": p.podium_silver if p else 0,
                "bronze": p.podium_bronze if p else 0
            },
            "team_tag": u.team_membership.team.tag if u.team_membership else None,
            "team_name": u.team_membership.team.name if u.team_membership else None,
            "division": "Apex Arena" if (p and p.vpr_score >= 750) else "Master League" if (p and p.vpr_score >= 400) else "Challenger League"
        })
    return ranking

@router.get("/teams")
async def get_global_teams_ranking(db: AsyncSession = Depends(get_db)):
    """Permanent ranking of all Esports Trading Teams."""
    stmt = select(Team).options(selectinload(Team.members)).order_by(Team.recruitment_balance_tc.desc()).limit(50)
    teams = (await db.execute(stmt)).scalars().all()

    ranking = []
    for rank, t in enumerate(teams, start=1):
        ranking.append({
            "rank": rank,
            "team_id": t.id,
            "name": t.name,
            "tag": t.tag,
            "logo_url": t.logo_url,
            "member_count": max(1, len(t.members)),
            "treasury_tc": round(t.recruitment_balance_tc, 2),
            "is_roster_locked": t.is_roster_locked,
            "championship_points": 1250 - (rank * 110) if rank <= 10 else 150
        })
    return ranking

@router.get("/mercato")
async def get_transfer_market_records(db: AsyncSession = Depends(get_db)):
    """Transfer Market Leaderboard & Historical Records."""
    # Top player valuations
    val_stmt = (
        select(User)
        .join(Profile)
        .options(selectinload(User.profile), selectinload(User.team_membership).selectinload(TeamMember.team))
        .where(Profile.is_available_for_transfer == True)
        .order_by(Profile.asking_price_tc.desc())
        .limit(20)
    )
    val_users = (await db.execute(val_stmt)).scalars().all()

    top_valuations = []
    for rank, u in enumerate(val_users, start=1):
        p = u.profile
        top_valuations.append({
            "rank": rank,
            "username": u.username,
            "asking_price_tc": p.asking_price_tc if p else 1000.0,
            "vpr_score": p.vpr_score if p else 100.0,
            "win_rate": p.win_rate if p else 0.0,
            "current_team": u.team_membership.team.name if u.team_membership else "Agent Libre"
        })

    # Real historical completed transfers from the database
    stmt_records = (
        select(TransferOffer)
        .where(TransferOffer.status == "ACCEPTED")
        .options(selectinload(TransferOffer.buyer_team), selectinload(TransferOffer.target_user))
        .order_by(TransferOffer.gross_amount_tc.desc())
        .limit(20)
    )
    db_records = (await db.execute(stmt_records)).scalars().all()

    records = []
    for rank, rec in enumerate(db_records, start=1):
        records.append({
            "rank": rank,
            "player": rec.target_user.username if rec.target_user else "Trader",
            "from_team": "Agent Libre",
            "to_team": rec.buyer_team.name if rec.buyer_team else "Écurie",
            "amount_tc": rec.gross_amount_tc,
            "platform_fee_tc": rec.platform_fee_tc,
            "net_player_tc": rec.net_player_amount_tc,
            "season": "Saison 1 (2026)"
        })

    return {
        "top_valuations": top_valuations,
        "historical_records": records
    }

