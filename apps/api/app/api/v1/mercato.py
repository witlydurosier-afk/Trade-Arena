from datetime import datetime, timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.models.team import Team, TeamMember, TransferOffer
from app.models.user import User, Profile
from app.schemas.auth import ProfileOut
from app.schemas.team import TransferOfferCreate, TransferOfferOut
from app.services.auth_service import get_current_user
from app.services.wallet_service import WalletService

router = APIRouter()

@router.get("/players")
async def list_available_players(db: AsyncSession = Depends(get_db)):
    """List traders who activated their 'Available for Transfer' status."""
    stmt = (
        select(User)
        .join(Profile)
        .options(selectinload(User.profile), selectinload(User.team_membership).selectinload(TeamMember.team))
        .where(Profile.is_available_for_transfer == True)
        .order_by(Profile.vpr_score.desc())
    )
    users = (await db.execute(stmt)).scalars().all()

    output = []
    for u in users:
        p = u.profile
        output.append({
            "user_id": u.id,
            "username": u.username,
            "avatar_url": p.avatar_url,
            "bio": p.bio,
            "vpr_score": p.vpr_score,
            "win_rate": p.win_rate,
            "profit_factor": p.profit_factor,
            "avg_drawdown": p.avg_drawdown,
            "total_competitions_played": p.total_competitions_played,
            "podium_gold": p.podium_gold,
            "asking_price_tc": p.asking_price_tc or 1000.0,
            "current_team": u.team_membership.team.name if u.team_membership else None,
            "current_team_tag": u.team_membership.team.tag if u.team_membership else None,
        })
    return output

@router.post("/offers", response_model=TransferOfferOut)
async def create_transfer_offer(
    payload: TransferOfferCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Check if current user is captain of a team
    stmt = select(Team).where(Team.captain_user_id == current_user.id)
    team = (await db.execute(stmt)).scalar_one_or_none()
    if not team:
        raise HTTPException(status_code=403, detail="Only Team Captains can initiate transfer offers")
    if team.is_roster_locked:
        raise HTTPException(status_code=400, detail="Team roster is locked due to active tournament participation")

    # Check team recruitment budget
    if team.recruitment_balance_tc < payload.gross_amount_tc:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient recruitment balance in team treasury. Available: {team.recruitment_balance_tc} TC"
        )

    # Calculate 15% platform fee and 85% net player amount
    fee = payload.gross_amount_tc * 0.15
    net = payload.gross_amount_tc * 0.85

    # Escrow team funds
    team.recruitment_balance_tc -= payload.gross_amount_tc

    offer = TransferOffer(
        buyer_team_id=team.id,
        target_user_id=payload.target_user_id,
        gross_amount_tc=payload.gross_amount_tc,
        platform_fee_tc=fee,
        net_player_amount_tc=net,
        status="PENDING",
        message=payload.message,
        expires_at=datetime.utcnow() + timedelta(hours=48)
    )
    db.add(offer)
    await db.commit()
    await db.refresh(offer)

    return TransferOfferOut(
        id=offer.id,
        buyer_team_id=team.id,
        buyer_team_name=team.name,
        target_user_id=offer.target_user_id,
        gross_amount_tc=offer.gross_amount_tc,
        platform_fee_tc=offer.platform_fee_tc,
        net_player_amount_tc=offer.net_player_amount_tc,
        status=offer.status,
        message=offer.message,
        created_at=offer.created_at,
        expires_at=offer.expires_at
    )

@router.post("/offers/{id}/accept")
async def accept_transfer_offer(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(TransferOffer).where(TransferOffer.id == id).options(selectinload(TransferOffer.buyer_team))
    offer = (await db.execute(stmt)).scalar_one_or_none()

    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    if offer.target_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You are not the target of this offer")
    if offer.status != "PENDING":
        raise HTTPException(status_code=400, detail=f"Offer is already {offer.status}")

    # Remove from previous team if any
    old_member_stmt = select(TeamMember).where(TeamMember.user_id == current_user.id)
    old_member = (await db.execute(old_member_stmt)).scalar_one_or_none()
    if old_member:
        await db.delete(old_member)

    # Attach to new team
    new_member = TeamMember(
        team_id=offer.buyer_team_id,
        user_id=current_user.id,
        role_in_team="MEMBER"
    )
    db.add(new_member)

    # Mark offer as ACCEPTED
    offer.status = "ACCEPTED"

    # Turn off 'available for transfer' toggle
    if current_user.profile:
        current_user.profile.is_available_for_transfer = False

    # Execute financial payout: 15% platform fee to VANTEX, 85% to player wallet
    await WalletService.settle_transfer_payout(
        db=db,
        target_user_id=current_user.id,
        gross_amount_tc=offer.gross_amount_tc
    )

    await db.commit()
    return {
        "status": "success",
        "message": f"Congratulations! You joined {offer.buyer_team.name}. Net payout of {offer.net_player_amount_tc:.2f} TC credited to your wallet."
    }

@router.post("/offers/{id}/decline")
async def decline_transfer_offer(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Decline a pending transfer offer and refund the escrowed TC back to the buyer team."""
    stmt = select(TransferOffer).where(TransferOffer.id == id).options(selectinload(TransferOffer.buyer_team))
    offer = (await db.execute(stmt)).scalar_one_or_none()

    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    if offer.target_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You are not authorized to decline this offer")
    if offer.status != "PENDING":
        raise HTTPException(status_code=400, detail=f"Offer is already {offer.status}")

    # Mark as REJECTED
    offer.status = "REJECTED"

    # Refund the buyer team's recruitment balance
    if offer.buyer_team:
        offer.buyer_team.recruitment_balance_tc += offer.gross_amount_tc

    await db.commit()
    return {
        "status": "success",
        "message": f"Offer declined. {offer.gross_amount_tc} TC refunded to {offer.buyer_team.name if offer.buyer_team else 'team treasury'}."
    }

@router.get("/my-offers")
async def get_my_transfer_offers(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve transfer offers received by the current user and offers sent by their team."""
    # 1. Offers received
    received_stmt = (
        select(TransferOffer)
        .where(TransferOffer.target_user_id == current_user.id)
        .options(selectinload(TransferOffer.buyer_team))
        .order_by(TransferOffer.created_at.desc())
    )
    received = (await db.execute(received_stmt)).scalars().all()

    # 2. Offers sent (if user is captain)
    sent = []
    team_stmt = select(Team).where(Team.captain_user_id == current_user.id)
    captain_team = (await db.execute(team_stmt)).scalar_one_or_none()
    if captain_team:
        sent_stmt = (
            select(TransferOffer)
            .where(TransferOffer.buyer_team_id == captain_team.id)
            .options(selectinload(TransferOffer.target_user))
            .order_by(TransferOffer.created_at.desc())
        )
        sent = (await db.execute(sent_stmt)).scalars().all()

    return {
        "received": [
            {
                "id": o.id,
                "buyer_team_id": o.buyer_team_id,
                "buyer_team_name": o.buyer_team.name if o.buyer_team else "Team",
                "buyer_team_tag": o.buyer_team.tag if o.buyer_team else "[]",
                "gross_amount_tc": o.gross_amount_tc,
                "net_player_amount_tc": o.net_player_amount_tc,
                "platform_fee_tc": o.platform_fee_tc,
                "status": o.status,
                "message": o.message,
                "created_at": o.created_at,
                "expires_at": o.expires_at,
            }
            for o in received
        ],
        "sent": [
            {
                "id": o.id,
                "target_user_id": o.target_user_id,
                "target_username": o.target_user.username if o.target_user else "Trader",
                "gross_amount_tc": o.gross_amount_tc,
                "net_player_amount_tc": o.net_player_amount_tc,
                "status": o.status,
                "message": o.message,
                "created_at": o.created_at,
                "expires_at": o.expires_at,
            }
            for o in sent
        ]
    }
