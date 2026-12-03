from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.database import get_db
from app.models.user import User
from app.models.wallet import LedgerEntry
from app.schemas.wallet import WalletOut, CandlePurchaseRequest, LedgerEntryOut
from app.services.auth_service import get_current_user
from app.services.wallet_service import WalletService

router = APIRouter()

@router.get("/balances", response_model=WalletOut)
async def get_wallet_balances(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    wallet = await WalletService.get_or_create_wallet(db, current_user.id)
    return wallet

@router.post("/candles/purchase", response_model=WalletOut)
async def purchase_candle_pack(
    payload: CandlePurchaseRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    wallet = await WalletService.purchase_candles(
        db=db,
        user_id=current_user.id,
        candle_amount=payload.candle_amount,
        eur_amount=payload.amount_eur,
        pack_id=payload.pack_id
    )
    return wallet

@router.get("/ledger", response_model=List[LedgerEntryOut])
async def get_ledger_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(LedgerEntry)
        .where(
            (LedgerEntry.source_account == f"USER_WALLET:{current_user.id}") |
            (LedgerEntry.destination_account == f"USER_WALLET:{current_user.id}")
        )
        .order_by(LedgerEntry.created_at.desc())
        .limit(50)
    )
    entries = (await db.execute(stmt)).scalars().all()
    return entries
