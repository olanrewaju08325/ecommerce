from fastapi import Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel
from typing import Any, Dict, Optional
import logging

logger = logging.getLogger(__name__)

class ProblemDetail(BaseModel):
    type: str
    title: str
    status: int
    detail: str
    instance: str
    errors: Optional[list] = None

class DomainException(Exception):
    def __init__(self, type_uri: str, title: str, status_code: int, detail: str):
        self.type = type_uri
        self.title = title
        self.status = status_code
        self.detail = detail

class OutOfStockError(DomainException):
    def __init__(self, detail: str):
        super().__init__(
            type_uri="https://ecommerce.api/errors/out-of-stock",
            title="Insufficient Inventory",
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=detail
        )

class PriceChangedError(DomainException):
    def __init__(self, detail: str):
        super().__init__(
            type_uri="https://ecommerce.api/errors/price-changed",
            title="Price Changed",
            status_code=status.HTTP_409_CONFLICT,
            detail=detail
        )

class CartEmptyError(DomainException):
    def __init__(self, detail: str = "Cart is empty"):
        super().__init__(
            type_uri="https://ecommerce.api/errors/cart-empty",
            title="Cart Empty",
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=detail
        )

async def domain_exception_handler(request: Request, exc: DomainException):
    problem = ProblemDetail(
        type=exc.type,
        title=exc.title,
        status=exc.status,
        detail=exc.detail,
        instance=request.url.path
    )
    return JSONResponse(status_code=exc.status, content=problem.model_dump(exclude_none=True))

async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = [{"loc": err["loc"], "msg": err["msg"], "type": err["type"]} for err in exc.errors()]
    problem = ProblemDetail(
        type="https://ecommerce.api/errors/validation-error",
        title="Validation Error",
        status=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail="The request payload is invalid.",
        instance=request.url.path,
        errors=errors
    )
    return JSONResponse(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, content=problem.model_dump(exclude_none=True))

async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled exception occurred")
    problem = ProblemDetail(
        type="https://ecommerce.api/errors/internal-server-error",
        title="Internal Server Error",
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="An unexpected error occurred.",
        instance=request.url.path
    )
    return JSONResponse(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, content=problem.model_dump(exclude_none=True))
