import json
import uuid
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.models.user import User, Profile
from app.models.tournament import Tournament, ContestAccount
from app.models.trading import AuditBreachLog
from app.models.wallet import Wallet, LedgerEntry
from app.models.team import Team
from app.schemas.tournament import TournamentCreate, TournamentOut
from app.services.auth_service import get_current_admin
from app.services.wallet_service import WalletService

router = APIRouter()

@router.get("/stats")
async def get_admin_dashboard_stats(
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """Macro platform statistics for administrators."""
    users_count = len((await db.execute(select(User))).scalars().all())
    tournaments = (await db.execute(select(Tournament))).scalars().all()
    teams_count = len((await db.execute(select(Team))).scalars().all())
    breach_logs_count = len((await db.execute(select(AuditBreachLog))).scalars().all())

    # Calculate total candles in circulation
    wallets = (await db.execute(select(Wallet))).scalars().all()
    total_candles = sum(w.candle_balance for w in wallets)
    total_tc = sum(w.transfer_coin_balance for w in wallets)

    return {
        "users_count": users_count,
        "tournaments_count": len(tournaments),
        "active_tournaments": len([t for t in tournaments if t.status in ["REGISTRATION_OPEN", "IN_PROGRESS"]]),
        "teams_count": teams_count,
        "breach_logs_count": breach_logs_count,
        "total_candles_in_circulation": round(total_candles, 2),
        "total_tc_in_circulation": round(total_tc, 2),
        "platform_health": "OPTIMAL",
        "timestamp": datetime.utcnow().isoformat()
    }

@router.get("/users")
async def list_admin_users(
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(User).options(selectinload(User.profile), selectinload(User.wallet)).order_by(User.created_at.desc())
    users = (await db.execute(stmt)).scalars().all()

    output = []
    for u in users:
        output.append({
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "role": u.role,
            "kyc_tier": u.kyc_tier,
            "status": u.status,
            "candles": u.wallet.candle_balance if u.wallet else 0.0,
            "tc": u.wallet.transfer_coin_balance if u.wallet else 0.0,
            "vpr": u.profile.vpr_score if u.profile else 100.0,
            "created_at": u.created_at
        })
    return output

@router.post("/users/{id}/status")
async def update_user_status(
    id: str,
    new_status: str,  # ACTIVE, SUSPENDED, BANNED
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(User).where(User.id == id)
    user = (await db.execute(stmt)).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")

    if new_status.upper() not in ["ACTIVE", "SUSPENDED", "BANNED"]:
        raise HTTPException(status_code=400, detail="Statut invalide")

    user.status = new_status.upper()
    await db.commit()
    return {"message": f"Statut de l'utilisateur {user.username} mis à jour : {user.status}"}

@router.post("/tournaments", response_model=TournamentOut)
async def create_tournament(
    payload: TournamentCreate,
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    slug = payload.slug or payload.title.lower().replace(" ", "-").replace("/", "-")
    
    # Check slug uniqueness
    existing = (await db.execute(select(Tournament).where(Tournament.slug == slug))).scalar_one_or_none()
    if existing:
        slug = f"{slug}-{uuid.uuid4().hex[:6]}"

    t = Tournament(
        title=payload.title,
        slug=slug,
        category=payload.category.upper(),
        tournament_type=payload.tournament_type.upper(),
        status="REGISTRATION_OPEN",
        candle_entry_cost=payload.candle_entry_cost,
        guaranteed_prize_pool=payload.guaranteed_prize_pool,
        initial_virtual_capital=payload.initial_virtual_capital,
        max_leverage=payload.max_leverage,
        max_drawdown_percent=payload.max_drawdown_percent,
        max_participants=payload.max_participants,
        start_date=payload.start_date,
        end_date=payload.end_date
    )
    db.add(t)
    await db.commit()
    await db.refresh(t)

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
        participant_count=0
    )

@router.post("/tournaments/{id}/status")
async def change_tournament_status(
    id: str,
    target_status: str,
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Tournament).where(Tournament.id == id)
    t = (await db.execute(stmt)).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Tournoi introuvable")

    valid_statuses = ["DRAFT", "PUBLISHED", "REGISTRATION_OPEN", "IN_PROGRESS", "ENDED", "UNDER_AUDIT", "SETTLED", "CANCELLED"]
    if target_status.upper() not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Statut invalide. Autorisés: {valid_statuses}")

    t.status = target_status.upper()
    await db.commit()
    return {"message": f"Tournoi '{t.title}' mis à jour vers le statut: {t.status}"}

@router.post("/tournaments/{id}/settle")
async def settle_tournament(
    id: str,
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Settles the tournament, determines top 3 podium winners among qualified accounts,
    and disburses the guaranteed prize pool (50% / 30% / 20%) into their wallets.
    """
    stmt = (
        select(Tournament)
        .where(Tournament.id == id)
        .options(selectinload(Tournament.contest_accounts).selectinload(ContestAccount.user).selectinload(User.profile))
    )
    t = (await db.execute(stmt)).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Tournoi introuvable")

    if t.status == "SETTLED":
        raise HTTPException(status_code=400, detail="Ce tournoi a déjà été clôturé et distribué.")

    # Filter qualified participants and sort by equity descending
    qualified = [acc for acc in t.contest_accounts if not acc.is_disqualified]
    qualified.sort(key=lambda acc: acc.equity, reverse=True)

    prize_pool = float(t.guaranteed_prize_pool or 1000.0)
    distribution_ratios = [0.50, 0.30, 0.20]  # Rank 1: 50%, Rank 2: 30%, Rank 3: 20%
    payout_records = []

    for rank_idx, ratio in enumerate(distribution_ratios):
        if rank_idx < len(qualified):
            winner_acc = qualified[rank_idx]
            payout_amount = round(prize_pool * ratio, 2)
            
            # Disburse via ledger
            await WalletService.distribute_tournament_payout(
                db=db,
                user_id=winner_acc.user_id,
                amount_tc=payout_amount,
                rank=rank_idx + 1,
                tournament_id=t.id,
                tournament_title=t.title
            )

            # Update winner's profile stats
            if winner_acc.user and winner_acc.user.profile:
                if rank_idx == 0:
                    winner_acc.user.profile.podium_gold += 1
                elif rank_idx == 1:
                    winner_acc.user.profile.podium_silver += 1
                elif rank_idx == 2:
                    winner_acc.user.profile.podium_bronze += 1
                winner_acc.user.profile.total_competitions_played += 1

            payout_records.append({
                "rank": rank_idx + 1,
                "username": winner_acc.user.username if winner_acc.user else "Unknown",
                "equity": winner_acc.equity,
                "prize_tc": payout_amount,
                "share_pct": f"{int(ratio * 100)}%"
            })

    t.status = "SETTLED"
    await db.commit()

    return {
        "message": f"Tournoi '{t.title}' clôturé avec succès !",
        "total_prize_pool": prize_pool,
        "podium_distribution": payout_records
    }

@router.get("/audit-logs")
async def get_audit_breach_logs(
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve anti-cheat and drawdown breach logs."""
    stmt = (
        select(AuditBreachLog)
        .options(selectinload(AuditBreachLog.contest_account).selectinload(ContestAccount.user))
        .order_by(AuditBreachLog.created_at.desc())
        .limit(50)
    )
    logs = (await db.execute(stmt)).scalars().all()

    output = []
    for log in logs:
        telemetry = {}
        try:
            telemetry = json.loads(log.telemetry_data)
        except Exception:
            telemetry = {"raw": log.telemetry_data}

        output.append({
            "id": log.id,
            "contest_account_id": log.contest_account_id,
            "username": log.contest_account.user.username if log.contest_account and log.contest_account.user else "Unknown",
            "breach_type": log.breach_type,
            "severity": log.severity,
            "telemetry": telemetry,
            "created_at": log.created_at
        })
    return output

class BalanceAdjustPayload(BaseModel):
    candle_delta: float = 0.0
    tc_delta: float = 0.0
    reason: str = "Ajustement administratif"

@router.delete("/tournaments/{id}")
async def delete_tournament(
    id: str,
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """Allows Super Admin to cancel/delete a tournament and automatically refund entry candles."""
    stmt = select(Tournament).where(Tournament.id == id).options(selectinload(Tournament.contest_accounts))
    t = (await db.execute(stmt)).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Tournoi introuvable")

    # If there are participants and entry cost > 0, refund their candles
    if t.candle_entry_cost > 0:
        for acc in t.contest_accounts:
            wallet = (await db.execute(select(Wallet).where(Wallet.user_id == acc.user_id))).scalar_one_or_none()
            if wallet:
                wallet.candle_balance += t.candle_entry_cost
                entry = LedgerEntry(
                    wallet_id=wallet.id,
                    entry_type="TOURNAMENT_REFUND",
                    amount=float(t.candle_entry_cost),
                    currency="CANDLE",
                    metadata_json=json.dumps({"reason": "Annulation du tournoi", "tournament_id": t.id})
                )
                db.add(entry)

    title = t.title
    await db.delete(t)
    await db.commit()
    return {"message": f"Tournoi '{title}' supprimé avec succès."}

@router.get("/tournaments/{id}/participants")
async def get_tournament_participants(
    id: str,
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """Retrieve all participants and their realtime performance inside a specific tournament."""
    stmt = (
        select(ContestAccount)
        .where(ContestAccount.tournament_id == id)
        .options(selectinload(ContestAccount.user).selectinload(User.profile))
        .order_by(ContestAccount.equity.desc())
    )
    accounts = (await db.execute(stmt)).scalars().all()
    output = []
    for acc in accounts:
        output.append({
            "account_id": acc.id,
            "user_id": acc.user_id,
            "username": acc.user.username if acc.user else "Inconnu",
            "email": acc.user.email if acc.user else "",
            "balance": acc.balance,
            "equity": acc.equity,
            "current_drawdown": acc.current_drawdown,
            "is_disqualified": acc.is_disqualified,
            "disqualification_reason": acc.disqualification_reason,
            "created_at": acc.created_at
        })
    return output

@router.post("/tournaments/{id}/participants/{account_id}/toggle-disqualify")
async def toggle_participant_disqualification(
    id: str,
    account_id: str,
    reason: Optional[str] = "Décision arbitrale de la Direction",
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """Manually disqualify a cheating participant or restore an unfairly penalized trader."""
    stmt = select(ContestAccount).where(ContestAccount.id == account_id, ContestAccount.tournament_id == id)
    acc = (await db.execute(stmt)).scalar_one_or_none()
    if not acc:
        raise HTTPException(status_code=404, detail="Compte de compétition introuvable")

    acc.is_disqualified = not acc.is_disqualified
    acc.disqualification_reason = reason if acc.is_disqualified else None
    await db.commit()
    return {
        "account_id": acc.id,
        "is_disqualified": acc.is_disqualified,
        "message": f"Participant {'disqualifié' if acc.is_disqualified else 'réintégré avec succès'}."
    }

@router.post("/users/{id}/adjust-balance")
async def adjust_user_balance(
    id: str,
    payload: BalanceAdjustPayload,
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """Super Admin tool to credit/debit user candles or TC in case of dispute or resolution."""
    user_stmt = select(User).where(User.id == id).options(selectinload(User.wallet))
    user = (await db.execute(user_stmt)).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")

    wallet = user.wallet
    if not wallet:
        wallet = Wallet(user_id=user.id, candle_balance=100.0, transfer_coin_balance=0.0)
        db.add(wallet)
        await db.flush()

    if payload.candle_delta != 0.0:
        wallet.candle_balance = max(0.0, wallet.candle_balance + payload.candle_delta)
        db.add(LedgerEntry(
            wallet_id=wallet.id,
            entry_type="ADMIN_ADJUSTMENT",
            amount=float(payload.candle_delta),
            currency="CANDLE",
            metadata_json=json.dumps({"reason": payload.reason, "admin": current_user.username})
        ))

    if payload.tc_delta != 0.0:
        wallet.transfer_coin_balance = max(0.0, wallet.transfer_coin_balance + payload.tc_delta)
        db.add(LedgerEntry(
            wallet_id=wallet.id,
            entry_type="ADMIN_ADJUSTMENT",
            amount=float(payload.tc_delta),
            currency="TC",
            metadata_json=json.dumps({"reason": payload.reason, "admin": current_user.username})
        ))

    await db.commit()
    return {
        "message": f"Soldes de {user.username} ajustés avec succès.",
        "candle_balance": wallet.candle_balance,
        "tc_balance": wallet.transfer_coin_balance
    }

@router.post("/tournaments/{id}/conclude")
async def conclude_tournament_and_distribute_prizes(
    id: str,
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """
    Official conclusion of a competition by Super Admin.
    Calculates podium (1st, 2nd, 3rd) and automatically credits prize pool candles to winners' wallets.
    """
    stmt = (
        select(Tournament)
        .where(Tournament.id == id)
        .options(
            selectinload(Tournament.contest_accounts)
            .selectinload(ContestAccount.user)
            .selectinload(User.wallet),
            selectinload(Tournament.contest_accounts)
            .selectinload(ContestAccount.user)
            .selectinload(User.profile),
        )
    )
    t = (await db.execute(stmt)).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Tournoi introuvable")

    if t.status == "COMPLETED":
        raise HTTPException(status_code=400, detail="Ce tournoi a déjà été clôturé et ses cagnottes ont été distribuées.")

    accounts = [a for a in t.contest_accounts if not a.is_disqualified]
    accounts.sort(key=lambda a: a.equity, reverse=True)

    t.status = "COMPLETED"

    prize_pool = float(t.guaranteed_prize_pool or 0.0)
    distribution_pcts = [0.50, 0.30, 0.20]
    vpr_boosts = [150.0, 80.0, 40.0]

    podium = []
    for rank_idx, acc in enumerate(accounts[:3]):
        pct = distribution_pcts[rank_idx]
        prize = round(prize_pool * pct, 2)
        vpr_gain = vpr_boosts[rank_idx]

        wallet = acc.user.wallet
        if not wallet:
            wallet = Wallet(user_id=acc.user.id, candle_balance=0.0, transfer_coin_balance=0.0)
            db.add(wallet)
            await db.flush()

        wallet.candle_balance += prize
        db.add(LedgerEntry(
            wallet_id=wallet.id,
            entry_type="TOURNAMENT_PRIZE",
            amount=prize,
            currency="CANDLE",
            metadata_json=json.dumps({
                "tournament_id": t.id,
                "tournament_title": t.title,
                "rank": rank_idx + 1,
                "prize_candles": prize
            })
        ))

        if acc.user.profile:
            acc.user.profile.vpr_score = round(acc.user.profile.vpr_score + vpr_gain, 1)

        podium.append({
            "rank": rank_idx + 1,
            "username": acc.user.username,
            "equity": round(acc.equity, 2),
            "prize_candles": prize,
            "vpr_boost": vpr_gain
        })

    await db.commit()
    return {
        "message": f"Le tournoi « {t.title} » a été clôturé avec succès.",
        "prize_pool_total": prize_pool,
        "podium": podium
    }


