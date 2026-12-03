import uuid
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException, status
from app.models.wallet import Wallet, LedgerEntry

class WalletService:
    @staticmethod
    async def get_or_create_wallet(db: AsyncSession, user_id: str) -> Wallet:
        stmt = select(Wallet).where(Wallet.user_id == user_id)
        result = await db.execute(stmt)
        wallet = result.scalar_one_or_none()
        if not wallet:
            wallet = Wallet(user_id=user_id, candle_balance=100.0, transfer_coin_balance=0.0)  # 100 free starter candles for demo testing!
            db.add(wallet)
            await db.flush()
        return wallet

    @staticmethod
    async def record_ledger(
        db: AsyncSession,
        source: str,
        destination: str,
        amount: float,
        currency: str,
        entry_type: str,
        group_id: str = None
    ) -> LedgerEntry:
        if not group_id:
            group_id = str(uuid.uuid4())
        
        entry = LedgerEntry(
            transaction_group_id=group_id,
            source_account=source,
            destination_account=destination,
            amount=amount,
            currency=currency,
            entry_type=entry_type,
            created_at=datetime.utcnow()
        )
        db.add(entry)
        return entry

    @classmethod
    async def purchase_candles(
        cls,
        db: AsyncSession,
        user_id: str,
        candle_amount: float,
        eur_amount: float,
        pack_id: str
    ) -> Wallet:
        wallet = await cls.get_or_create_wallet(db, user_id)
        group_id = str(uuid.uuid4())

        # Double entry ledger record
        await cls.record_ledger(
            db=db,
            source="SYS_RESERVE_CANDLES",
            destination=f"USER_WALLET:{user_id}",
            amount=candle_amount,
            currency="CANDLE",
            entry_type=f"PURCHASE_PACK_{pack_id.upper()}",
            group_id=group_id
        )

        wallet.candle_balance += candle_amount
        wallet.version += 1
        await db.commit()
        await db.refresh(wallet)
        return wallet

    @classmethod
    async def debit_candles_for_tournament(
        cls,
        db: AsyncSession,
        user_id: str,
        cost: int,
        tournament_id: str
    ):
        if cost <= 0:
            return  # Free tournament

        wallet = await cls.get_or_create_wallet(db, user_id)
        if wallet.candle_balance < cost:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient Candles. You have {wallet.candle_balance}, but {cost} are required."
            )

        group_id = str(uuid.uuid4())
        await cls.record_ledger(
            db=db,
            source=f"USER_WALLET:{user_id}",
            destination=f"SYS_ESCROW_TOURNAMENT:{tournament_id}",
            amount=float(cost),
            currency="CANDLE",
            entry_type="TOURNAMENT_ENTRY_FEE",
            group_id=group_id
        )

        wallet.candle_balance -= float(cost)
        wallet.version += 1
        await db.flush()

    @classmethod
    async def settle_transfer_payout(
        cls,
        db: AsyncSession,
        target_user_id: str,
        gross_amount_tc: float
    ):
        wallet = await cls.get_or_create_wallet(db, target_user_id)
        platform_fee = gross_amount_tc * 0.15
        net_amount = gross_amount_tc * 0.85
        group_id = str(uuid.uuid4())

        # 1. Platform Fee Ledger
        await cls.record_ledger(
            db=db,
            source="SYS_ESCROW_MERCATO",
            destination="SYS_PLATFORM_REVENUE",
            amount=platform_fee,
            currency="TRANSFER_COIN",
            entry_type="MERCATO_COMMISSION_15",
            group_id=group_id
        )

        # 2. Player Payout Ledger
        await cls.record_ledger(
            db=db,
            source="SYS_ESCROW_MERCATO",
            destination=f"USER_WALLET:{target_user_id}",
            amount=net_amount,
            currency="TRANSFER_COIN",
            entry_type="MERCATO_PLAYER_NET_PAYOUT",
            group_id=group_id
        )

        wallet.transfer_coin_balance += net_amount
        wallet.version += 1
        await db.flush()

    @classmethod
    async def distribute_tournament_payout(
        cls,
        db: AsyncSession,
        user_id: str,
        amount_tc: float,
        rank: int,
        tournament_id: str,
        tournament_title: str
    ):
        """Credits tournament prize pool share to the podium finisher."""
        wallet = await cls.get_or_create_wallet(db, user_id)
        group_id = str(uuid.uuid4())

        await cls.record_ledger(
            db=db,
            source=f"SYS_ESCROW_TOURNAMENT:{tournament_id}",
            destination=f"USER_WALLET:{user_id}",
            amount=amount_tc,
            currency="TRANSFER_COIN",
            entry_type=f"PRIZE_PODIUM_RANK_{rank}",
            group_id=group_id
        )

        wallet.transfer_coin_balance += amount_tc
        wallet.version += 1
        await db.flush()
