"""
RAG (Retrieval Augmented Generation) Service

Orchestrates knowledge base search by:
1. Converting queries to embeddings
2. Searching vector store for similar chunks
3. Returning relevant context for LLM augmentation

Embedding operations are handled by background workers.
"""

import threading
import time
from abc import ABC, abstractmethod
from typing import List, Optional
from dataclasses import dataclass, field

from pydantic import BaseModel

from app.core import settings, logger
from app.core.database import get_db_session
from app.core.exceptions import RAGSearchError
from app.services.embedding_service import IEmbeddingService, get_embedding_service
from app.services.reranker_service import IRerankerService, get_reranker_service
from app.repositories.knowledge_repository import (
    KnowledgeRepository,
    SearchResult,
)


class RAGResult(BaseModel):
    """Result from RAG search"""
    query: str
    results: List[SearchResult]
    context_text: str
    search_time_ms: int
    total_found: int


class IRAGService(ABC):
    """Interface for RAG Service"""

    @abstractmethod
    async def search(
        self,
        query: str,
        limit: int = 5,
        category: Optional[str] = None,
        min_score: Optional[float] = None,
    ) -> RAGResult:
        """Search knowledge base and return relevant context"""
        pass

    @abstractmethod
    def get_metrics(self) -> dict:
        """Get service metrics"""
        pass


@dataclass
class RAGMetrics:
    """Metrics for RAG service"""
    total_searches: int = 0
    total_search_time_ms: int = 0
    _lock: threading.Lock = field(default_factory=threading.Lock)

    def record_search(self, latency_ms: int):
        with self._lock:
            self.total_searches += 1
            self.total_search_time_ms += latency_ms

    def to_dict(self) -> dict:
        with self._lock:
            avg_search = (
                self.total_search_time_ms / self.total_searches
                if self.total_searches > 0 else 0
            )
            return {
                "total_searches": self.total_searches,
                "avg_search_time_ms": round(avg_search, 2),
            }


class RAGService(IRAGService):
    """
    RAG Service implementation.

    Provides knowledge context for LLM queries via vector search.
    Embedding generation is handled by background workers.
    Optional reranking improves accuracy using cross-encoder.
    """

    def __init__(
        self,
        embedding_service: Optional[IEmbeddingService] = None,
        reranker_service: Optional[IRerankerService] = None,
    ):
        self._embedding_service = embedding_service or get_embedding_service()
        self._reranker_service = reranker_service or get_reranker_service()
        self._metrics = RAGMetrics()

        logger.info(
            f"Initialized RAG service (reranker={'enabled' if settings.RERANKER_ENABLED else 'disabled'})"
        )

    async def search(
        self,
        query: str,
        limit: int = 5,
        category: Optional[str] = None,
        min_score: Optional[float] = None,
    ) -> RAGResult:
        """
        Search knowledge base for relevant content.

        Process:
        1. Generate embedding for query
        2. Search vector store for similar chunks (get extra candidates if reranking)
        3. Rerank results using cross-encoder (if enabled)
        4. Format results with combined context

        Args:
            query: Search query text
            limit: Maximum number of results
            category: Optional category filter (FAQ, Policy, Product, Process)
            min_score: Minimum similarity score (0-1, default from settings)

        Returns:
            RAGResult with search results and combined context text
        """
        start_time = time.time()
        min_score = min_score or settings.MIN_SIMILARITY_SCORE

        try:
            query_embedding = await self._embedding_service.embed_text(query)

            # Get more candidates if reranking is enabled
            search_limit = (
                settings.RERANKER_CANDIDATES if settings.RERANKER_ENABLED else limit
            )

            async with get_db_session() as session:
                repo = KnowledgeRepository(session)
                results = await repo.search_similar(
                    query_embedding=query_embedding,
                    limit=search_limit,
                    category=category,
                    min_score=min_score,
                )

            # Rerank results if enabled and we have results
            if settings.RERANKER_ENABLED and results:
                results = await self._rerank_results(query, results, limit)

            context_text = self._build_context(results)
            search_time_ms = int((time.time() - start_time) * 1000)

            self._metrics.record_search(search_time_ms)

            rerank_status = "+rerank" if settings.RERANKER_ENABLED else ""
            logger.info(
                f"RAG search{rerank_status}: query='{query[:50]}...', "
                f"found={len(results)}, time={search_time_ms}ms, min_score={min_score}"
            )
            if results:
                logger.info(f"RAG top result: title='{results[0].title}', score={results[0].score:.3f}")
            else:
                logger.warning(f"RAG search returned 0 results for query: '{query[:100]}'")
                logger.warning(f"Try lowering MIN_SIMILARITY_SCORE (current: {min_score})")

            return RAGResult(
                query=query,
                results=results,
                context_text=context_text,
                search_time_ms=search_time_ms,
                total_found=len(results),
            )

        except Exception as e:
            logger.error(f"RAG search failed: {e}", exc_info=True)
            raise RAGSearchError(str(e))

    async def _rerank_results(
        self,
        query: str,
        results: List[SearchResult],
        limit: int,
    ) -> List[SearchResult]:
        """
        Rerank search results using cross-encoder.

        Args:
            query: Original search query
            results: Vector search results to rerank
            limit: Number of results to return after reranking

        Returns:
            Reranked and filtered results
        """
        try:
            # Extract chunk texts for reranking
            documents = [r.chunk_text for r in results]

            # Call reranker
            rerank_results = await self._reranker_service.rerank(
                query=query,
                documents=documents,
                top_n=limit,
            )

            # Reorder results based on rerank scores
            reranked = []
            for rr in rerank_results:
                result = results[rr.index]
                # Update score with rerank score (preserve original in case needed)
                reranked.append(SearchResult(
                    article_id=result.article_id,
                    title=result.title,
                    chunk_text=result.chunk_text,
                    chunk_index=result.chunk_index,
                    score=rr.relevance_score,  # Use rerank score
                    category=result.category,
                ))

            logger.debug(
                f"Reranked {len(results)} results, "
                f"top score changed: {results[0].score:.3f} -> {reranked[0].score:.3f}"
                if reranked else ""
            )

            return reranked

        except Exception as e:
            logger.warning(f"Reranking failed, using original order: {e}")
            # Fallback to original results if reranking fails
            return results[:limit]

    def _build_context(self, results: List[SearchResult]) -> str:
        """Build combined context text from search results"""
        if not results:
            return ""

        context_parts = []
        seen_articles = set()

        for result in results:
            if result.article_id not in seen_articles:
                context_parts.append(f"[{result.title}]")
                seen_articles.add(result.article_id)
            context_parts.append(result.chunk_text)
            context_parts.append("")

        return "\n".join(context_parts).strip()

    def get_metrics(self) -> dict:
        """Get service metrics"""
        metrics = self._metrics.to_dict()
        metrics["embedding_metrics"] = self._embedding_service.get_metrics()
        metrics["reranker_metrics"] = self._reranker_service.get_metrics()
        return metrics


_rag_service: Optional[IRAGService] = None
_service_lock = threading.Lock()


def get_rag_service() -> IRAGService:
    """Get thread-safe singleton RAG service instance"""
    global _rag_service

    if _rag_service is None:
        with _service_lock:
            if _rag_service is None:
                _rag_service = RAGService()

    return _rag_service


def reset_rag_service() -> None:
    """Reset singleton service (for testing)"""
    global _rag_service
    with _service_lock:
        _rag_service = None
