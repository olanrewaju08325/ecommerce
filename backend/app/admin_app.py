from fastapi import FastAPI
from app.exceptions import (
    DomainException,
    domain_exception_handler,
    validation_exception_handler,
    global_exception_handler
)
from fastapi.exceptions import RequestValidationError
from app.admin.routers.products import router as admin_product_router
from app.admin.routers.inventory import router as admin_inventory_router, warehouse_router as admin_warehouse_router
from app.admin.routers.orders import router as admin_order_router
from app.admin.routers.merchants import router as admin_merchant_router
from app.admin.routers.analytics import router as admin_analytics_router
from app.admin.routers.auth import router as admin_auth_router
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
admin_app.add_exception_handler(Exception, global_exception_handler)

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
