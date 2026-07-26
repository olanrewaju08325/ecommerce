"""
Public Status Page endpoint — unauthenticated health aggregator.
"""
from fastapi import APIRouter
from sqlalchemy import text
from datetime import datetime, timezone

router = APIRouter(prefix="/status", tags=["status"])


async def _check_db() -> dict:
    try:
        from app.database import AsyncSessionLocal
        async with AsyncSessionLocal() as db:
            await db.execute(text("SELECT 1"))
        return {"status": "operational", "latency_ms": 0}
    except Exception as e:
        return {"status": "degraded", "error": str(e)}


async def _check_groq() -> dict:
    import httpx
    try:
        from app.config import get_settings
        settings = get_settings()
        if not settings.GROQ_API_KEY:
            return {"status": "not_configured"}
        async with httpx.AsyncClient(timeout=5) as client:
            resp = await client.get(
                "https://api.groq.com/openai/v1/models",
                headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}"}
            )
        return {"status": "operational" if resp.status_code == 200 else "degraded"}
    except Exception as e:
        return {"status": "degraded", "error": str(e)[:60]}


@router.get("")
async def get_status():
    """Public health endpoint — no auth required."""
    db_health = await _check_db()
    groq_health = await _check_groq()

    all_operational = all(
        s.get("status") == "operational"
        for s in [db_health, groq_health]
    )

    return {
        "status": "operational" if all_operational else "degraded",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "services": {
            "database": db_health,
            "ai_service": groq_health,
            "api": {"status": "operational"},
        },
    }
