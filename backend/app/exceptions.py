from fastapi import Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
import logging

logger = logging.getLogger(__name__)


# ─── Standardized error response ─────────────────────────────────────────────
def _error_response(code: str, message: str, status_code: int) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"error": {"code": code, "message": message}},
    )


# ─── Domain exceptions ────────────────────────────────────────────────────────
class DomainException(Exception):
    def __init__(self, code: str, message: str, status_code: int):
        self.code = code
        self.message = message
        self.status_code = status_code


class OutOfStockError(DomainException):
    def __init__(self, detail: str = "One or more products are out of stock"):
        super().__init__(code="OUT_OF_STOCK", message=detail, status_code=422)


class PriceChangedError(DomainException):
    def __init__(self, detail: str = "Product price changed since cart was created"):
        super().__init__(code="PRICE_CHANGED", message=detail, status_code=409)


class CartEmptyError(DomainException):
    def __init__(self, detail: str = "Cart is empty"):
        super().__init__(code="CART_EMPTY", message=detail, status_code=400)


class InvalidOrderTransitionError(DomainException):
    def __init__(self, from_status: str, to_status: str):
        super().__init__(
            code="INVALID_ORDER_TRANSITION",
            message=f"Cannot transition order from '{from_status}' to '{to_status}'.",
            status_code=400,
        )


# ─── Exception handlers ───────────────────────────────────────────────────────
async def domain_exception_handler(request: Request, exc: DomainException):
    return _error_response(exc.code, exc.message, exc.status_code)


async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = [f"{'.'.join(str(l) for l in err['loc'])}: {err['msg']}" for err in exc.errors()]
    return _error_response(
        code="VALIDATION_ERROR",
        message="; ".join(errors),
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
    )

async def http_exception_handler(request: Request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
    )

async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled exception occurred")
    return _error_response(
        code="INTERNAL_SERVER_ERROR",
        message="An unexpected error occurred. Please try again later.",
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
