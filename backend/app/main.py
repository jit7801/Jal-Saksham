"""FastAPI application entry point for JalSaksham."""

import logging
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import router as api_router
from app.core.config import settings

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("jalsaksham")

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Multilingual groundwater quality intelligence prototype for Rajasthan. "
        "All seeded data is illustrative demo data, not a household water test."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Return consistent structured validation errors without leaking internals."""
    return JSONResponse(
        status_code=422,
        content={
            "detail": {
                "error": "validation_error",
                "message": "Invalid request parameters.",
                "message_hi": "अनुरोध पैरामीटर अमान्य हैं।",
                "errors": exc.errors(),
            }
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch unexpected errors safely without exposing stack traces or file paths."""
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={
            "detail": {
                "error": "internal_server_error",
                "message": "An unexpected server error occurred.",
                "message_hi": "सर्वर में एक अप्रत्याशित त्रुटि हुई।",
            }
        },
    )


app.include_router(api_router)


@app.get("/", tags=["Root"])
def root() -> dict[str, str]:
    return {
        "service": settings.app_name,
        "docs": "/docs",
        "health": "/api/health",
        "disclaimer": settings.demo_disclaimer_en,
    }


@app.get("/health", tags=["Root"])
def root_health() -> dict[str, str]:
    """Lightweight root health-check alias for Render."""
    return {"status": "ok", "service": settings.app_name}
