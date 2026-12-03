import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base, AsyncSessionLocal
from app.core.security import get_password_hash
from app.models.user import User, Profile
from app.models.wallet import Wallet
from sqlalchemy.future import select
import app.models  # ensure all models are registered
from app.api.v1.router import api_router
from app.websockets.connection_manager import manager
from app.services.trading_engine import TradingEngine

async def seed_super_admin():
    """Ensures the dedicated Master Admin account exists."""
    admin_email = "witlydurosier@gmail.com"
    admin_username = "Durosier"
    admin_pass = "Durosier?509"

    async with AsyncSessionLocal() as db:
        stmt = select(User).where((User.email == admin_email) | (User.username == admin_username))
        user = (await db.execute(stmt)).scalar_one_or_none()
        
        if not user:
            user = User(
                username=admin_username,
                email=admin_email,
                password_hash=get_password_hash(admin_pass),
                role="SUPER_ADMIN",
                status="ACTIVE"
            )
            db.add(user)
            await db.flush()

            profile = Profile(
                user_id=user.id,
                bio="Super Administrateur & Fondateur de la plateforme VANTEX",
                vpr_score=1000.0
            )
            db.add(profile)

            wallet = Wallet(
                user_id=user.id,
                candle_balance=99999.0,
                transfer_coin_balance=999999.0
            )
            db.add(wallet)
            await db.commit()
            print(f"[AUTH] Super Admin initialized: {admin_email} (Role: SUPER_ADMIN)")
        else:
            # Ensure proper credentials and master privileges
            user.role = "SUPER_ADMIN"
            user.status = "ACTIVE"
            user.password_hash = get_password_hash(admin_pass)
            await db.commit()
            print(f"[AUTH] Super Admin verified and updated: {admin_email}")

# Background ticker task to broadcast live simulated quotes
async def quote_ticker_worker():
    symbols = ["EURUSD", "BTCUSD", "US100", "XAUUSD", "ETHUSD", "GBPUSD"]
    while True:
        try:
            for s in symbols:
                tick = TradingEngine.simulate_next_tick(s)
                await manager.broadcast_market_tick(s, {"symbol": s, **tick})
            await asyncio.sleep(1.0)
        except asyncio.CancelledError:
            break
        except Exception:
            await asyncio.sleep(1.0)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create all tables if not exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    # Auto-seed Super Admin Master account
    await seed_super_admin()

    # Start background simulated ticker
    ticker_task = asyncio.create_task(quote_ticker_worker())
    yield
    # Shutdown
    ticker_task.cancel()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API v1 routes
app.include_router(api_router, prefix=settings.API_V1_STR)

# Realtime Market Quotes WebSocket
@app.websocket("/ws/v1/market-data/{symbol}")
async def websocket_market_data(websocket: WebSocket, symbol: str):
    await manager.connect_market(websocket, symbol)
    try:
        # Immediately send current quote
        quote = TradingEngine.get_symbol_price(symbol)
        await websocket.send_json({"symbol": symbol.upper(), **quote})
        while True:
            # Keep socket alive and receive client heartbeats/pings
            _ = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect_market(websocket, symbol)

@app.get("/health")
def healthcheck():
    return {
        "status": "healthy",
        "platform": "VANTEX",
        "version": settings.VERSION,
        "design": {
            "background": "#FFFFFF",
            "text": "#0F172A",
            "accent": "#DC2626"
        }
    }

@app.get("/")
def root():
    return {
        "message": "Welcome to VANTEX — Trading Competition & Social Trading Arena API",
        "docs": "/docs",
        "version": settings.VERSION
    }
