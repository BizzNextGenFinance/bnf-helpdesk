"""
Admin API Routes

Protected endpoint for prompt management.
"""

from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel
from typing import Optional

from app.core import settings, logger
from app.prompts import get_prompt_manager

router = APIRouter(prefix="/admin", tags=["admin"])


class ReloadResponse(BaseModel):
    success: bool
    message: str


def _check_admin_auth(authorization: Optional[str] = None) -> bool:
    """Placeholder for admin auth - implement before production"""
    if settings.DEBUG:
        return True
    return authorization is not None


@router.post("/prompts/reload", response_model=ReloadResponse)
async def reload_prompts(authorization: Optional[str] = Header(None)):
    """Reload prompt templates from disk without restart"""
    if not _check_admin_auth(authorization):
        raise HTTPException(status_code=401, detail="Unauthorized")

    try:
        manager = get_prompt_manager()
        manager.reload()
        return ReloadResponse(success=True, message="Prompts reloaded")
    except Exception as e:
        logger.error(f"Failed to reload prompts: {e}")
        raise HTTPException(status_code=500, detail=str(e))
