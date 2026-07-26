from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from app.exceptions import (
    DomainException,
    domain_exception_handler,
    validation_exception_handler,
    global_exception_handler,
    http_exception_handler
)
from starlette.exceptions import HTTPException as StarletteHTTPException
from app.admin.routers.products import router as admin_product_router
from app.admin.routers.inventory import router as admin_inventory_router, warehouse_router as admin_warehouse_router
from app.admin.routers.orders import router as admin_order_router
from app.admin.routers.merchants import router as admin_merchant_router
from app.admin.routers.analytics import router as admin_analytics_router
from app.admin.routers.auth import router as admin_auth_router
from app.admin.routers.coupons import router as admin_coupons_router
from app.admin.routers.upload import router as admin_upload_router
from app.admin.routers.users import router as admin_users_router
from app.admin.routers.webhooks import router as admin_webhooks_router
from app.admin.routers.superadmin import router as superadmin_router
from app.admin.routers.ai import router as admin_ai_router
from app.admin.routers.export import router as admin_export_router
from app.admin.routers.customers import router as admin_customers_router
from app.admin.routers.referrals import router as admin_referrals_router
from app.admin.routers.notifications import router as admin_notifications_router
from app.admin.routers.search import router as admin_search_router
from app.admin.routers.docs import router as admin_docs_router
from app.admin.routers.support import router as admin_support_router
from app.admin.routers.marketing import router as admin_marketing_router
from app.admin.routers.audit import router as admin_audit_router
from app.admin.routers.settings import router as admin_settings_router
from app.admin.routers.billing import router as admin_billing_router
from app.limiter import limiter, RateLimitExceeded
from fastapi.responses import JSONResponse


admin_app = FastAPI(
    title="E-commerce Admin API",
    description="Admin operations for the E-commerce platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Exception handlers
admin_app.add_exception_handler(DomainException, domain_exception_handler)
admin_app.add_exception_handler(RequestValidationError, validation_exception_handler)
admin_app.add_exception_handler(StarletteHTTPException, http_exception_handler)
admin_app.add_exception_handler(Exception, global_exception_handler)

admin_app.state.limiter = limiter

async def custom_rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Rate limit exceeded. Please try again in a minute."}
    )

admin_app.add_exception_handler(RateLimitExceeded, custom_rate_limit_exceeded_handler)

# Security headers middleware (CSP, XSS protection)
@admin_app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response: Response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
        "style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: https://res.cloudinary.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "connect-src 'self' https://api.groq.com;"
    )
    return response

@admin_app.get("/health")
async def health_check():
    return {"status": "ok"}

admin_app.include_router(admin_product_router)
admin_app.include_router(admin_inventory_router)
admin_app.include_router(admin_warehouse_router)
admin_app.include_router(admin_order_router)
admin_app.include_router(admin_merchant_router)
admin_app.include_router(admin_analytics_router)
admin_app.include_router(admin_auth_router)
admin_app.include_router(admin_coupons_router)
admin_app.include_router(admin_upload_router)
admin_app.include_router(admin_users_router)
admin_app.include_router(admin_webhooks_router)
admin_app.include_router(superadmin_router)
admin_app.include_router(admin_ai_router)
admin_app.include_router(admin_export_router)
admin_app.include_router(admin_customers_router)
admin_app.include_router(admin_referrals_router)
admin_app.include_router(admin_notifications_router)
admin_app.include_router(admin_search_router)
admin_app.include_router(admin_docs_router)
admin_app.include_router(admin_support_router)
admin_app.include_router(admin_marketing_router)
admin_app.include_router(admin_audit_router)
admin_app.include_router(admin_settings_router)
admin_app.include_router(admin_billing_router)
