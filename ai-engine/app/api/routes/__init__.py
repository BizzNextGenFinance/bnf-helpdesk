from fastapi import APIRouter
from .health import router as health_router
from .chat import router as chat_router
from .admin import router as admin_router
from .knowledge import router as knowledge_router
from .email import router as email_router
from .analytics import router as analytics_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(chat_router)
api_router.include_router(admin_router)
api_router.include_router(knowledge_router)
api_router.include_router(email_router)
api_router.include_router(analytics_router)
