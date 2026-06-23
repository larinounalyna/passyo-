"""main.py — FastAPI main entrypoint and router registration"""
import logging
from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded

from core.config import settings
from core.database import engine, Base, AsyncSessionLocal
from core.utils.limiter import limiter
from core.services.rbac_service import seed_roles_and_permissions

# Import routers
from core.routers.auth import router as auth_router
from core.routers.projects import router as projects_router
from core.routers.tasks import router as tasks_router
from core.routers.teams import router as teams_router
from core.routers.users import router as users_router
from core.routers.companies import router as companies_router
from core.routers.subscriptions import router as subscriptions_router
from core.routers.invitations import router as invitations_router
from core.routers.notifications import router as notifications_router
from core.routers.chatbot import router as chatbot_router
from core.routers.roles import router as roles_router
from core.routers.audit import router as audit_router
from core.routers.dashboard import router as dashboard_router
from core.routers.resources import router as resources_router
from core.routers.suivi import router as suivi_router
from core.routers.reports import router as reports_router

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.app_name,
    description="Passyo Construction Management Platform Core Backend API",
    version="1.0.0",
    # FIX: Disable automatic trailing-slash redirects.
    # By default FastAPI returns 307 Temporary Redirect when a request comes
    # in without a trailing slash (e.g. POST /api/v1/projects → 307 → /api/v1/projects/).
    # Browsers follow a 307 but STRIP the Authorization header on the redirect,
    # so FastAPI receives the second request without a token and returns 401.
    # Setting redirect_slashes=False makes FastAPI match both /path and /path/
    # directly, so the Authorization header is always preserved.
    redirect_slashes=False,
)

# SlowAPI Rate Limiter
app.state.limiter = limiter
@app.exception_handler(RateLimitExceeded)
def rate_limit_exceeded_handler(request, exc):
    return JSONResponse(
        status_code=429,
        content={"detail": "Rate limit exceeded"}
    )

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    # Import all models to register them on Base.metadata before creation
    from core import models
    logger.info("Initializing database schema...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    logger.info("Seeding system roles and permissions...")
    async with AsyncSessionLocal() as db:
        await seed_roles_and_permissions(db)
    logger.info("Startup sequence complete.")


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy", "service": "passyo-core-backend"}

# API v1 Router Registration
v1_router = APIRouter(prefix="/api/v1")
v1_router.include_router(auth_router)
v1_router.include_router(projects_router)
v1_router.include_router(tasks_router)
v1_router.include_router(teams_router)
v1_router.include_router(users_router)
v1_router.include_router(companies_router)
v1_router.include_router(subscriptions_router)
v1_router.include_router(invitations_router)
v1_router.include_router(notifications_router)
v1_router.include_router(chatbot_router)
v1_router.include_router(roles_router)
v1_router.include_router(audit_router)
v1_router.include_router(dashboard_router)
v1_router.include_router(resources_router)
v1_router.include_router(suivi_router)
v1_router.include_router(reports_router)

app.include_router(v1_router)