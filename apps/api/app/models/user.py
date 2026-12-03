import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Float, Integer, ForeignKey, Text, CheckConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    username = Column(String(30), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="TRADER", nullable=False)  # TRADER, CAPTAIN, ADMIN, SUPER_ADMIN
    kyc_tier = Column(String(10), default="TIER_0", nullable=False)
    is_2fa_enabled = Column(Boolean, default=False, nullable=False)
    status = Column(String(20), default="ACTIVE", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    profile = relationship("Profile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    wallet = relationship("Wallet", back_populates="user", uselist=False, cascade="all, delete-orphan")
    contest_accounts = relationship("ContestAccount", back_populates="user")
    team_membership = relationship("TeamMember", back_populates="user", uselist=False)

class Profile(Base):
    __tablename__ = "profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    avatar_url = Column(String(512), nullable=True)
    bio = Column(String(280), nullable=True)
    country_code = Column(String(2), nullable=True)
    vpr_score = Column(Float, default=100.0, nullable=False)
    win_rate = Column(Float, default=0.0, nullable=False)
    profit_factor = Column(Float, default=0.0, nullable=False)
    avg_drawdown = Column(Float, default=0.0, nullable=False)
    total_competitions_played = Column(Integer, default=0, nullable=False)
    podium_gold = Column(Integer, default=0, nullable=False)
    podium_silver = Column(Integer, default=0, nullable=False)
    podium_bronze = Column(Integer, default=0, nullable=False)
    is_available_for_transfer = Column(Boolean, default=False, nullable=False)
    asking_price_tc = Column(Float, default=0.0, nullable=True)

    user = relationship("User", back_populates="profile")

class UserFollower(Base):
    __tablename__ = "user_followers"

    follower_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    following_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint("follower_user_id != following_user_id", name="check_no_self_follow"),
    )

class SocialPost(Base):
    __tablename__ = "social_posts"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    post_type = Column(String(20), default="COMMUNITY", nullable=False)  # ANNOUNCEMENT, COMMUNITY, PODIUM, TRANSFER
    title = Column(String(120), nullable=False)
    content = Column(Text, nullable=False)
    badge = Column(String(30), default="COMMUNAUTÉ", nullable=False)
    likes_count = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User")
