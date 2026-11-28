"""
Embedding Service

Generates vector embeddings using AWS Bedrock Titan Embedding model.
Features: interface-based design, singleton pattern, error handling.
"""

import asyncio
import json
import threading
import time
from abc import ABC, abstractmethod
from concurrent.futures import ThreadPoolExecutor
from typing import List, Optional
from dataclasses import dataclass, field

import boto3
from botocore.exceptions import (
    ClientError,
    EndpointConnectionError,
    ReadTimeoutError,
)

from app.core import settings, logger
from app.core.exceptions import (
    EmbeddingError,
    EmbeddingConnectionError,
    EmbeddingTimeoutError,
)


class IEmbeddingService(ABC):
    """Interface for Embedding Service implementations"""

    @abstractmethod
    async def embed_text(self, text: str) -> List[float]:
        """Generate embedding vector for a single text"""
        pass

    @abstractmethod
    async def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for multiple texts"""
        pass

    @abstractmethod
    async def health_check(self) -> dict:
        """Check if embedding service is accessible"""
        pass

    @abstractmethod
    def get_metrics(self) -> dict:
        """Get service metrics for monitoring"""
        pass


@dataclass
class EmbeddingMetrics:
    """Metrics for monitoring embedding service"""
    total_requests: int = 0
    successful_requests: int = 0
    failed_requests: int = 0
    total_texts_embedded: int = 0
    total_latency_ms: int = 0
    _lock: threading.Lock = field(default_factory=threading.Lock)

    def record_success(self, latency_ms: int, text_count: int = 1):
        with self._lock:
            self.total_requests += 1
            self.successful_requests += 1
            self.total_latency_ms += latency_ms
            self.total_texts_embedded += text_count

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
                "total_texts_embedded": self.total_texts_embedded,
            }


class BedrockEmbeddingService(IEmbeddingService):
    """
    AWS Bedrock Titan Embedding Service.

    Uses amazon.titan-embed-text-v2:0 which produces 1024-dimensional vectors.
    Supports up to 8K tokens per request.
    """

    def __init__(
        self,
        model_id: Optional[str] = None,
        region: Optional[str] = None,
        max_input_tokens: int = 8000,
        timeout_seconds: int = 30,
        max_concurrent_requests: int = 10,
        thread_pool_size: int = 10,
    ):
        self._model_id = model_id or settings.EMBEDDING_MODEL_ID
        self._region = region or settings.AWS_REGION
        self._max_input_tokens = max_input_tokens
        self._timeout_seconds = timeout_seconds

        self._semaphore = asyncio.Semaphore(max_concurrent_requests)
        self._thread_pool = ThreadPoolExecutor(
            max_workers=thread_pool_size,
            thread_name_prefix="embedding_worker"
        )

        self._metrics = EmbeddingMetrics()

        self._client = boto3.client(
            "bedrock-runtime",
            region_name=self._region,
        )

        logger.info(
            f"Initialized Bedrock Embedding service: model={self._model_id}, "
            f"max_concurrent={max_concurrent_requests}"
        )

    def _truncate_text(self, text: str) -> str:
        """Truncate text to max input tokens (approximate by characters)"""
        if len(text) <= self._max_input_tokens:
            return text
        return text[:self._max_input_tokens]

    def _invoke_embedding(self, text: str) -> List[float]:
        """Synchronous embedding invocation (runs in thread pool)"""
        truncated_text = self._truncate_text(text)

        response = self._client.invoke_model(
            modelId=self._model_id,
            body=json.dumps({"inputText": truncated_text})
        )

        result = json.loads(response["body"].read())
        return result["embedding"]

    async def embed_text(self, text: str) -> List[float]:
        """
        Generate embedding vector for a single text.

        Args:
            text: Text to embed (truncated if > 8K chars)

        Returns:
            List of floats representing the embedding vector
        """
        start_time = time.time()

        async with self._semaphore:
            try:
                loop = asyncio.get_event_loop()
                embedding = await asyncio.wait_for(
                    loop.run_in_executor(
                        self._thread_pool,
                        self._invoke_embedding,
                        text
                    ),
                    timeout=self._timeout_seconds
                )

                latency_ms = int((time.time() - start_time) * 1000)
                self._metrics.record_success(latency_ms)

                logger.debug(f"Generated embedding: {len(embedding)} dims, {latency_ms}ms")
                return embedding

            except asyncio.TimeoutError:
                self._metrics.record_failure()
                raise EmbeddingTimeoutError(timeout_seconds=self._timeout_seconds)

            except EndpointConnectionError as e:
                self._metrics.record_failure()
                raise EmbeddingConnectionError(str(e))

            except ReadTimeoutError:
                self._metrics.record_failure()
                raise EmbeddingTimeoutError(timeout_seconds=self._timeout_seconds)

            except ClientError as e:
                self._metrics.record_failure()
                error_code = e.response.get("Error", {}).get("Code", "")
                error_msg = e.response.get("Error", {}).get("Message", str(e))
                raise EmbeddingError(
                    f"Bedrock error: {error_code} - {error_msg}",
                    details={"error_code": error_code}
                )

            except Exception as e:
                self._metrics.record_failure()
                logger.error(f"Unexpected embedding error: {e}", exc_info=True)
                raise EmbeddingError(f"Unexpected error: {str(e)}")

    async def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """
        Generate embeddings for multiple texts.

        Processes texts concurrently for efficiency.

        Args:
            texts: List of texts to embed

        Returns:
            List of embedding vectors in the same order as input texts
        """
        if not texts:
            return []

        start_time = time.time()

        tasks = [self.embed_text(text) for text in texts]
        embeddings = await asyncio.gather(*tasks, return_exceptions=True)

        for i, result in enumerate(embeddings):
            if isinstance(result, Exception):
                logger.error(f"Batch embedding failed for text {i}: {result}")
                raise result

        latency_ms = int((time.time() - start_time) * 1000)
        logger.info(f"Batch embedded {len(texts)} texts in {latency_ms}ms")

        return embeddings

    async def health_check(self) -> dict:
        """Check if embedding service is accessible"""
        start_time = time.time()

        try:
            await self.embed_text("health check")
            latency_ms = int((time.time() - start_time) * 1000)

            return {
                "status": "connected",
                "model": self._model_id,
                "latency_ms": latency_ms,
            }

        except EmbeddingConnectionError as e:
            return {
                "status": "connection_error",
                "model": self._model_id,
                "error": str(e),
            }

        except EmbeddingTimeoutError:
            return {
                "status": "timeout",
                "model": self._model_id,
                "error": "Health check timed out",
            }

        except EmbeddingError as e:
            return {
                "status": "error",
                "model": self._model_id,
                "error": e.message,
            }

    def get_metrics(self) -> dict:
        """Get service metrics for monitoring"""
        metrics = self._metrics.to_dict()
        metrics["model"] = self._model_id
        metrics["dimension"] = settings.EMBEDDING_DIMENSION
        return metrics

    async def close(self):
        """Cleanup resources"""
        self._thread_pool.shutdown(wait=False)
        logger.info("Embedding service shut down")


_embedding_service: Optional[IEmbeddingService] = None
_service_lock = threading.Lock()


def get_embedding_service() -> IEmbeddingService:
    """Get thread-safe singleton embedding service instance"""
    global _embedding_service

    if _embedding_service is None:
        with _service_lock:
            if _embedding_service is None:
                _embedding_service = BedrockEmbeddingService()

    return _embedding_service


def reset_embedding_service() -> None:
    """Reset singleton service (for testing)"""
    global _embedding_service
    with _service_lock:
        if _embedding_service is not None:
            if hasattr(_embedding_service, '_thread_pool'):
                try:
                    _embedding_service._thread_pool.shutdown(wait=False)
                except Exception:
                    pass
        _embedding_service = None
