import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Position(Base):
    __tablename__ = "positions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    contest_account_id = Column(String(36), ForeignKey("contest_accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    symbol = Column(String(20), nullable=False, index=True)
    direction = Column(String(4), nullable=False)  # BUY, SELL
    volume_lot = Column(Float, nullable=False)
    entry_price = Column(Float, nullable=False)
    current_price = Column(Float, nullable=False)
    exit_price = Column(Float, nullable=True)
    stop_loss = Column(Float, nullable=True)
    take_profit = Column(Float, nullable=True)
    unrealized_pnl = Column(Float, default=0.0, nullable=False)
    realized_pnl = Column(Float, default=0.0, nullable=False)
    status = Column(String(20), default="OPEN", nullable=False, index=True)  # OPEN, CLOSED, FORCE_CLOSED, LIQUIDATED
    opened_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    closed_at = Column(DateTime, nullable=True)

    contest_account = relationship("ContestAccount", back_populates="positions")

class Order(Base):
    __tablename__ = "orders"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    contest_account_id = Column(String(36), ForeignKey("contest_accounts.id", ondelete="CASCADE"), nullable=False)
    symbol = Column(String(20), nullable=False)
    order_type = Column(String(20), nullable=False)  # BUY_MARKET, SELL_MARKET, STOP_LOSS, TAKE_PROFIT
    volume_lot = Column(Float, nullable=False)
    requested_price = Column(Float, nullable=False)
    executed_price = Column(Float, nullable=True)
    status = Column(String(20), default="PENDING", nullable=False)  # FILLED, REJECTED, CANCELLED
    reject_reason = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    contest_account = relationship("ContestAccount", back_populates="orders")

class AuditBreachLog(Base):
    __tablename__ = "audit_breach_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    contest_account_id = Column(String(36), ForeignKey("contest_accounts.id", ondelete="CASCADE"), nullable=False)
    breach_type = Column(String(50), nullable=False)
    severity = Column(String(10), default="DISQUALIFICATION", nullable=False)
    telemetry_data = Column(Text, nullable=False)  # JSON formatted
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
