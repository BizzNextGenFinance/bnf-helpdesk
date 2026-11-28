"""
Knowledge API Routes

Endpoints for knowledge base search.
Embedding operations are handled by background workers.
"""

from typing import Optional, List

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.core import logger
from app.core.exceptions import RAGSearchError
from app.services.rag_service import get_rag_service
from app.repositories.knowledge_repository import SearchResult


router = APIRouter(prefix="/knowledge", tags=["Knowledge"])


class SearchRequest(BaseModel):
    """Request body for knowledge search"""
    query: str = Field(..., min_length=3, max_length=500, description="Search query")
    limit: int = Field(default=5, ge=1, le=20, description="Max results")
    category: Optional[str] = Field(
        default=None,
        description="Category filter: FAQ, Policy, Product, Process"
    )
    min_score: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=1.0,
        description="Minimum similarity score (0-1)"
    )


class SearchResponse(BaseModel):
    """Response from knowledge search"""
    success: bool = True
    query: str
    results: List[SearchResult]
    context_text: str
    total_found: int
    search_time_ms: int


class ErrorResponse(BaseModel):
    """Standard error response"""
    success: bool = False
    error: dict


@router.post(
    "/search",
    response_model=SearchResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Invalid request"},
        500: {"model": ErrorResponse, "description": "Search failed"},
    },
)
async def search_knowledge(request: SearchRequest):
    """
    Search the knowledge base for relevant content.

    Uses vector similarity search to find the most relevant articles
    for the given query. Results include similarity scores and can be
    filtered by category.
    """
    try:
        rag_service = get_rag_service()

        result = await rag_service.search(
            query=request.query,
            limit=request.limit,
            category=request.category,
            min_score=request.min_score,
        )

        return SearchResponse(
            query=result.query,
            results=result.results,
            context_text=result.context_text,
            total_found=result.total_found,
            search_time_ms=result.search_time_ms,
        )

    except RAGSearchError as e:
        logger.error(f"Search failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": e.code, "message": e.message},
        )


@router.get("/metrics")
async def get_metrics():
    """Get RAG service metrics"""
    rag_service = get_rag_service()
    return {
        "success": True,
        "metrics": rag_service.get_metrics(),
    }
