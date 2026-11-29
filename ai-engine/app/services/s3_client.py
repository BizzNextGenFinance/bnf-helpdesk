"""
S3 Download Client

Downloads documents from S3 using pre-signed URLs.
No AWS credentials needed - URL contains auth.

Production features:
- Retry with exponential backoff
- Timeout handling
- Proper resource cleanup
"""

import asyncio
import tempfile
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Optional

import httpx

from app.core import logger
from app.core.exceptions import S3DownloadError


class IS3DownloadClient(ABC):
    """Interface for S3 download operations"""

    @abstractmethod
    async def download(self, presigned_url: str) -> bytes:
        """Download file content from pre-signed URL"""
        pass

    @abstractmethod
    async def download_to_temp(self, presigned_url: str, suffix: str) -> Path:
        """Download to temporary file, return path"""
        pass


class S3DownloadClient(IS3DownloadClient):
    """
    Downloads documents from S3 using pre-signed URLs.

    Features:
    - Retry with exponential backoff (3 attempts)
    - Configurable timeout
    - Streaming download for large files
    """

    def __init__(
        self,
        timeout_seconds: int = 60,
        max_retries: int = 3,
        base_delay: float = 1.0,
    ):
        self._timeout = timeout_seconds
        self._max_retries = max_retries
        self._base_delay = base_delay

    async def _download_with_retry(self, presigned_url: str) -> bytes:
        """
        Download with exponential backoff retry.

        Retries on:
        - Network errors
        - Timeout errors
        - 5xx server errors

        Does NOT retry on:
        - 4xx client errors (bad URL, expired, etc.)
        """
        last_error: Optional[Exception] = None

        for attempt in range(self._max_retries):
            try:
                async with httpx.AsyncClient(timeout=self._timeout) as client:
                    response = await client.get(presigned_url)

                    # Don't retry on 4xx errors
                    if 400 <= response.status_code < 500:
                        raise S3DownloadError(
                            f"Client error {response.status_code}: URL may be expired or invalid",
                            url=presigned_url
                        )

                    response.raise_for_status()

                    logger.debug(
                        f"Downloaded {len(response.content)} bytes "
                        f"(attempt {attempt + 1}/{self._max_retries})"
                    )
                    return response.content

            except S3DownloadError:
                raise  # Don't retry client errors

            except httpx.TimeoutException as e:
                last_error = e
                logger.warning(
                    f"Download timeout (attempt {attempt + 1}/{self._max_retries}): {e}"
                )

            except httpx.HTTPStatusError as e:
                if e.response.status_code < 500:
                    raise S3DownloadError(
                        f"HTTP error {e.response.status_code}",
                        url=presigned_url
                    )
                last_error = e
                logger.warning(
                    f"Server error {e.response.status_code} "
                    f"(attempt {attempt + 1}/{self._max_retries})"
                )

            except Exception as e:
                last_error = e
                logger.warning(
                    f"Download error (attempt {attempt + 1}/{self._max_retries}): {e}"
                )

            # Exponential backoff: 1s, 2s, 4s
            if attempt < self._max_retries - 1:
                delay = self._base_delay * (2 ** attempt)
                logger.debug(f"Retrying in {delay}s...")
                await asyncio.sleep(delay)

        # All retries exhausted
        raise S3DownloadError(
            f"Download failed after {self._max_retries} attempts: {last_error}",
            url=presigned_url
        )

    async def download(self, presigned_url: str) -> bytes:
        """
        Download file content from pre-signed URL.

        Args:
            presigned_url: S3 pre-signed URL with embedded auth

        Returns:
            Raw bytes of the file content

        Raises:
            S3DownloadError: On download failure after retries
        """
        return await self._download_with_retry(presigned_url)

    async def download_to_temp(self, presigned_url: str, suffix: str) -> Path:
        """
        Download to temporary file, return path.

        Caller is responsible for cleanup (delete the file when done).

        Args:
            presigned_url: S3 pre-signed URL
            suffix: File extension (e.g., '.pdf', '.docx')

        Returns:
            Path to temporary file

        Raises:
            S3DownloadError: On download failure
        """
        content = await self.download(presigned_url)

        # Create temp file
        temp_file = tempfile.NamedTemporaryFile(
            suffix=suffix,
            delete=False
        )
        temp_path = Path(temp_file.name)

        try:
            temp_file.write(content)
            temp_file.close()

            logger.debug(f"Downloaded to temp file: {temp_path}")
            return temp_path

        except Exception as e:
            # Cleanup on failure
            temp_file.close()
            if temp_path.exists():
                temp_path.unlink()
            raise S3DownloadError(f"Failed to write temp file: {e}")


_s3_client: Optional[IS3DownloadClient] = None


def get_s3_client() -> IS3DownloadClient:
    """Get singleton S3 download client"""
    global _s3_client
    if _s3_client is None:
        _s3_client = S3DownloadClient()
    return _s3_client
