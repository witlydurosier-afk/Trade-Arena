from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.models.user import User, Profile, UserFollower, SocialPost
from app.models.team import TeamMember, Team, TransferOffer
from app.models.tournament import ContestAccount, Tournament
from app.services.auth_service import get_current_user

router = APIRouter()

class PostCreate(BaseModel):
    title: str
    content: str

async def seed_initial_posts_if_empty(db: AsyncSession):
    """Seed real announcement if posts table is completely empty."""
    stmt = select(SocialPost)
    existing = (await db.execute(stmt)).scalars().first()
    if not existing:
        admin_stmt = select(User).where(User.username == "Durosier")
        admin = (await db.execute(admin_stmt)).scalar_one_or_none()
        if admin:
            init_post = SocialPost(
                user_id=admin.id,
                post_type="ANNOUNCEMENT",
                title="Ouverture Officielle de l'Arène VANTEX",
                content="Bienvenue à tous les traders sur la plateforme officielle de compétition et de mercato VANTEX ! Concours régulés, audits de risque en direct et classements algorithmiques VPR opérationnels.",
                badge="OFFICIEL ADMIN",
                likes_count=12
            )
            db.add(init_post)
            await db.commit()

@router.get("/profile/{username}")
async def get_public_profile(username: str, db: AsyncSession = Depends(get_db)):
    """Fetch verified public profile with VPR, trading stats, trophies, and team affiliation."""
    stmt = (
        select(User)
        .where(User.username == username)
        .options(
            selectinload(User.profile),
            selectinload(User.team_membership).selectinload(TeamMember.team),
            selectinload(User.contest_accounts).selectinload(ContestAccount.tournament)
        )
    )
    user = (await db.execute(stmt)).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Trader introuvable")

    # Count followers & following
    followers_count = (await db.execute(
        select(UserFollower).where(UserFollower.following_user_id == user.id)
    )).scalars().all()
    
    following_count = (await db.execute(
        select(UserFollower).where(UserFollower.follower_user_id == user.id)
    )).scalars().all()

    # Competition history
    contest_history = []
    for ca in user.contest_accounts:
        contest_history.append({
            "tournament_title": ca.tournament.title,
            "category": ca.tournament.category,
            "final_balance": round(ca.balance, 2),
            "pnl": round(ca.balance - ca.tournament.initial_virtual_capital, 2),
            "roi_percent": round(((ca.balance - ca.tournament.initial_virtual_capital) / ca.tournament.initial_virtual_capital) * 100, 2),
            "is_disqualified": ca.is_disqualified,
            "rank": ca.rank_final or "-"
        })

    p = user.profile
    return {
        "user_id": user.id,
        "username": user.username,
        "role": user.role,
        "kyc_tier": user.kyc_tier,
        "avatar_url": p.avatar_url if p else None,
        "bio": p.bio if p else None,
        "country_code": p.country_code if p else "FR",
        "vpr_score": p.vpr_score if p else 100.0,
        "win_rate": p.win_rate if p else 0.0,
        "profit_factor": p.profit_factor if p else 0.0,
        "avg_drawdown": p.avg_drawdown if p else 0.0,
        "total_competitions_played": len(user.contest_accounts),
        "podiums": {
            "gold": p.podium_gold if p else 0,
            "silver": p.podium_silver if p else 0,
            "bronze": p.podium_bronze if p else 0
        },
        "is_available_for_transfer": p.is_available_for_transfer if p else False,
        "asking_price_tc": p.asking_price_tc if p else 0.0,
        "team": {
            "id": user.team_membership.team.id,
            "name": user.team_membership.team.name,
            "tag": user.team_membership.team.tag,
            "role": user.team_membership.role_in_team
        } if user.team_membership else None,
        "followers_count": len(followers_count),
        "following_count": len(following_count),
        "history": contest_history
    }

@router.post("/follow/{target_username}")
async def toggle_follow_user(
    target_username: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    target_stmt = select(User).where(User.username == target_username)
    target = (await db.execute(target_stmt)).scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="Utilisateur cible introuvable")

    if target.id == current_user.id:
        raise HTTPException(status_code=400, detail="Vous ne pouvez pas vous suivre vous-même")

    check_stmt = select(UserFollower).where(
        UserFollower.follower_user_id == current_user.id,
        UserFollower.following_user_id == target.id
    )
    existing = (await db.execute(check_stmt)).scalar_one_or_none()

    if existing:
        await db.delete(existing)
        await db.commit()
        return {"status": "unfollowed", "message": f"Vous ne suivez plus {target.username}"}
    else:
        new_follow = UserFollower(
            follower_user_id=current_user.id,
            following_user_id=target.id
        )
        db.add(new_follow)
        await db.commit()
        return {"status": "followed", "message": f"Vous suivez maintenant {target.username}"}

@router.get("/feed")
async def get_social_feed(db: AsyncSession = Depends(get_db)):
    """Global activity feed displaying actual community posts, transfers, and tournament achievements."""
    await seed_initial_posts_if_empty(db)

    # 1. Fetch real community & announcement posts
    stmt = (
        select(SocialPost)
        .options(selectinload(SocialPost.user))
        .order_by(SocialPost.created_at.desc())
        .limit(30)
    )
    posts = (await db.execute(stmt)).scalars().all()

    output = []
    for p in posts:
        # Relative timestamp
        diff = datetime.utcnow() - p.created_at
        if diff.total_seconds() < 60:
            time_str = "À l'instant"
        elif diff.total_seconds() < 3600:
            time_str = f"Il y a {int(diff.total_seconds() // 60)} min"
        elif diff.total_seconds() < 86400:
            time_str = f"Il y a {int(diff.total_seconds() // 3600)} h"
        else:
            time_str = f"Il y a {int(diff.days)} j"

        output.append({
            "id": p.id,
            "type": p.post_type,
            "title": p.title,
            "description": p.content,
            "badge": p.badge,
            "user": p.user.username if p.user else "Trader",
            "likes_count": p.likes_count,
            "timestamp": time_str
        })

    # 2. Add real completed transfers to the feed
    transfers_stmt = (
        select(TransferOffer)
        .where(TransferOffer.status == "ACCEPTED")
        .options(selectinload(TransferOffer.buyer_team), selectinload(TransferOffer.target_user))
        .order_by(TransferOffer.created_at.desc())
        .limit(10)
    )
    transfers = (await db.execute(transfers_stmt)).scalars().all()
    for t in transfers:
        output.append({
            "id": f"transfer-{t.id}",
            "type": "TRANSFER",
            "title": "Transfert Mercato Officiel",
            "description": f"L'écurie {t.buyer_team.name if t.buyer_team else 'Une écurie'} a recruté {t.target_user.username if t.target_user else 'un trader'} pour un montant brut de {t.gross_amount_tc:,.0f} Transfer Coins.",
            "badge": "MERCATO",
            "user": t.target_user.username if t.target_user else "Trader",
            "likes_count": 5,
            "timestamp": "Validé"
        })

    return output

@router.post("/posts")
async def create_social_post(
    payload: PostCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Allows authenticated traders and administrators to publish a real message to the community feed."""
    is_admin = current_user.role in ["ADMIN", "SUPER_ADMIN"] or current_user.email == "witlydurosier@gmail.com"
    badge = "OFFICIEL ADMIN" if is_admin else "TRADER VANTEX"
    post_type = "ANNOUNCEMENT" if is_admin else "COMMUNITY"

    post = SocialPost(
        user_id=current_user.id,
        post_type=post_type,
        title=payload.title,
        content=payload.content,
        badge=badge,
        likes_count=0
    )
    db.add(post)
    await db.commit()
    await db.refresh(post)

    return {
        "status": "success",
        "message": "Message publié avec succès dans le fil communautaire !",
        "post_id": post.id
    }

@router.post("/posts/{id}/like")
async def like_social_post(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(SocialPost).where(SocialPost.id == id)
    post = (await db.execute(stmt)).scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Publication introuvable")

    post.likes_count += 1
    await db.commit()
    return {"status": "success", "likes_count": post.likes_count}

