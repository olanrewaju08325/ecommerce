from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.logging_config import setup_logging
from app.admin_app import admin_app
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.exceptions import (
    DomainException,
    domain_exception_handler,
    validation_exception_handler,
    global_exception_handler
)
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles
import os

from app.admin.routers import search as admin_search
from app.admin.routers import security as admin_security
from app.routers.auth import router as auth_router
from app.routers.products import router as product_router, category_router
from app.routers.cart import router as cart_router
from app.routers.orders import router as order_router
from app.routers.webhooks import router as webhook_router
from app.routers.chatbot import router as chatbot_router
from app.ws import router as ws_router
from app.routers.status import router as status_router
from app.limiter import limiter, _rate_limit_exceeded_handler, RateLimitExceeded

settings = get_settings()

# Setup logging
setup_logging(settings.LOG_LEVEL)

from contextlib import asynccontextmanager
from app.services.auth_service import cleanup_expired_tokens
from app.services.cart_service import CartService
from app.database import AsyncSessionLocal, get_db
from app.services.report_scheduler import start_scheduler, stop_scheduler
from app.models.waitlist import WaitlistSubscriber
from pydantic import BaseModel, EmailStr
from sqlalchemy.future import select
from sqlalchemy.ext.asyncio import AsyncSession

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Cleanup expired tokens and stale carts
    async with AsyncSessionLocal() as db:
        await cleanup_expired_tokens(db)
        await CartService.cleanup_stale_carts(db)
    
    start_scheduler()
    
    yield
    # Shutdown logic
    stop_scheduler()

app = FastAPI(
    title="E-commerce Public API",
    description="Public endpoints for the E-commerce platform",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.ALLOWED_ORIGINS.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Exception handlers
app.add_exception_handler(DomainException, domain_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, global_exception_handler)

# Mount admin sub-application
app.mount("/admin", admin_app)

# Mount static files for local uploads
os.makedirs("static/uploads", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", include_in_schema=False)
async def root_redirect():
    return RedirectResponse(url="/docs")

@app.get("/")
async def root():
    return {"message": "Welcome to TradePilot E-commerce API", "version": "1.0.0"}

@app.get("/run-migration")
async def run_migration(db: AsyncSession = Depends(get_db)):
    from sqlalchemy import text
    try:
        await db.execute(text("ALTER TABLE users ADD COLUMN b2b_tier VARCHAR"))
        await db.commit()
        res1 = "users b2b_tier added"
    except Exception as e:
        await db.rollback()
        res1 = f"users error: {str(e)}"
        
    try:
        await db.execute(text("ALTER TABLE product_variants ADD COLUMN b2b_pricing JSONB DEFAULT '{}'::jsonb"))
        await db.commit()
        res2 = "product_variants b2b_pricing added"
    except Exception as e:
        await db.rollback()
        res2 = f"product_variants error: {str(e)}"
        
    return {"res1": res1, "res2": res2}

@app.get("/health")
async def health_check():
    return {"status": "ok"}

class WaitlistCreateSchema(BaseModel):
    email: EmailStr

@app.post("/waitlist", status_code=201)
async def join_waitlist(data: WaitlistCreateSchema, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(WaitlistSubscriber).where(WaitlistSubscriber.email == data.email))
    if result.scalars().first():
        # Avoid disclosing if it exists for privacy/anti-spam, just return success
        return {"success": True, "message": "Joined waitlist successfully"}
    
    subscriber = WaitlistSubscriber(email=data.email)
    db.add(subscriber)
    await db.commit()
    return {"success": True, "message": "Joined waitlist successfully"}

from app.routers.wishlist import router as wishlist_router
from app.routers.storefront import router as public_storefront_router
from app.admin.routers.storefront import router as storefront_router
from app.admin.routers.bundles import router as bundles_router
from app.admin.routers.subscriptions import router as subscriptions_router

app.include_router(admin_search.router, prefix="/admin")
app.include_router(admin_security.router, prefix="/admin")
app.include_router(storefront_router, prefix="/admin")
app.include_router(bundles_router, prefix="/admin")
app.include_router(subscriptions_router, prefix="/admin")
app.include_router(auth_router)
app.include_router(product_router)
app.include_router(category_router)
app.include_router(cart_router)
app.include_router(order_router)
app.include_router(webhook_router)
app.include_router(chatbot_router)
app.include_router(ws_router)
app.include_router(status_router)
app.include_router(wishlist_router)
app.include_router(public_storefront_router)
