"""
Tests for RAG service.

Note: These tests use mocks to avoid database and API dependencies.
Embedding operations are handled by background workers, so only search is tested here.
"""

import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from uuid import uuid4

from app.services.rag_service import (
    RAGService,
    IRAGService,
    RAGResult,
    RAGMetrics,
    get_rag_service,
    reset_rag_service,
)
from app.repositories.knowledge_repository import SearchResult


@pytest.fixture
def mock_embedding_service():
    """Create mock embedding service"""
    mock = AsyncMock()
    mock.embed_text.return_value = [0.1] * 1024
    mock.get_metrics.return_value = {"total_requests": 0}
    return mock


@pytest.fixture
def mock_repository():
    """Create mock knowledge repository"""
    mock = AsyncMock()
    mock.search_similar.return_value = [
        SearchResult(
            article_id=str(uuid4()),
            title="Test Article",
            chunk_text="This is test content",
            chunk_index=0,
            score=0.85,
            category="FAQ",
        )
    ]
    return mock


@pytest.fixture
def rag_service(mock_embedding_service):
    """Create RAG service with mocked embedding service"""
    return RAGService(embedding_service=mock_embedding_service)


class TestRAGServiceInterface:
    """Test that service implements interface correctly"""

    def test_implements_interface(self, rag_service):
        """Should implement IRAGService interface"""
        assert isinstance(rag_service, IRAGService)

    def test_has_required_methods(self, rag_service):
        """Should have all interface methods"""
        assert hasattr(rag_service, "search")
        assert hasattr(rag_service, "get_metrics")


class TestSearch:
    """Tests for search method"""

    @pytest.mark.asyncio
    async def test_returns_rag_result(self, rag_service, mock_embedding_service, mock_repository):
        """Should return RAGResult"""
        with patch("app.services.rag_service.get_db_session") as mock_session:
            mock_cm = AsyncMock()
            mock_cm.__aenter__.return_value = MagicMock()
            mock_session.return_value = mock_cm

            with patch("app.services.rag_service.KnowledgeRepository", return_value=mock_repository):
                result = await rag_service.search("test query")

        assert isinstance(result, RAGResult)
        assert result.query == "test query"
        assert isinstance(result.results, list)
        assert isinstance(result.context_text, str)
        assert result.search_time_ms > 0

    @pytest.mark.asyncio
    async def test_calls_embedding_service(self, rag_service, mock_embedding_service, mock_repository):
        """Should call embedding service with query"""
        with patch("app.services.rag_service.get_db_session") as mock_session:
            mock_cm = AsyncMock()
            mock_cm.__aenter__.return_value = MagicMock()
            mock_session.return_value = mock_cm

            with patch("app.services.rag_service.KnowledgeRepository", return_value=mock_repository):
                await rag_service.search("test query")

        mock_embedding_service.embed_text.assert_called_once_with("test query")

    @pytest.mark.asyncio
    async def test_respects_limit(self, rag_service, mock_embedding_service, mock_repository):
        """Should pass limit to repository"""
        with patch("app.services.rag_service.get_db_session") as mock_session:
            mock_cm = AsyncMock()
            mock_cm.__aenter__.return_value = MagicMock()
            mock_session.return_value = mock_cm

            with patch("app.services.rag_service.KnowledgeRepository", return_value=mock_repository):
                await rag_service.search("test", limit=10)

        mock_repository.search_similar.assert_called_once()
        call_kwargs = mock_repository.search_similar.call_args.kwargs
        assert call_kwargs["limit"] == 10

    @pytest.mark.asyncio
    async def test_respects_category_filter(self, rag_service, mock_embedding_service, mock_repository):
        """Should pass category to repository"""
        with patch("app.services.rag_service.get_db_session") as mock_session:
            mock_cm = AsyncMock()
            mock_cm.__aenter__.return_value = MagicMock()
            mock_session.return_value = mock_cm

            with patch("app.services.rag_service.KnowledgeRepository", return_value=mock_repository):
                await rag_service.search("test", category="Policy")

        call_kwargs = mock_repository.search_similar.call_args.kwargs
        assert call_kwargs["category"] == "Policy"


class TestBuildContext:
    """Tests for context building"""

    def test_empty_results(self, rag_service):
        """Should return empty string for no results"""
        result = rag_service._build_context([])
        assert result == ""

    def test_single_result(self, rag_service):
        """Should format single result correctly"""
        results = [
            SearchResult(
                article_id=str(uuid4()),
                title="Test Article",
                chunk_text="Test content here",
                chunk_index=0,
                score=0.9,
                category="FAQ",
            )
        ]
        result = rag_service._build_context(results)

        assert "[Test Article]" in result
        assert "Test content here" in result

    def test_multiple_results_same_article(self, rag_service):
        """Should only show article title once per article"""
        article_id = str(uuid4())
        results = [
            SearchResult(
                article_id=article_id,
                title="Same Article",
                chunk_text="Chunk 1",
                chunk_index=0,
                score=0.9,
                category="FAQ",
            ),
            SearchResult(
                article_id=article_id,
                title="Same Article",
                chunk_text="Chunk 2",
                chunk_index=1,
                score=0.8,
                category="FAQ",
            ),
        ]
        result = rag_service._build_context(results)

        assert result.count("[Same Article]") == 1

    def test_multiple_different_articles(self, rag_service):
        """Should show each article title"""
        results = [
            SearchResult(
                article_id=str(uuid4()),
                title="Article One",
                chunk_text="Content 1",
                chunk_index=0,
                score=0.9,
                category="FAQ",
            ),
            SearchResult(
                article_id=str(uuid4()),
                title="Article Two",
                chunk_text="Content 2",
                chunk_index=0,
                score=0.8,
                category="Policy",
            ),
        ]
        result = rag_service._build_context(results)

        assert "[Article One]" in result
        assert "[Article Two]" in result


class TestMetrics:
    """Tests for metrics tracking"""

    def test_initial_metrics(self, rag_service):
        """Should start with zero metrics"""
        metrics = rag_service.get_metrics()

        assert metrics["total_searches"] == 0

    def test_includes_embedding_metrics(self, rag_service, mock_embedding_service):
        """Should include embedding service metrics"""
        metrics = rag_service.get_metrics()

        assert "embedding_metrics" in metrics


class TestRAGMetrics:
    """Tests for RAGMetrics dataclass"""

    def test_record_search(self):
        """Should correctly record search"""
        metrics = RAGMetrics()
        metrics.record_search(latency_ms=50)

        result = metrics.to_dict()
        assert result["total_searches"] == 1
        assert result["avg_search_time_ms"] == 50

    def test_average_calculation(self):
        """Should correctly calculate average"""
        metrics = RAGMetrics()
        metrics.record_search(latency_ms=50)
        metrics.record_search(latency_ms=100)

        result = metrics.to_dict()
        assert result["total_searches"] == 2
        assert result["avg_search_time_ms"] == 75


class TestSingleton:
    """Tests for singleton pattern"""

    def test_reset_clears_singleton(self):
        """Should clear singleton when reset called"""
        reset_rag_service()

        with patch("app.services.rag_service.get_embedding_service"):
            service1 = get_rag_service()
            reset_rag_service()
            service2 = get_rag_service()

        assert service1 is not service2
        reset_rag_service()
