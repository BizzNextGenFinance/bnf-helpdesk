"""
Run Embedding Worker

Usage:
    python run_worker.py

The worker will:
1. Connect to Redis
2. Create/join consumer group
3. Wait for embedding jobs
4. Process documents (parse → chunk → embed → store)
5. Publish status updates via Redis Pub/Sub
"""

import asyncio
import signal
import sys

# Add app to path
sys.path.insert(0, ".")

from app.workers import EmbeddingWorker
from app.core import logger


async def main():
    worker = EmbeddingWorker()

    # Setup graceful shutdown
    loop = asyncio.get_event_loop()

    def shutdown_handler(sig):
        logger.info(f"Received {sig.name}, initiating graceful shutdown...")
        asyncio.create_task(worker.stop())

    for sig in (signal.SIGTERM, signal.SIGINT):
        try:
            loop.add_signal_handler(sig, lambda s=sig: shutdown_handler(s))
        except NotImplementedError:
            # Windows doesn't support add_signal_handler
            signal.signal(sig, lambda s, f, sig=sig: shutdown_handler(sig))

    try:
        await worker.start()
    except KeyboardInterrupt:
        logger.info("Keyboard interrupt received")
        await worker.stop()
    except Exception as e:
        logger.error(f"Worker error: {e}")
        raise


if __name__ == "__main__":
    print("=" * 60)
    print("BNF Helpdesk - Embedding Worker")
    print("=" * 60)
    print()
    print("This worker processes knowledge base documents:")
    print("  1. Downloads PDF/DOCX from S3")
    print("  2. Extracts and chunks text")
    print("  3. Creates embeddings via AWS Bedrock")
    print("  4. Stores in PostgreSQL (pgvector)")
    print()
    print("Press Ctrl+C to stop")
    print("=" * 60)
    print()

    asyncio.run(main())
