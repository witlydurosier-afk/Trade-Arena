import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Float, Boolean, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Team(Base):
    __tablename__ = "teams"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(50), unique=True, nullable=False)
    tag = Column(String(6), unique=True, nullable=False)  # ex: [VTX]
    logo_url = Column(String(512), nullable=True)
    description = Column(Text, nullable=True)
    captain_user_id = Column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    is_roster_locked = Column(Boolean, default=False, nullable=False)
    recruitment_balance_tc = Column(Float, default=0.0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    members = relationship("TeamMember", back_populates="team", cascade="all, delete-orphan")
    transfer_offers = relationship("TransferOffer", back_populates="buyer_team", cascade="all, delete-orphan")

class TeamMember(Base):
    __tablename__ = "team_members"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    team_id = Column(String(36), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), unique=True, nullable=False)
    role_in_team = Column(String(20), default="MEMBER", nullable=False)  # CAPTAIN, CO_CAPTAIN, MEMBER, BENCH
    joined_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    team = relationship("Team", back_populates="members")
    user = relationship("User", back_populates="team_membership")

class TransferOffer(Base):
    __tablename__ = "transfer_offers"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    buyer_team_id = Column(String(36), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False)
    target_user_id = Column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    gross_amount_tc = Column(Float, nullable=False)
    platform_fee_tc = Column(Float, nullable=False)  # 15%
    net_player_amount_tc = Column(Float, nullable=False)  # 85%
    status = Column(String(20), default="PENDING", nullable=False)  # PENDING, ACCEPTED, REJECTED, EXPIRED, CANCELLED
    message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    expires_at = Column(DateTime, nullable=False)

    buyer_team = relationship("Team", back_populates="transfer_offers")
    target_user = relationship("User", foreign_keys=[target_user_id])
