from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import time
import uuid

from app.core import settings, logger
from app.api import api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")

    # Initialize database (create tables, enable pgvector)
    from app.core.database import init_db, close_db
    try:
        await init_db()
    except Exception as e:
        logger.error(f"Database initialization failed: {e}")
        raise

    yield

    # Cleanup resources
    from app.services import get_llm_client, get_embedding_service
    try:
        client = get_llm_client()
        if hasattr(client, 'close'):
            await client.close()
    except Exception as e:
        logger.warning(f"Error during LLM client cleanup: {e}")

    try:
        embedding_service = get_embedding_service()
        if hasattr(embedding_service, 'close'):
            await embedding_service.close()
    except Exception as e:
        logger.warning(f"Error during embedding service cleanup: {e}")

    try:
        await close_db()
    except Exception as e:
        logger.warning(f"Error during database cleanup: {e}")

    logger.info("Shutting down AI Engine")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.DEBUG else [settings.BACKEND_API_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_request_id(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    start_time = time.time()

    response = await call_next(request)

    process_time = time.time() - start_time
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Process-Time"] = str(process_time)

    logger.info(
        f"{request.method} {request.url.path} - {response.status_code} - {process_time:.3f}s"
    )

    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": {
                "code": "SYS_001",
                "message": "An unexpected error occurred"
            }
        }
    )


app.include_router(api_router, prefix="/api/v1")


@app.get("/")
async def root():
    return {
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs" if settings.DEBUG else None
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG
    )
