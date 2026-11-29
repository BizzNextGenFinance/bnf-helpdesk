"""
AI Engine Custom Exceptions

Structured exception hierarchy for AI-related errors with error codes
that map to the system-wide error code scheme.
"""

from typing import Optional


class AIEngineError(Exception):
    """Base exception for all AI Engine errors"""

    def __init__(
        self,
        message: str,
        code: str = "AI_001",
        details: Optional[dict] = None
    ):
        self.message = message
        self.code = code
        self.details = details or {}
        super().__init__(self.message)

    def to_dict(self) -> dict:
        return {
            "code": self.code,
            "message": self.message,
            "details": self.details
        }


class LLMError(AIEngineError):
    """Base exception for LLM-related errors"""

    def __init__(
        self,
        message: str,
        code: str = "AI_100",
        details: Optional[dict] = None
    ):
        super().__init__(message, code, details)


class LLMConnectionError(LLMError):
    """Failed to connect to LLM service"""

    def __init__(
        self,
        message: str = "Failed to connect to LLM service",
        details: Optional[dict] = None
    ):
        super().__init__(message, "AI_101", details)


class LLMTimeoutError(LLMError):
    """LLM request timed out"""

    def __init__(
        self,
        message: str = "LLM request timed out",
        timeout_seconds: Optional[float] = None
    ):
        details = {"timeout_seconds": timeout_seconds} if timeout_seconds else {}
        super().__init__(message, "AI_102", details)


class LLMRateLimitError(LLMError):
    """Rate limit exceeded on LLM service"""

    def __init__(
        self,
        message: str = "LLM rate limit exceeded",
        retry_after: Optional[int] = None
    ):
        details = {"retry_after_seconds": retry_after} if retry_after else {}
        super().__init__(message, "AI_103", details)


class LLMAuthenticationError(LLMError):
    """Authentication failed with LLM service"""

    def __init__(
        self,
        message: str = "LLM authentication failed",
        details: Optional[dict] = None
    ):
        super().__init__(message, "AI_104", details)


class LLMModelNotFoundError(LLMError):
    """Requested model not found or not accessible"""

    def __init__(
        self,
        message: str = "LLM model not found",
        model_id: Optional[str] = None
    ):
        details = {"model_id": model_id} if model_id else {}
        super().__init__(message, "AI_105", details)


class LLMInvalidRequestError(LLMError):
    """Invalid request to LLM service"""

    def __init__(
        self,
        message: str = "Invalid LLM request",
        details: Optional[dict] = None
    ):
        super().__init__(message, "AI_106", details)


class LLMContentFilterError(LLMError):
    """Content was blocked by safety filters"""

    def __init__(
        self,
        message: str = "Content blocked by safety filters",
        details: Optional[dict] = None
    ):
        super().__init__(message, "AI_107", details)


class LLMContextLengthError(LLMError):
    """Input exceeds model's context length"""

    def __init__(
        self,
        message: str = "Input exceeds model context length",
        max_tokens: Optional[int] = None,
        actual_tokens: Optional[int] = None
    ):
        details = {}
        if max_tokens:
            details["max_tokens"] = max_tokens
        if actual_tokens:
            details["actual_tokens"] = actual_tokens
        super().__init__(message, "AI_108", details)


class TokenCountError(AIEngineError):
    """Error during token counting"""

    def __init__(
        self,
        message: str = "Token counting failed",
        details: Optional[dict] = None
    ):
        super().__init__(message, "AI_110", details)


class EmbeddingError(AIEngineError):
    """Base exception for embedding-related errors"""

    def __init__(
        self,
        message: str = "Embedding operation failed",
        code: str = "AI_200",
        details: Optional[dict] = None
    ):
        super().__init__(message, code, details)


class EmbeddingConnectionError(EmbeddingError):
    """Failed to connect to embedding service"""

    def __init__(
        self,
        message: str = "Failed to connect to embedding service",
        details: Optional[dict] = None
    ):
        super().__init__(message, "AI_201", details)


class EmbeddingTimeoutError(EmbeddingError):
    """Embedding request timed out"""

    def __init__(
        self,
        message: str = "Embedding request timed out",
        timeout_seconds: Optional[float] = None
    ):
        details = {"timeout_seconds": timeout_seconds} if timeout_seconds else {}
        super().__init__(message, "AI_202", details)


class RAGError(AIEngineError):
    """Base exception for RAG-related errors"""

    def __init__(
        self,
        message: str = "RAG operation failed",
        code: str = "AI_300",
        details: Optional[dict] = None
    ):
        super().__init__(message, code, details)


class RAGSearchError(RAGError):
    """Error during knowledge base search"""

    def __init__(
        self,
        message: str = "Knowledge base search failed",
        details: Optional[dict] = None
    ):
        super().__init__(message, "AI_301", details)


class RAGEmbeddingError(RAGError):
    """Error during article embedding"""

    def __init__(
        self,
        message: str = "Article embedding failed",
        article_id: Optional[str] = None
    ):
        details = {"article_id": article_id} if article_id else {}
        super().__init__(message, "AI_302", details)


class ArticleNotFoundError(RAGError):
    """Requested article not found"""

    def __init__(
        self,
        message: str = "Article not found",
        article_id: Optional[str] = None
    ):
        details = {"article_id": article_id} if article_id else {}
        super().__init__(message, "AI_303", details)


class WorkerError(AIEngineError):
    """Base exception for worker-related errors"""

    def __init__(
        self,
        message: str = "Worker operation failed",
        code: str = "AI_400",
        details: Optional[dict] = None
    ):
        super().__init__(message, code, details)


class S3DownloadError(WorkerError):
    """Failed to download from S3"""

    def __init__(
        self,
        message: str = "Failed to download from S3",
        url: Optional[str] = None
    ):
        details = {"url": url[:100] + "..." if url and len(url) > 100 else url}
        super().__init__(message, "AI_401", details)


class DocumentParseError(WorkerError):
    """Failed to parse document"""

    def __init__(
        self,
        message: str = "Failed to parse document",
        file_type: Optional[str] = None
    ):
        details = {"file_type": file_type} if file_type else {}
        super().__init__(message, "AI_402", details)


class UnsupportedFileTypeError(WorkerError):
    """Unsupported document type"""

    def __init__(
        self,
        file_type: str,
        message: Optional[str] = None
    ):
        msg = message or f"Unsupported file type: {file_type}"
        super().__init__(msg, "AI_403", {"file_type": file_type})


class JobProcessingError(WorkerError):
    """General job processing failure"""

    def __init__(
        self,
        message: str = "Job processing failed",
        job_id: Optional[str] = None,
        document_id: Optional[str] = None
    ):
        details = {}
        if job_id:
            details["job_id"] = job_id
        if document_id:
            details["document_id"] = document_id
        super().__init__(message, "AI_404", details)
