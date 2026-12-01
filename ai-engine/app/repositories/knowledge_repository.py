"""
Knowledge Repository

Repository for knowledge base operations including vector similarity search.
Uses pgvector for efficient cosine similarity queries.
"""

import threading
from abc import ABC, abstractmethod
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import select, delete, text, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db_session
from app.core.config import settings
from app.core import logger
from app.models.knowledge import KnowledgeArticle, ArticleEmbedding
from app.repositories.base import BaseRepository


class SearchResult(BaseModel):
    """Result from a vector similarity search"""
    article_id: str
    title: str
    chunk_text: str
    chunk_index: int
    score: float
    category: Optional[str] = None

    class Config:
        from_attributes = True


class IKnowledgeRepository(ABC):
    """Interface for Knowledge Repository"""

    @abstractmethod
    async def search_similar(
        self,
        query_embedding: List[float],
        limit: int = 5,
        category: Optional[str] = None,
        min_score: float = 0.5
    ) -> List[SearchResult]:
        """Search for similar chunks using cosine similarity"""
        pass

    @abstractmethod
    async def add_article(self, article: KnowledgeArticle) -> str:
        """Add article to database, returns article ID"""
        pass

    @abstractmethod
    async def get_article_by_id(self, article_id: UUID) -> Optional[KnowledgeArticle]:
        """Get article by ID"""
        pass

    @abstractmethod
    async def get_active_articles(self) -> List[KnowledgeArticle]:
        """Get all active articles"""
        pass

    @abstractmethod
    async def add_embeddings(
        self,
        article_id: UUID,
        chunks: List[str],
        embeddings: List[List[float]]
    ) -> int:
        """Store chunk embeddings for an article, returns count"""
        pass

    @abstractmethod
    async def delete_embeddings(self, article_id: UUID) -> int:
        """Delete all embeddings for an article, returns count"""
        pass

    @abstractmethod
    async def get_embedding_count(self, article_id: Optional[UUID] = None) -> int:
        """Get count of embeddings (optionally for specific article)"""
        pass


class KnowledgeRepository(BaseRepository[KnowledgeArticle], IKnowledgeRepository):
    """
    PostgreSQL + pgvector implementation of Knowledge Repository.

    Provides vector similarity search using cosine distance.
    """

    def __init__(self, session: AsyncSession):
        super().__init__(session, KnowledgeArticle)

    async def search_similar(
        self,
        query_embedding: List[float],
        limit: int = 5,
        category: Optional[str] = None,
        min_score: float = 0.5
    ) -> List[SearchResult]:
        """
        Search for similar chunks using cosine similarity.

        Uses pgvector's <=> operator for cosine distance.
        Score = 1 - distance (so higher is more similar).
        """
        embedding_str = f"[{','.join(str(x) for x in query_embedding)}]"

        # Note: embedding_str is formatted directly into query because:
        # 1. It comes from our embedding service (not user input)
        # 2. asyncpg's parameter syntax conflicts with PostgreSQL's :: cast
        # Category filter handled in Python to avoid asyncpg type inference issues
        category_clause = "AND ka.category = :category" if category else ""

        query = text(f"""
            SELECT
                ae.article_id::text as article_id,
                ka.title,
                ae.chunk_text,
                ae.chunk_index,
                ka.category,
                1 - (ae.embedding <=> '{embedding_str}'::vector) as score
            FROM article_embeddings ae
            JOIN knowledge_articles ka ON ka.id = ae.article_id
            WHERE ka.is_active = true
              {category_clause}
              AND 1 - (ae.embedding <=> '{embedding_str}'::vector) >= :min_score
            ORDER BY ae.embedding <=> '{embedding_str}'::vector
            LIMIT :limit
        """)

        params = {"min_score": min_score, "limit": limit}
        if category:
            params["category"] = category

        result = await self._session.execute(query, params)

        rows = result.fetchall()

        return [
            SearchResult(
                article_id=row.article_id,
                title=row.title,
                chunk_text=row.chunk_text,
                chunk_index=row.chunk_index,
                score=float(row.score),
                category=row.category,
            )
            for row in rows
        ]

    async def add_article(self, article: KnowledgeArticle) -> str:
        """Add article to database"""
        self._session.add(article)
        await self._session.flush()
        await self._session.refresh(article)
        return str(article.id)

    async def get_article_by_id(self, article_id: UUID) -> Optional[KnowledgeArticle]:
        """Get article by ID"""
        result = await self._session.execute(
            select(KnowledgeArticle).where(KnowledgeArticle.id == article_id)
        )
        return result.scalar_one_or_none()

    async def get_active_articles(self) -> List[KnowledgeArticle]:
        """Get all active articles"""
        result = await self._session.execute(
            select(KnowledgeArticle).where(KnowledgeArticle.is_active == True)
        )
        return list(result.scalars().all())

    async def add_embeddings(
        self,
        article_id: UUID,
        chunks: List[str],
        embeddings: List[List[float]]
    ) -> int:
        """Store chunk embeddings for an article"""
        if len(chunks) != len(embeddings):
            raise ValueError("Number of chunks must match number of embeddings")

        for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            article_embedding = ArticleEmbedding(
                article_id=article_id,
                chunk_index=i,
                chunk_text=chunk,
                embedding=embedding,
            )
            self._session.add(article_embedding)

        await self._session.flush()
        return len(chunks)

    async def delete_embeddings(self, article_id: UUID) -> int:
        """Delete all embeddings for an article"""
        result = await self._session.execute(
            delete(ArticleEmbedding).where(ArticleEmbedding.article_id == article_id)
        )
        await self._session.flush()
        return result.rowcount

    async def get_embedding_count(self, article_id: Optional[UUID] = None) -> int:
        """Get count of embeddings"""
        query = select(func.count()).select_from(ArticleEmbedding)
        if article_id:
            query = query.where(ArticleEmbedding.article_id == article_id)
        result = await self._session.execute(query)
        return result.scalar() or 0

    async def update_article(self, article: KnowledgeArticle) -> KnowledgeArticle:
        """Update article"""
        await self._session.flush()
        await self._session.refresh(article)
        return article

    async def deactivate_article(self, article_id: UUID) -> bool:
        """Soft delete article by setting is_active=False"""
        article = await self.get_article_by_id(article_id)
        if article:
            article.is_active = False
            await self._session.flush()
            return True
        return False


_knowledge_repo: Optional[IKnowledgeRepository] = None
_repo_lock = threading.Lock()


async def get_knowledge_repository() -> IKnowledgeRepository:
    """
    Get knowledge repository instance.

    Creates a new repository with a fresh session for each call.
    Use within async context (request handlers, background tasks).
    """
    async with get_db_session() as session:
        return KnowledgeRepository(session)
