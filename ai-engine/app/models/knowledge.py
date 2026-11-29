"""
Knowledge Base Models

SQLAlchemy models for knowledge articles and their vector embeddings.
Uses pgvector for similarity search.
"""

import uuid
from datetime import datetime
from sqlalchemy import (
    Column,
    String,
    Text,
    Boolean,
    DateTime,
    Integer,
    ForeignKey,
    Index,
    func,
)
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector

from app.core.database import Base
from app.core.config import settings


class KnowledgeArticle(Base):
    """
    Knowledge base article for RAG retrieval.

    Stores FAQs, policies, product info, and process documentation
    that the AI uses to answer customer queries.
    """
    __tablename__ = "knowledge_articles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False, index=True)
    content = Column(Text, nullable=False)
    category = Column(String(100), index=True)  # FAQ, Policy, Product, Process
    tags = Column(ARRAY(String), default=[])
    is_active = Column(Boolean, default=True, index=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Link to Backend's documents table (for uploaded documents)
    document_id = Column(UUID(as_uuid=True), nullable=True, index=True)

    embeddings = relationship(
        "ArticleEmbedding",
        back_populates="article",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    def __repr__(self) -> str:
        return f"<KnowledgeArticle(id={self.id}, title='{self.title[:30]}...')>"


class ArticleEmbedding(Base):
    """
    Vector embedding for a chunk of a knowledge article.

    Large articles are split into smaller chunks, each with its own
    embedding for more precise similarity search.
    """
    __tablename__ = "article_embeddings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    article_id = Column(
        UUID(as_uuid=True),
        ForeignKey("knowledge_articles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    chunk_index = Column(Integer, nullable=False)
    chunk_text = Column(Text, nullable=False)
    embedding = Column(Vector(settings.EMBEDDING_DIMENSION))
    created_at = Column(DateTime, server_default=func.now())

    article = relationship("KnowledgeArticle", back_populates="embeddings")

    __table_args__ = (
        Index(
            "ix_article_embeddings_vector",
            embedding,
            postgresql_using="ivfflat",
            postgresql_with={"lists": 100},
            postgresql_ops={"embedding": "vector_cosine_ops"},
        ),
    )

    def __repr__(self) -> str:
        return f"<ArticleEmbedding(article_id={self.article_id}, chunk={self.chunk_index})>"
