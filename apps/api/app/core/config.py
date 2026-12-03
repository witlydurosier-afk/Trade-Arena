import os
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "VANTEX Trading Arena"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"

    # Database: uses SQLite async by default for immediate local dev, or PostgreSQL when configured
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "sqlite+aiosqlite:///./vantex_dev.db"
    )

    # Redis: optional fallback to in-memory if Redis not reachable in dev
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # Security
    JWT_SECRET: str = os.getenv("JWT_SECRET", "vantex_super_secret_jwt_key_dev_2026_change_in_production")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours for dev convenience
    
    # Financial parameters
    CANDLE_BASE_PRICE_EUR: float = 0.10
    MERCATO_PLATFORM_FEE_PERCENT: float = 15.0

    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "*"
    ]

    class Config:
        case_sensitive = True

settings = Settings()
