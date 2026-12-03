import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Float, Integer, ForeignKey, CheckConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Wallet(Base):
    __tablename__ = "wallets"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), unique=True, nullable=False)
    candle_balance = Column(Float, default=0.0, nullable=False)
    transfer_coin_balance = Column(Float, default=0.0, nullable=False)
    version = Column(Integer, default=1, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint("candle_balance >= 0.0", name="check_positive_candle_balance"),
        CheckConstraint("transfer_coin_balance >= 0.0", name="check_positive_tc_balance"),
    )

    user = relationship("User", back_populates="wallet")

class LedgerEntry(Base):
    __tablename__ = "ledger_entries"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    transaction_group_id = Column(String(36), nullable=False, index=True)
    source_account = Column(String(64), nullable=False)
    destination_account = Column(String(64), nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), nullable=False)  # CANDLE, TRANSFER_COIN, EUR, USD
    entry_type = Column(String(30), nullable=False)  # PURCHASE, TOURNAMENT_ENTRY, MERCATO_ESCROW, etc.
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    __table_args__ = (
        CheckConstraint("amount > 0.0", name="check_positive_ledger_amount"),
    )
