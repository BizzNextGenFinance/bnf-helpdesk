"""
Reranker Service

Re-ranks search results using Cohere Rerank model on AWS Bedrock.
Improves RAG accuracy by using cross-encoder to score query-document pairs.
"""

import asyncio
import threading
import time
from abc import ABC, abstractmethod
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from typing import List, Optional

import boto3
from botocore.exceptions import ClientError

from app.core import settings, logger
from app.core.exceptions import AIEngineError


class RerankerError(AIEngineError):
    """Reranker-specific error"""
    def __init__(self, message: str, details: Optional[dict] = None):
        super().__init__(message, "RERANKER_ERROR", details)


@dataclass
class RerankResult:
    """Single reranked result"""
    index: int
    relevance_score: float


class IRerankerService(ABC):
    """Interface for Reranker Service"""

    @abstractmethod
    async def rerank(
        self,
        query: str,
        documents: List[str],
        top_n: Optional[int] = None,
    ) -> List[RerankResult]:
        """
        Rerank documents based on relevance to query.

        Args:
            query: The search query
            documents: List of document texts to rerank
            top_n: Number of top results to return (default: all)

        Returns:
            List of RerankResult sorted by relevance (highest first)
        """
        pass

    @abstractmethod
    def get_metrics(self) -> dict:
        """Get service metrics"""
        pass


@dataclass
class RerankerMetrics:
    """Metrics for reranker service"""
    total_requests: int = 0
    successful_requests: int = 0
    failed_requests: int = 0
    total_documents_reranked: int = 0
    total_latency_ms: int = 0
    _lock: threading.Lock = field(default_factory=threading.Lock)

    def record_success(self, latency_ms: int, doc_count: int):
        with self._lock:
            self.total_requests += 1
            self.successful_requests += 1
            self.total_latency_ms += latency_ms
            self.total_documents_reranked += doc_count

    def record_failure(self):
        with self._lock:
            self.total_requests += 1
            self.failed_requests += 1

    def to_dict(self) -> dict:
        with self._lock:
            avg_latency = (
                self.total_latency_ms / self.successful_requests
                if self.successful_requests > 0 else 0
            )
            return {
                "total_requests": self.total_requests,
                "successful_requests": self.successful_requests,
                "failed_requests": self.failed_requests,
                "success_rate": (
                    self.successful_requests / self.total_requests
                    if self.total_requests > 0 else 1.0
                ),
                "avg_latency_ms": round(avg_latency, 2),
                "total_documents_reranked": self.total_documents_reranked,
            }


class BedrockRerankerService(IRerankerService):
    """
    AWS Bedrock Cohere Rerank Service.

    Uses cohere.rerank-v3-5:0 model in us-east-1 region.
    Cross-encoder approach provides better semantic matching than embeddings alone.
    """

    def __init__(
        self,
        model_id: Optional[str] = None,
        region: Optional[str] = None,
        default_top_n: int = 5,
        timeout_seconds: int = 30,
        max_concurrent_requests: int = 5,
    ):
        self._model_id = model_id or settings.RERANKER_MODEL_ID
        self._region = region or settings.RERANKER_REGION
        self._default_top_n = default_top_n
        self._timeout_seconds = timeout_seconds

        self._semaphore = asyncio.Semaphore(max_concurrent_requests)
        self._thread_pool = ThreadPoolExecutor(
            max_workers=3,
            thread_name_prefix="reranker_worker"
        )
        self._metrics = RerankerMetrics()

        # Build model ARN
        self._model_arn = f"arn:aws:bedrock:{self._region}::foundation-model/{self._model_id}"

        # Create client for reranker region (may differ from main region)
        client_kwargs = {"region_name": self._region}
        if settings.AWS_ACCESS_KEY_ID and settings.AWS_SECRET_ACCESS_KEY:
            client_kwargs["aws_access_key_id"] = settings.AWS_ACCESS_KEY_ID
            client_kwargs["aws_secret_access_key"] = settings.AWS_SECRET_ACCESS_KEY
            if settings.AWS_SESSION_TOKEN:
                client_kwargs["aws_session_token"] = settings.AWS_SESSION_TOKEN

        self._client = boto3.client("bedrock-agent-runtime", **client_kwargs)

        logger.info(
            f"Initialized Bedrock Reranker service: model={self._model_id}, "
            f"region={self._region}"
        )

    def _invoke_rerank(
        self,
        query: str,
        documents: List[str],
        top_n: int,
    ) -> List[RerankResult]:
        """Synchronous rerank invocation"""

        # Build sources list
        sources = [
            {
                "type": "INLINE",
                "inlineDocumentSource": {
                    "type": "TEXT",
                    "textDocument": {"text": doc}
                }
            }
            for doc in documents
        ]

        response = self._client.rerank(
            queries=[
                {"type": "TEXT", "textQuery": {"text": query}}
            ],
            sources=sources,
            rerankingConfiguration={
                "type": "BEDROCK_RERANKING_MODEL",
                "bedrockRerankingConfiguration": {
                    "modelConfiguration": {
                        "modelArn": self._model_arn
                    },
                    "numberOfResults": min(top_n, len(documents))
                }
            }
        )

        results = [
            RerankResult(
                index=r["index"],
                relevance_score=r["relevanceScore"]
            )
            for r in response.get("results", [])
        ]

        return results

    async def rerank(
        self,
        query: str,
        documents: List[str],
        top_n: Optional[int] = None,
    ) -> List[RerankResult]:
        """
        Rerank documents based on relevance to query.

        Uses Cohere Rerank cross-encoder for semantic scoring.
        """
        if not documents:
            return []

        top_n = top_n or self._default_top_n
        start_time = time.time()

        async with self._semaphore:
            try:
                loop = asyncio.get_event_loop()
                results = await asyncio.wait_for(
                    loop.run_in_executor(
                        self._thread_pool,
                        self._invoke_rerank,
                        query,
                        documents,
                        top_n,
                    ),
                    timeout=self._timeout_seconds
                )

                latency_ms = int((time.time() - start_time) * 1000)
                self._metrics.record_success(latency_ms, len(documents))

                logger.debug(
                    f"Reranked {len(documents)} docs in {latency_ms}ms, "
                    f"top score: {results[0].relevance_score:.3f}" if results else ""
                )

                return results

            except asyncio.TimeoutError:
                self._metrics.record_failure()
                logger.error(f"Reranker timeout after {self._timeout_seconds}s")
                raise RerankerError(f"Reranker timeout after {self._timeout_seconds}s")

            except ClientError as e:
                self._metrics.record_failure()
                error_code = e.response.get("Error", {}).get("Code", "")
                error_msg = e.response.get("Error", {}).get("Message", str(e))
                logger.error(f"Reranker error: {error_code} - {error_msg}")
                raise RerankerError(f"Bedrock error: {error_code} - {error_msg}")

            except Exception as e:
                self._metrics.record_failure()
                logger.error(f"Unexpected reranker error: {e}", exc_info=True)
                raise RerankerError(f"Unexpected error: {str(e)}")

    def get_metrics(self) -> dict:
        """Get service metrics"""
        metrics = self._metrics.to_dict()
        metrics["model"] = self._model_id
        metrics["region"] = self._region
        return metrics

    async def close(self):
        """Cleanup resources"""
        self._thread_pool.shutdown(wait=False)
        logger.info("Reranker service shut down")


class NoOpRerankerService(IRerankerService):
    """
    No-op reranker that returns documents in original order.
    Used when reranking is disabled.
    """

    async def rerank(
        self,
        query: str,
        documents: List[str],
        top_n: Optional[int] = None,
    ) -> List[RerankResult]:
        top_n = top_n or len(documents)
        return [
            RerankResult(index=i, relevance_score=1.0 - (i * 0.01))
            for i in range(min(top_n, len(documents)))
        ]

    def get_metrics(self) -> dict:
        return {"enabled": False}


# Singleton management
_reranker_service: Optional[IRerankerService] = None
_service_lock = threading.Lock()


def get_reranker_service() -> IRerankerService:
    """Get thread-safe singleton reranker service instance"""
    global _reranker_service

    if _reranker_service is None:
        with _service_lock:
            if _reranker_service is None:
                if settings.RERANKER_ENABLED:
                    _reranker_service = BedrockRerankerService()
                else:
                    _reranker_service = NoOpRerankerService()
                    logger.info("Reranker disabled, using no-op service")

    return _reranker_service


def reset_reranker_service() -> None:
    """Reset singleton service (for testing)"""
    global _reranker_service
    with _service_lock:
        _reranker_service = None
