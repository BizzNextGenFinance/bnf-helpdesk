"""
Status Publisher

Publishes document processing status to Redis Pub/Sub.
Backend subscribes and forwards to Socket.io for real-time updates.
"""

import json
from datetime import datetime
from typing import Optional

from app.core import logger
from app.core.config import settings
from app.core.redis_client import get_redis_client


class StatusPublisher:
    """
    Publishes document processing status to Redis Pub/Sub.

    Channel pattern: knowledge:document:status:{document_id}

    Payload:
    {
        "document_id": "uuid",
        "status": "PROCESSING" | "COMPLETED" | "FAILED",
        "chunk_count": int | null,
        "error_message": str | null,
        "processed_at": "ISO timestamp"
    }
    """

    def __init__(self):
        self._channel_prefix = settings.STATUS_CHANNEL_PREFIX

    def _get_channel(self, document_id: str) -> str:
        """Get channel name for document"""
        return f"{self._channel_prefix}:{document_id}"

    async def _publish(
        self,
        document_id: str,
        status: str,
        chunk_count: Optional[int] = None,
        error_message: Optional[str] = None,
    ):
        """Publish status update to Redis"""
        payload = {
            "document_id": document_id,
            "status": status,
            "chunk_count": chunk_count,
            "error_message": error_message,
            "processed_at": datetime.utcnow().isoformat() + "Z",
        }

        channel = self._get_channel(document_id)

        try:
            redis = await get_redis_client().get_connection()
            await redis.publish(channel, json.dumps(payload))

            logger.debug(
                f"Published status: document={document_id}, status={status}"
            )

        except Exception as e:
            logger.error(
                f"Failed to publish status: document={document_id}, error={e}"
            )

    async def publish_processing(self, document_id: str):
        """Document processing started"""
        await self._publish(document_id, "PROCESSING")

    async def publish_completed(self, document_id: str, chunk_count: int):
        """Document processed successfully"""
        await self._publish(
            document_id,
            "COMPLETED",
            chunk_count=chunk_count
        )

    async def publish_failed(self, document_id: str, error_message: str):
        """Document processing failed"""
        await self._publish(
            document_id,
            "FAILED",
            error_message=error_message
        )
