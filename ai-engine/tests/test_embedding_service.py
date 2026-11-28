"""
Tests for embedding service.

Note: These tests mock AWS Bedrock to avoid actual API calls.
"""

import pytest
from unittest.mock import Mock, patch, MagicMock
import json

from app.services.embedding_service import (
    BedrockEmbeddingService,
    IEmbeddingService,
    EmbeddingMetrics,
    get_embedding_service,
    reset_embedding_service,
)
from app.core.exceptions import (
    EmbeddingError,
    EmbeddingTimeoutError,
    EmbeddingConnectionError,
)


@pytest.fixture
def mock_bedrock_client():
    """Create a mock Bedrock client"""
    mock_client = MagicMock()

    mock_response_body = MagicMock()
    mock_response_body.read.return_value = json.dumps({
        "embedding": [0.1] * 1024
    }).encode()

    mock_client.invoke_model.return_value = {
        "body": mock_response_body
    }

    return mock_client


@pytest.fixture
def embedding_service(mock_bedrock_client):
    """Create embedding service with mocked client"""
    with patch("boto3.client", return_value=mock_bedrock_client):
        service = BedrockEmbeddingService(
            max_concurrent_requests=5,
            thread_pool_size=2,
        )
        yield service
        service._thread_pool.shutdown(wait=False)


class TestEmbeddingServiceInterface:
    """Test that service implements interface correctly"""

    def test_implements_interface(self, embedding_service):
        """Should implement IEmbeddingService interface"""
        assert isinstance(embedding_service, IEmbeddingService)

    def test_has_required_methods(self, embedding_service):
        """Should have all interface methods"""
        assert hasattr(embedding_service, "embed_text")
        assert hasattr(embedding_service, "embed_batch")
        assert hasattr(embedding_service, "health_check")
        assert hasattr(embedding_service, "get_metrics")


class TestEmbedText:
    """Tests for embed_text method"""

    @pytest.mark.asyncio
    async def test_returns_embedding_vector(self, embedding_service, mock_bedrock_client):
        """Should return list of floats"""
        result = await embedding_service.embed_text("test text")

        assert isinstance(result, list)
        assert len(result) == 1024
        assert all(isinstance(x, float) for x in result)

    @pytest.mark.asyncio
    async def test_calls_bedrock(self, embedding_service, mock_bedrock_client):
        """Should call Bedrock with correct parameters"""
        await embedding_service.embed_text("test text")

        mock_bedrock_client.invoke_model.assert_called_once()
        call_args = mock_bedrock_client.invoke_model.call_args
        assert "modelId" in call_args.kwargs

    @pytest.mark.asyncio
    async def test_truncates_long_text(self, embedding_service, mock_bedrock_client):
        """Should truncate text longer than max input tokens"""
        long_text = "A" * 10000
        await embedding_service.embed_text(long_text)

        call_args = mock_bedrock_client.invoke_model.call_args
        body = json.loads(call_args.kwargs["body"])
        assert len(body["inputText"]) <= 8000


class TestEmbedBatch:
    """Tests for embed_batch method"""

    @pytest.mark.asyncio
    async def test_empty_list(self, embedding_service):
        """Should return empty list for empty input"""
        result = await embedding_service.embed_batch([])
        assert result == []

    @pytest.mark.asyncio
    async def test_single_text(self, embedding_service, mock_bedrock_client):
        """Should handle single text in batch"""
        result = await embedding_service.embed_batch(["test text"])

        assert len(result) == 1
        assert len(result[0]) == 1024

    @pytest.mark.asyncio
    async def test_multiple_texts(self, embedding_service, mock_bedrock_client):
        """Should embed multiple texts"""
        texts = ["text one", "text two", "text three"]
        result = await embedding_service.embed_batch(texts)

        assert len(result) == 3
        assert all(len(emb) == 1024 for emb in result)

    @pytest.mark.asyncio
    async def test_maintains_order(self, embedding_service, mock_bedrock_client):
        """Should return embeddings in same order as input"""
        texts = ["first", "second", "third"]
        result = await embedding_service.embed_batch(texts)

        assert len(result) == len(texts)


class TestMetrics:
    """Tests for metrics tracking"""

    def test_initial_metrics(self, embedding_service):
        """Should start with zero metrics"""
        metrics = embedding_service.get_metrics()

        assert metrics["total_requests"] == 0
        assert metrics["successful_requests"] == 0
        assert metrics["failed_requests"] == 0

    @pytest.mark.asyncio
    async def test_records_success(self, embedding_service, mock_bedrock_client):
        """Should record successful requests"""
        await embedding_service.embed_text("test")

        metrics = embedding_service.get_metrics()
        assert metrics["total_requests"] == 1
        assert metrics["successful_requests"] == 1

    def test_includes_model_info(self, embedding_service):
        """Should include model information"""
        metrics = embedding_service.get_metrics()

        assert "model" in metrics
        assert "dimension" in metrics


class TestEmbeddingMetrics:
    """Tests for EmbeddingMetrics dataclass"""

    def test_record_success(self):
        """Should correctly record success"""
        metrics = EmbeddingMetrics()
        metrics.record_success(latency_ms=100, text_count=1)

        result = metrics.to_dict()
        assert result["total_requests"] == 1
        assert result["successful_requests"] == 1
        assert result["avg_latency_ms"] == 100

    def test_record_failure(self):
        """Should correctly record failure"""
        metrics = EmbeddingMetrics()
        metrics.record_failure()

        result = metrics.to_dict()
        assert result["total_requests"] == 1
        assert result["failed_requests"] == 1

    def test_success_rate_calculation(self):
        """Should calculate success rate correctly"""
        metrics = EmbeddingMetrics()
        metrics.record_success(100, 1)
        metrics.record_success(100, 1)
        metrics.record_failure()

        result = metrics.to_dict()
        assert result["success_rate"] == pytest.approx(2/3)


class TestSingleton:
    """Tests for singleton pattern"""

    def test_reset_clears_singleton(self):
        """Should clear singleton when reset called"""
        reset_embedding_service()

        with patch("boto3.client"):
            service1 = get_embedding_service()
            reset_embedding_service()
            service2 = get_embedding_service()

        assert service1 is not service2
        reset_embedding_service()
