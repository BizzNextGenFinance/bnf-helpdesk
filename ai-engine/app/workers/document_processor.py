"""
Document Processor

Orchestrates the full document processing pipeline:
download -> parse -> chunk -> embed -> store
"""

import time
from pathlib import Path
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel

from app.core import logger
from app.core.database import get_db_session
from app.core.exceptions import DocumentParseError
from app.models.knowledge import KnowledgeArticle
from app.repositories.knowledge_repository import KnowledgeRepository
from app.services.embedding_service import IEmbeddingService, get_embedding_service
from app.services.s3_client import IS3DownloadClient, get_s3_client
from app.services.document_parser import DocumentParserFactory
from app.utils.chunker import chunk_text, ChunkingConfig

from .job_consumer import EmbeddingJob
from .status_publisher import StatusPublisher


class ProcessingResult(BaseModel):
    """Result of document processing"""
    document_id: str
    chunks_created: int
    processing_time_ms: int
    status: Literal["COMPLETED", "FAILED"]
    error_message: Optional[str] = None


class DocumentProcessor:
    """
    Orchestrates the full document processing pipeline.

    Pipeline steps:
    1. Publish status: PROCESSING
    2. Download document from S3
    3. Parse document (PDF/DOCX -> text)
    4. Chunk text
    5. Generate embeddings
    6. Store in pgvector
    7. Publish status: COMPLETED (or FAILED on error)
    """

    def __init__(
        self,
        s3_client: Optional[IS3DownloadClient] = None,
        embedding_service: Optional[IEmbeddingService] = None,
        status_publisher: Optional[StatusPublisher] = None,
    ):
        self._s3_client = s3_client or get_s3_client()
        self._embedding_service = embedding_service or get_embedding_service()
        self._status_publisher = status_publisher or StatusPublisher()
        self._chunking_config = ChunkingConfig()

    async def process(self, job: EmbeddingJob) -> ProcessingResult:
        """
        Process a document through the full embedding pipeline.

        Args:
            job: EmbeddingJob from Redis stream

        Returns:
            ProcessingResult with status and metrics
        """
        start_time = time.time()
        temp_file: Optional[Path] = None

        try:
            # 1. Publish PROCESSING status
            await self._status_publisher.publish_processing(job.document_id)

            logger.info(
                f"Processing document: id={job.document_id}, "
                f"type={job.file_type}, title={job.title[:50]}..."
            )

            # 2. Download from S3
            suffix = f".{job.file_type}"
            temp_file = await self._s3_client.download_to_temp(
                job.s3_presigned_url, suffix
            )

            logger.debug(f"Downloaded to temp file: {temp_file}")

            # 3. Parse document
            parser = DocumentParserFactory.get_parser(job.file_type)
            text_content = await parser.parse(temp_file)

            if not text_content.strip():
                raise DocumentParseError(
                    "No text content extracted from document",
                    file_type=job.file_type
                )

            logger.debug(f"Extracted {len(text_content)} chars from document")

            # 4. Chunk text
            chunks = chunk_text(
                text_content,
                title=job.title,
                config=self._chunking_config,
            )

            if not chunks:
                raise DocumentParseError(
                    "No chunks generated from document content",
                    file_type=job.file_type
                )

            logger.debug(f"Created {len(chunks)} chunks")

            # 5. Generate embeddings
            embeddings = await self._embedding_service.embed_batch(chunks)

            logger.debug(f"Generated {len(embeddings)} embeddings")

            # 6. Store in pgvector
            async with get_db_session() as session:
                repo = KnowledgeRepository(session)

                # Create article record for the document
                article = KnowledgeArticle(
                    title=job.title,
                    content=text_content[:5000],  # Store preview
                    category=job.category,
                    tags=job.tags or [],
                    is_active=True,
                    document_id=UUID(job.document_id),
                )
                article_id = await repo.add_article(article)

                # Add embeddings
                chunks_created = await repo.add_embeddings(
                    article_id=UUID(article_id),
                    chunks=chunks,
                    embeddings=embeddings,
                )

                await session.commit()

            processing_time_ms = int((time.time() - start_time) * 1000)

            # 7. Publish COMPLETED status
            await self._status_publisher.publish_completed(
                job.document_id,
                chunks_created
            )

            logger.info(
                f"Document processed: id={job.document_id}, "
                f"chunks={chunks_created}, time={processing_time_ms}ms"
            )

            return ProcessingResult(
                document_id=job.document_id,
                chunks_created=chunks_created,
                processing_time_ms=processing_time_ms,
                status="COMPLETED",
            )

        except Exception as e:
            processing_time_ms = int((time.time() - start_time) * 1000)
            error_msg = str(e)

            logger.error(
                f"Document processing failed: id={job.document_id}, "
                f"error={error_msg}",
                exc_info=True
            )

            # Publish FAILED status
            await self._status_publisher.publish_failed(
                job.document_id,
                error_msg
            )

            return ProcessingResult(
                document_id=job.document_id,
                chunks_created=0,
                processing_time_ms=processing_time_ms,
                status="FAILED",
                error_message=error_msg,
            )

        finally:
            # Cleanup temp file - always runs
            if temp_file and temp_file.exists():
                try:
                    temp_file.unlink()
                    logger.debug(f"Cleaned up temp file: {temp_file}")
                except Exception as e:
                    logger.warning(f"Failed to cleanup temp file: {e}")
