import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Float, Integer, Boolean, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Tournament(Base):
    __tablename__ = "tournaments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    title = Column(String(100), nullable=False)
    slug = Column(String(120), unique=True, index=True, nullable=False)
    category = Column(String(30), default="FOREX", nullable=False)  # FOREX, CRYPTO, INDICES, ALL_MARKETS
    tournament_type = Column(String(20), default="INDIVIDUAL", nullable=False)  # INDIVIDUAL, TEAM_CHAMPIONSHIP
    status = Column(String(25), default="DRAFT", nullable=False)  # DRAFT, PUBLISHED, REGISTRATION_OPEN, IN_PROGRESS, ENDED, UNDER_AUDIT, SETTLED
    candle_entry_cost = Column(Integer, default=0, nullable=False)
    guaranteed_prize_pool = Column(Float, default=0.0, nullable=False)
    initial_virtual_capital = Column(Float, default=50000.0, nullable=False)
    max_leverage = Column(Integer, default=30, nullable=False)
    max_drawdown_percent = Column(Float, default=10.0, nullable=False)
    max_participants = Column(Integer, default=500, nullable=False)
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    contest_accounts = relationship("ContestAccount", back_populates="tournament", cascade="all, delete-orphan")

class ContestAccount(Base):
    __tablename__ = "contest_accounts"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    tournament_id = Column(String(36), ForeignKey("tournaments.id", ondelete="RESTRICT"), nullable=False)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    balance = Column(Float, default=50000.0, nullable=False)
    equity = Column(Float, default=50000.0, nullable=False)
    high_water_mark = Column(Float, default=50000.0, nullable=False)
    current_drawdown = Column(Float, default=0.0, nullable=False)
    margin_used = Column(Float, default=0.0, nullable=False)
    is_disqualified = Column(Boolean, default=False, nullable=False)
    disqualification_reason = Column(String(255), nullable=True)
    rank_final = Column(Integer, nullable=True)
    
    # MetaTrader MT4 / MT5 Integration
    mt_login = Column(String(50), nullable=True)
    mt_password = Column(String(100), nullable=True)
    mt_server = Column(String(100), nullable=True)
    mt_platform = Column(String(10), default="MT5", nullable=True)
    is_mt_connected = Column(Boolean, default=False, nullable=False)
    last_mt_sync_at = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        UniqueConstraint("tournament_id", "user_id", name="unique_user_per_tournament"),
    )

    tournament = relationship("Tournament", back_populates="contest_accounts")
    user = relationship("User", back_populates="contest_accounts")
    positions = relationship("Position", back_populates="contest_account", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="contest_account", cascade="all, delete-orphan")
