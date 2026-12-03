from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.models.team import Team, TeamMember
from app.models.user import User
from app.schemas.team import TeamOut, TeamCreate, TeamMemberOut
from app.services.auth_service import get_current_user

router = APIRouter()

async def seed_default_teams_if_empty(db: AsyncSession, fallback_user_id: str):
    stmt = select(Team)
    existing = (await db.execute(stmt)).scalars().first()
    if not existing:
        sample_teams = [
            Team(
                name="Apex Predators",
                tag="[APEX]",
                description="Écurie d'élite spécialisée dans les indices américains et le scalping haute fréquence.",
                captain_user_id=fallback_user_id,
                is_roster_locked=False,
                recruitment_balance_tc=25000.0
            ),
            Team(
                name="Solary Alpha Traders",
                tag="[SLY]",
                description="Équipe Esports combinant Price Action et gestion ultra-stricte du Drawdown.",
                captain_user_id=fallback_user_id,
                is_roster_locked=False,
                recruitment_balance_tc=18500.0
            ),
            Team(
                name="Cyber Bulls FX",
                tag="[BULL]",
                description="Collectif international opérant sur les paires majeures du Forex et l'Or.",
                captain_user_id=fallback_user_id,
                is_roster_locked=False,
                recruitment_balance_tc=12000.0
            )
        ]
        db.add_all(sample_teams)
        await db.commit()

@router.get("", response_model=List[TeamOut])
async def list_teams(db: AsyncSession = Depends(get_db)):
    # Auto-seed if empty
    user_stmt = select(User).limit(1)
    any_user = (await db.execute(user_stmt)).scalars().first()
    if any_user:
        await seed_default_teams_if_empty(db, any_user.id)

    stmt = select(Team).options(selectinload(Team.members).selectinload(TeamMember.user).selectinload(User.profile))
    teams = (await db.execute(stmt)).scalars().all()

    output = []
    for team in teams:
        members_out = []
        for m in team.members:
            members_out.append(
                TeamMemberOut(
                    id=m.id,
                    user_id=m.user_id,
                    username=m.user.username,
                    avatar_url=m.user.profile.avatar_url if m.user.profile else None,
                    role_in_team=m.role_in_team,
                    vpr_score=m.user.profile.vpr_score if m.user.profile else 100.0,
                    joined_at=m.joined_at
                )
            )
        output.append(
            TeamOut(
                id=team.id,
                name=team.name,
                tag=team.tag,
                logo_url=team.logo_url,
                description=team.description,
                captain_user_id=team.captain_user_id,
                is_roster_locked=team.is_roster_locked,
                recruitment_balance_tc=team.recruitment_balance_tc,
                created_at=team.created_at,
                member_count=max(1, len(team.members)),
                members=members_out
            )
        )
    return output

@router.post("", response_model=TeamOut)
async def create_team(
    payload: TeamCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Check if user already in a team
    check_member = select(TeamMember).where(TeamMember.user_id == current_user.id)
    if (await db.execute(check_member)).scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You are already in a team. A trader can only belong to one team.")

    # Check name/tag uniqueness
    name_check = select(Team).where((Team.name == payload.name) | (Team.tag == payload.tag))
    if (await db.execute(name_check)).scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Team name or tag already taken")

    team = Team(
        name=payload.name,
        tag=payload.tag.upper() if payload.tag.startswith("[") else f"[{payload.tag.upper()}]",
        description=payload.description,
        logo_url=payload.logo_url,
        captain_user_id=current_user.id,
        recruitment_balance_tc=1000.0  # starter bonus
    )
    db.add(team)
    await db.flush()

    # Add captain as member
    captain_member = TeamMember(
        team_id=team.id,
        user_id=current_user.id,
        role_in_team="CAPTAIN"
    )
    db.add(captain_member)
    await db.commit()
    await db.refresh(team)

    return TeamOut(
        id=team.id,
        name=team.name,
        tag=team.tag,
        logo_url=team.logo_url,
        description=team.description,
        captain_user_id=team.captain_user_id,
        is_roster_locked=team.is_roster_locked,
        recruitment_balance_tc=team.recruitment_balance_tc,
        created_at=team.created_at,
        member_count=1
    )

@router.post("/{id}/join")
async def join_team(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    team = (await db.execute(select(Team).where(Team.id == id).options(selectinload(Team.members)))).scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=404, detail="Écurie introuvable")
    if team.is_roster_locked:
        raise HTTPException(status_code=400, detail="Le roster de cette écurie est actuellement verrouillé.")
    
    existing_membership = (await db.execute(select(TeamMember).where(TeamMember.user_id == current_user.id))).scalar_one_or_none()
    if existing_membership:
        raise HTTPException(status_code=400, detail="Vous appartenez déjà à une écurie. Quittez votre équipe actuelle avant d'en rejoindre une autre.")
    
    member = TeamMember(
        team_id=team.id,
        user_id=current_user.id,
        role_in_team="MEMBER"
    )
    db.add(member)
    await db.commit()
    return {"status": "success", "message": f"Vous avez rejoint l'écurie {team.name} avec succès !"}

@router.post("/{id}/leave")
async def leave_team(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    membership = (await db.execute(select(TeamMember).where(TeamMember.team_id == id, TeamMember.user_id == current_user.id))).scalar_one_or_none()
    if not membership:
        raise HTTPException(status_code=404, detail="Vous ne faites pas partie de cette écurie")
    if membership.role_in_team == "CAPTAIN":
        raise HTTPException(status_code=400, detail="Le capitaine ne peut pas quitter l'écurie.")
    
    await db.delete(membership)
    await db.commit()
    return {"status": "success", "message": "Vous avez quitté l'écurie."}

@router.post("/{id}/roster-lock")
async def toggle_roster_lock(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    team = (await db.execute(select(Team).where(Team.id == id))).scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=404, detail="Écurie introuvable")
    if team.captain_user_id != current_user.id and current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Seul le capitaine ou un administrateur peut modifier le statut du roster.")
    
    team.is_roster_locked = not team.is_roster_locked
    await db.commit()
    return {
        "status": "success",
        "is_roster_locked": team.is_roster_locked,
        "message": f"Roster {'verrouillé' if team.is_roster_locked else 'déverrouillé avec succès'}."
    }
