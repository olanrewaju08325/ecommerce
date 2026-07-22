from fastapi import FastAPI
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.logging_config import setup_logging
from app.admin_app import admin_app
from app.exceptions import (
    DomainException,
    domain_exception_handler,
    validation_exception_handler,
    global_exception_handler
)
from fastapi.exceptions import RequestValidationError
from app.routers.auth import router as auth_router
from app.routers.products import router as product_router, category_router
from app.routers.cart import router as cart_router
from app.routers.orders import router as order_router
from app.routers.webhooks import router as webhook_router
from app.routers.chatbot import router as chatbot_router

settings = get_settings()

# Setup logging
setup_logging(settings.LOG_LEVEL)

from contextlib import asynccontextmanager
from app.services.auth_service import cleanup_expired_tokens
from app.services.cart_service import CartService
from app.database import AsyncSessionLocal

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Cleanup expired tokens and stale carts
    async with AsyncSessionLocal() as db:
        await cleanup_expired_tokens(db)
        await CartService.cleanup_stale_carts(db)
    yield
    # Shutdown logic if needed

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

# Exception handlers
app.add_exception_handler(DomainException, domain_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, global_exception_handler)

# Mount admin sub-application
app.mount("/admin", admin_app)

@app.get("/", include_in_schema=False)
async def root_redirect():
    return RedirectResponse(url="/docs")

@app.get("/health")
async def health_check():
    return {"status": "ok"}

app.include_router(auth_router)
app.include_router(product_router)
app.include_router(category_router)
app.include_router(cart_router)
app.include_router(order_router)
app.include_router(webhook_router)
app.include_router(chatbot_router)
