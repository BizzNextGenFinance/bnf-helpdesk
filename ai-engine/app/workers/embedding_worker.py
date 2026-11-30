"""
Embedding Worker

Main worker loop that runs continuously, consuming jobs from
Redis Stream and processing documents.

Production features:
- Graceful shutdown (finish current job)
- Health check for monitoring
- Metrics exposure
- Proper signal handling
"""

import asyncio
import signal
import sys
from datetime import datetime
from typing import Optional

from app.core import logger
from app.core.config import settings
from app.core.database import init_db, close_db
from app.core.redis_client import get_redis_client, close_redis

from .job_consumer import JobConsumer, EmbeddingJob
from .document_processor import DocumentProcessor


class EmbeddingWorker:
    """
    Main worker that runs continuously.

    Consumes jobs from Redis Stream, processes documents,
    and handles graceful shutdown.

    Health check includes:
    - Worker running status
    - Redis connectivity
    - Current job info
    - Processing metrics
    """

    def __init__(self):
        self._consumer = JobConsumer()
        self._processor = DocumentProcessor()
        self._running = False
        self._current_job: Optional[EmbeddingJob] = None
        self._started_at: Optional[datetime] = None
        self._jobs_processed = 0

    async def start(self):
        """
        Start the worker loop.

        Main loop:
        1. Initialize consumer group
        2. Loop forever:
           a. Consume job (blocking with timeout)
           b. Process document
           c. ACK on success/failure
        """
        logger.info("=" * 60)
        logger.info("EMBEDDING WORKER STARTING")
        logger.info("=" * 60)

        # Initialize database
        await init_db()
        logger.info("Database initialized")

        # Verify Redis connection
        redis_health = await get_redis_client().health_check()
        if redis_health["status"] != "healthy":
            logger.error(f"Redis unhealthy: {redis_health}")
            raise RuntimeError("Cannot start worker: Redis unhealthy")
        logger.info(f"Redis connected: latency={redis_health.get('latency_ms')}ms")

        # Initialize consumer group
        await self._consumer.initialize()

        self._running = True
        self._started_at = datetime.utcnow()

        logger.info("Worker ready - waiting for jobs...")
        logger.info(f"Stream: {settings.WORKER_STREAM_NAME}")
        logger.info(f"Consumer Group: {settings.WORKER_CONSUMER_GROUP}")
        logger.info("=" * 60)

        while self._running:
            try:
                # Block waiting for job (with timeout)
                result = await self._consumer.consume()

                if result is None:
                    # Timeout - no job available, loop again
                    continue

                job, message_id = result
                self._current_job = job

                await self._handle_job(job, message_id)

                self._jobs_processed += 1
                self._current_job = None

            except asyncio.CancelledError:
                logger.info("Worker received cancel signal")
                break

            except Exception as e:
                # Redis timeout while waiting for jobs is expected - don't log as error
                if "Timeout reading from" in str(e):
                    logger.debug("No jobs in queue, continuing to wait...")
                    continue
                logger.error(f"Worker loop error: {e}", exc_info=True)
                await asyncio.sleep(1)  # Brief pause before retry

        logger.info("Worker loop ended")

    async def stop(self):
        """
        Graceful shutdown.

        Sets running flag to False. Current job will finish.
        """
        logger.info("Initiating graceful shutdown...")

        self._running = False

        if self._current_job:
            logger.info(
                f"Waiting for current job to complete: "
                f"document_id={self._current_job.document_id}"
            )

    async def health_check(self) -> dict:
        """
        Get worker health status.

        Returns dict suitable for health endpoint or monitoring.
        """
        redis_health = await get_redis_client().health_check()
        pending_count = await self._consumer.get_pending_count()

        uptime_seconds = None
        if self._started_at:
            uptime_seconds = int((datetime.utcnow() - self._started_at).total_seconds())

        return {
            "status": "healthy" if self._running else "stopped",
            "running": self._running,
            "uptime_seconds": uptime_seconds,
            "jobs_processed": self._jobs_processed,
            "current_job": self._current_job.document_id if self._current_job else None,
            "pending_jobs": pending_count,
            "redis": redis_health,
        }

    async def _handle_job(self, job: EmbeddingJob, message_id: str):
        """
        Process a single job with error handling.

        On success: ACK the message
        On failure: ACK anyway (we published FAILED status)
        """
        try:
            logger.info(f"Processing job: {job.job_id}")

            result = await self._processor.process(job)

            # Always ACK - we either succeeded or recorded failure
            await self._consumer.acknowledge(message_id)

            if result.status == "COMPLETED":
                logger.info(
                    f"Job completed: job_id={job.job_id}, "
                    f"chunks={result.chunks_created}, "
                    f"time={result.processing_time_ms}ms"
                )
            else:
                logger.warning(
                    f"Job failed: job_id={job.job_id}, "
                    f"error={result.error_message}"
                )

        except Exception as e:
            # Unexpected error - still ACK to prevent infinite retry
            # The error is logged and we move on
            logger.error(
                f"Unexpected error processing job {job.job_id}: {e}",
                exc_info=True
            )
            try:
                await self._consumer.acknowledge(message_id)
            except Exception:
                pass


async def shutdown(worker: EmbeddingWorker):
    """Handle shutdown signal"""
    await worker.stop()

    # Give current job time to finish
    await asyncio.sleep(0.5)

    logger.info("Closing connections...")
    await close_db()
    await close_redis()
    logger.info("Shutdown complete")


async def main():
    """Entry point for worker"""
    worker = EmbeddingWorker()

    # Setup signal handlers for graceful shutdown
    loop = asyncio.get_event_loop()
    shutdown_event = asyncio.Event()

    def signal_handler(sig):
        logger.info(f"Received signal {sig}")
        shutdown_event.set()
        asyncio.create_task(worker.stop())

    # Register signal handlers
    if sys.platform != "win32":
        for sig in (signal.SIGTERM, signal.SIGINT):
            loop.add_signal_handler(sig, lambda s=sig: signal_handler(s))
    else:
        # Windows - use different approach
        signal.signal(signal.SIGINT, lambda s, f: signal_handler(s))
        signal.signal(signal.SIGTERM, lambda s, f: signal_handler(s))

    try:
        await worker.start()
    except KeyboardInterrupt:
        logger.info("Keyboard interrupt")
    except Exception as e:
        logger.error(f"Worker crashed: {e}", exc_info=True)
    finally:
        await shutdown(worker)


if __name__ == "__main__":
    asyncio.run(main())
