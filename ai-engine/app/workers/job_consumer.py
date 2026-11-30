"""
Job Consumer

Consumes embedding jobs from Redis Stream using consumer groups.
"""

import json
import uuid
from datetime import datetime
from typing import List, Optional, Tuple

from pydantic import BaseModel, Field

from app.core import logger
from app.core.config import settings
from app.core.redis_client import get_redis_client


class EmbeddingJob(BaseModel):
    """Job payload from Redis Stream (camelCase from backend)"""
    job_id: str = Field(alias="jobId")
    job_type: str = Field(alias="jobType")  # 'PROCESS_DOCUMENT'
    document_id: str = Field(alias="documentId")
    s3_presigned_url: str = Field(alias="s3PresignedUrl")
    file_type: str = Field(alias="fileType")  # 'pdf' | 'docx'
    title: str
    category: Optional[str] = None
    tags: List[str] = []
    created_at: datetime = Field(alias="createdAt")

    class Config:
        populate_by_name = True


class JobConsumer:
    """
    Consumes jobs from Redis Stream using consumer groups.

    Stream: knowledge:embedding:jobs
    Consumer Group: ai-engine-workers
    Consumer Name: worker-{uuid} (unique per worker instance)
    """

    def __init__(self):
        self._stream_name = settings.WORKER_STREAM_NAME
        self._group_name = settings.WORKER_CONSUMER_GROUP
        self._consumer_name = f"worker-{uuid.uuid4().hex[:8]}"
        self._block_timeout = settings.WORKER_BLOCK_TIMEOUT

    async def initialize(self):
        """
        Create consumer group if not exists.

        Called once at worker startup.
        """
        try:
            redis = await get_redis_client().get_connection()

            # Try to create consumer group
            # MKSTREAM creates the stream if it doesn't exist
            try:
                await redis.xgroup_create(
                    self._stream_name,
                    self._group_name,
                    id="0",
                    mkstream=True
                )
                logger.info(
                    f"Created consumer group: {self._group_name} "
                    f"on stream: {self._stream_name}"
                )
            except Exception as e:
                # Group already exists - that's fine
                if "BUSYGROUP" in str(e):
                    logger.debug(f"Consumer group already exists: {self._group_name}")
                else:
                    raise

            logger.info(
                f"Job consumer initialized: consumer={self._consumer_name}, "
                f"group={self._group_name}, stream={self._stream_name}"
            )

        except Exception as e:
            logger.error(f"Failed to initialize job consumer: {e}", exc_info=True)
            raise

    async def consume(self) -> Optional[Tuple[EmbeddingJob, str]]:
        """
        Block and wait for next job.

        Uses XREADGROUP to consume from stream with consumer group.
        Returns None if no job available after timeout.

        Returns:
            Tuple of (job, message_id) or None if timeout
        """
        try:
            redis = await get_redis_client().get_connection()

            # Read from stream with consumer group
            # > means only new messages not yet delivered to any consumer
            result = await redis.xreadgroup(
                groupname=self._group_name,
                consumername=self._consumer_name,
                streams={self._stream_name: ">"},
                count=1,
                block=self._block_timeout,
            )

            if not result:
                return None

            # Result format: [[stream_name, [(message_id, {fields})]]]
            stream_data = result[0]
            messages = stream_data[1]

            if not messages:
                return None

            message_id, fields = messages[0]

            # Parse job payload
            payload_str = fields.get("payload")
            if not payload_str:
                logger.warning(f"Message {message_id} has no payload, skipping")
                await self.acknowledge(message_id)
                return None

            payload = json.loads(payload_str)
            job = EmbeddingJob(**payload)

            logger.info(
                f"Consumed job: job_id={job.job_id}, "
                f"document_id={job.document_id}, "
                f"message_id={message_id}"
            )

            return job, message_id

        except Exception as e:
            # Redis timeout while blocking is expected - re-raise without logging
            if "Timeout reading from" in str(e):
                raise
            logger.error(f"Error consuming job: {e}", exc_info=True)
            raise

    async def acknowledge(self, message_id: str):
        """
        ACK the job after successful processing.

        Removes the message from the pending entries list.
        """
        try:
            redis = await get_redis_client().get_connection()
            await redis.xack(self._stream_name, self._group_name, message_id)

            logger.debug(f"Acknowledged message: {message_id}")

        except Exception as e:
            logger.error(f"Failed to acknowledge message {message_id}: {e}")
            raise

    async def reject(self, message_id: str):
        """
        Job failed - don't ACK so it can be reclaimed.

        The message stays in pending list and can be claimed by another
        consumer using XCLAIM after a timeout.
        """
        logger.warning(
            f"Rejected message {message_id} - will remain in pending list"
        )

    async def get_pending_count(self) -> int:
        """Get count of pending messages for this consumer group"""
        try:
            redis = await get_redis_client().get_connection()
            info = await redis.xpending(self._stream_name, self._group_name)

            if info and len(info) > 0:
                return info[0]  # First element is pending count
            return 0

        except Exception as e:
            logger.error(f"Failed to get pending count: {e}")
            return 0
