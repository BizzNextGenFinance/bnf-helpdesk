from fastapi import APIRouter
from datetime import datetime
from pydantic import BaseModel
from app.core import settings

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    status: str
    timestamp: str
    version: str
    service: str


class ReadyResponse(BaseModel):
    status: str
    timestamp: str
    services: dict


@router.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="healthy",
        timestamp=datetime.utcnow().isoformat(),
        version=settings.APP_VERSION,
        service=settings.APP_NAME
    )


@router.get("/live")
async def liveness():
    return {"status": "alive", "timestamp": datetime.utcnow().isoformat()}


@router.get("/ready", response_model=ReadyResponse)
async def readiness():
    services = {
        "bedrock": "up",
        "vector_store": "up"
    }

    return ReadyResponse(
        status="ready",
        timestamp=datetime.utcnow().isoformat(),
        services=services
    )
