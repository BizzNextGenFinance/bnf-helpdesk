"""
Redis Client Module

Async Redis client for stream consumption and pub/sub.
Singleton pattern with connection pooling.
"""

import threading
from typing import Optional

import redis.asyncio as redis
from redis.asyncio.connection import ConnectionPool

from app.core.config import settings
from app.core import logger


class RedisClient:
    """
    Async Redis client singleton with connection pooling.

    Features:
    - Connection pool for efficient connection reuse
    - Auto-reconnect on connection failures
    - Thread-safe singleton pattern
    """

    _instance: Optional["RedisClient"] = None
    _lock = threading.Lock()

    def __new__(cls) -> "RedisClient":
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return

        self._pool: Optional[ConnectionPool] = None
        self._client: Optional[redis.Redis] = None
        self._initialized = True

    async def get_connection(self) -> redis.Redis:
        """
        Get Redis connection from pool.

        Creates pool on first call. Connections are automatically
        returned to pool when not in use.
        """
        if self._pool is None:
            self._pool = ConnectionPool.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True,
                max_connections=10,
                retry_on_timeout=True,
            )
            logger.info(
                f"Redis connection pool created: url={settings.REDIS_URL}, "
                f"max_connections=10"
            )

        if self._client is None:
            self._client = redis.Redis(connection_pool=self._pool)

        return self._client

    async def close(self):
        """Close Redis connection pool"""
        if self._client is not None:
            await self._client.close()
            self._client = None

        if self._pool is not None:
            await self._pool.disconnect()
            self._pool = None

        logger.info("Redis connection pool closed")

    async def health_check(self) -> dict:
        """
        Check Redis connectivity.

        Returns dict with status for health endpoint.
        """
        try:
            client = await self.get_connection()
            latency_start = __import__("time").time()
            await client.ping()
            latency_ms = int((__import__("time").time() - latency_start) * 1000)

            return {
                "status": "healthy",
                "latency_ms": latency_ms,
            }
        except redis.ConnectionError as e:
            return {
                "status": "unhealthy",
                "error": f"Connection failed: {e}",
            }
        except Exception as e:
            return {
                "status": "unhealthy",
                "error": str(e),
            }


_redis_client: Optional[RedisClient] = None


def get_redis_client() -> RedisClient:
    """Get singleton Redis client instance"""
    global _redis_client
    if _redis_client is None:
        _redis_client = RedisClient()
    return _redis_client


async def close_redis():
    """Close Redis connection on shutdown"""
    global _redis_client
    if _redis_client is not None:
        await _redis_client.close()
        _redis_client = None
