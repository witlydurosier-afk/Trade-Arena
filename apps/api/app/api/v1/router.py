from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.tournaments import router as tournaments_router
from app.api.v1.trading import router as trading_router
from app.api.v1.wallet import router as wallet_router
from app.api.v1.teams import router as teams_router
from app.api.v1.mercato import router as mercato_router
from app.api.v1.social import router as social_router
from app.api.v1.rankings import router as rankings_router
from app.api.v1.admin import router as admin_router

api_router = APIRouter()

api_router.include_router(auth_router, prefix="/auth", tags=["Authentication & Profiles"])
api_router.include_router(tournaments_router, prefix="/tournaments", tags=["Tournaments"])
api_router.include_router(trading_router, prefix="/trading", tags=["Trading Engine & Orders"])
api_router.include_router(wallet_router, prefix="/wallet", tags=["Wallet & Ledger"])
api_router.include_router(teams_router, prefix="/teams", tags=["Teams"])
api_router.include_router(mercato_router, prefix="/mercato", tags=["Transfer Market"])
api_router.include_router(social_router, prefix="/social", tags=["Social Network & Profiles"])
api_router.include_router(rankings_router, prefix="/rankings", tags=["Global Leaderboards"])
api_router.include_router(admin_router, prefix="/admin", tags=["Back-Office & Administration"])
