from fastapi import APIRouter
from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from app.core import settings, logger
from app.core.database import check_db_connection
from app.services import get_llm_client, get_embedding_service

router = APIRouter(tags=["health"])


class LLMHealthStatus(BaseModel):
    status: str
    model: str
    latency_ms: Optional[int] = None
    error: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    timestamp: str
    version: str
    service: str
    llm: Optional[LLMHealthStatus] = None


class ReadyResponse(BaseModel):
    status: str
    timestamp: str
    services: dict


@router.get("/health", response_model=HealthResponse)
async def health_check(include_llm: bool = False):
    """
    Health check endpoint.

    Args:
        include_llm: If True, also checks LLM connectivity (slower)

    Returns:
        Health status with optional LLM status
    """
    llm_status = None

    if include_llm:
        try:
            llm_client = get_llm_client()
            llm_health = await llm_client.health_check()
            llm_status = LLMHealthStatus(**llm_health)
        except Exception as e:
            logger.error(f"LLM health check failed: {e}")
            llm_status = LLMHealthStatus(
                status="error",
                model=settings.BEDROCK_MODEL_ID,
                error=str(e)
            )

    return HealthResponse(
        status="healthy",
        timestamp=datetime.utcnow().isoformat(),
        version=settings.APP_VERSION,
        service=settings.APP_NAME,
        llm=llm_status
    )


@router.get("/live")
async def liveness():
    """Kubernetes liveness probe - checks if service is running"""
    return {"status": "alive", "timestamp": datetime.utcnow().isoformat()}


@router.get("/ready", response_model=ReadyResponse)
async def readiness():
    """
    Kubernetes readiness probe - checks if service can handle requests.

    Performs actual connectivity checks to dependencies.
    """
    services = {}

    try:
        llm_client = get_llm_client()
        llm_health = await llm_client.health_check()
        services["bedrock"] = llm_health.get("status", "unknown")
    except Exception as e:
        logger.error(f"Bedrock health check failed: {e}")
        services["bedrock"] = "down"

    # Database check
    try:
        db_connected = await check_db_connection()
        services["database"] = "connected" if db_connected else "down"
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        services["database"] = "down"

    # Embedding service check
    try:
        embedding_service = get_embedding_service()
        embedding_health = await embedding_service.health_check()
        services["embedding"] = embedding_health.get("status", "unknown")
    except Exception as e:
        logger.error(f"Embedding health check failed: {e}")
        services["embedding"] = "down"

    all_services_up = all(
        s in ("connected", "ready") for s in services.values()
    )
    overall_status = "ready" if all_services_up else "degraded"

    return ReadyResponse(
        status=overall_status,
        timestamp=datetime.utcnow().isoformat(),
        services=services
    )


@router.get("/health/llm", response_model=LLMHealthStatus)
async def llm_health_check():
    """
    Dedicated LLM health check endpoint.

    Returns detailed LLM connectivity status including latency.
    """
    try:
        llm_client = get_llm_client()
        health = await llm_client.health_check()
        return LLMHealthStatus(**health)
    except Exception as e:
        logger.error(f"LLM health check failed: {e}")
        return LLMHealthStatus(
            status="error",
            model=settings.BEDROCK_MODEL_ID,
            error=str(e)
        )


@router.get("/metrics/llm")
async def llm_metrics():
    """
    LLM client metrics for monitoring dashboards.

    Returns request counts, success rates, latency, token usage,
    circuit breaker state, and rate limit hits.
    """
    try:
        llm_client = get_llm_client()
        return llm_client.get_metrics()
    except Exception as e:
        logger.error(f"Failed to get LLM metrics: {e}")
        return {"error": str(e)}
