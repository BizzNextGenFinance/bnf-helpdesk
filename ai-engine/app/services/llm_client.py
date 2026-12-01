"""
LLM Client Service

Production-grade interface-based LLM client with AWS Bedrock implementation.
Features: connection pooling, concurrency control, circuit breaker, retry with jitter.
"""

import asyncio
import random
import time
import threading
from abc import ABC, abstractmethod
from typing import List, Optional, Dict, Any
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager

import boto3
from langchain_aws import ChatBedrockConverse
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage

from app.core import settings, logger
from app.core.exceptions import (
    LLMError,
    LLMConnectionError,
    LLMTimeoutError,
    LLMRateLimitError,
    LLMAuthenticationError,
    LLMModelNotFoundError,
    LLMInvalidRequestError,
    LLMContentFilterError,
)
from app.schemas.llm import Message, LLMResponse


class ILLMClient(ABC):
    """Interface for LLM Client implementations"""

    @abstractmethod
    async def chat(
        self,
        messages: List[Message],
        system_prompt: Optional[str] = None,
        max_tokens: int = 4096,
        temperature: float = 0.3,
        request_id: Optional[str] = None,
        tools: Optional[List[Dict[str, Any]]] = None
    ) -> LLMResponse:
        """Send messages to LLM and get response."""
        pass

    @abstractmethod
    async def health_check(self) -> dict:
        """Check if LLM service is accessible."""
        pass

    @abstractmethod
    def get_metrics(self) -> dict:
        """Get client metrics for monitoring."""
        pass


@dataclass
class CircuitBreakerState:
    """Circuit breaker state tracking"""
    failures: int = 0
    last_failure_time: Optional[datetime] = None
    state: str = "closed"  # closed, open, half-open
    success_count: int = 0

    # Configuration
    failure_threshold: int = 5
    recovery_timeout: int = 30  # seconds
    success_threshold: int = 2  # successes needed to close from half-open


@dataclass
class ClientMetrics:
    """Metrics for monitoring"""
    total_requests: int = 0
    successful_requests: int = 0
    failed_requests: int = 0
    total_tokens_used: int = 0
    total_latency_ms: int = 0
    circuit_breaker_trips: int = 0
    rate_limit_hits: int = 0
    _lock: threading.Lock = field(default_factory=threading.Lock)

    def record_success(self, latency_ms: int, tokens: int):
        with self._lock:
            self.total_requests += 1
            self.successful_requests += 1
            self.total_latency_ms += latency_ms
            self.total_tokens_used += tokens

    def record_failure(self, is_rate_limit: bool = False):
        with self._lock:
            self.total_requests += 1
            self.failed_requests += 1
            if is_rate_limit:
                self.rate_limit_hits += 1

    def record_circuit_trip(self):
        with self._lock:
            self.circuit_breaker_trips += 1

    def to_dict(self) -> dict:
        with self._lock:
            avg_latency = (
                self.total_latency_ms / self.successful_requests
                if self.successful_requests > 0 else 0
            )
            return {
                "total_requests": self.total_requests,
                "successful_requests": self.successful_requests,
                "failed_requests": self.failed_requests,
                "success_rate": (
                    self.successful_requests / self.total_requests
                    if self.total_requests > 0 else 1.0
                ),
                "avg_latency_ms": round(avg_latency, 2),
                "total_tokens_used": self.total_tokens_used,
                "circuit_breaker_trips": self.circuit_breaker_trips,
                "rate_limit_hits": self.rate_limit_hits,
            }


class BedrockLLMClient(ILLMClient):
    """
    Production-grade AWS Bedrock LLM Client.

    Features:
    - Connection pooling via reusable client
    - Concurrency control with semaphore
    - Circuit breaker for fault tolerance
    - Exponential backoff with jitter
    - Request tracing
    - Metrics collection
    """

    def __init__(
        self,
        model_id: Optional[str] = None,
        region: Optional[str] = None,
        max_retries: int = 3,
        timeout_seconds: int = 30,
        max_concurrent_requests: int = 50,
        thread_pool_size: int = 20
    ):
        self._model_id = model_id or settings.BEDROCK_MODEL_ID
        self._region = region or settings.AWS_REGION
        self._max_retries = max_retries
        self._timeout_seconds = timeout_seconds

        # Concurrency control
        self._semaphore = asyncio.Semaphore(max_concurrent_requests)
        self._thread_pool = ThreadPoolExecutor(
            max_workers=thread_pool_size,
            thread_name_prefix="llm_worker"
        )

        # Circuit breaker
        self._circuit_breaker = CircuitBreakerState()
        self._cb_lock = threading.Lock()

        # Metrics
        self._metrics = ClientMetrics()

        # Create boto3 client with explicit credentials
        self._boto3_client = self._create_boto3_client()

        # Reusable base client (connection pooling)
        self._base_client = self._create_base_client()

        logger.info(
            f"Initialized Bedrock LLM client: model={self._model_id}, "
            f"max_concurrent={max_concurrent_requests}, pool_size={thread_pool_size}"
        )

    def _create_boto3_client(self):
        """Create boto3 bedrock-runtime client with explicit credentials"""
        client_kwargs = {
            "region_name": self._region,
            "service_name": "bedrock-runtime",
        }
        if settings.AWS_ACCESS_KEY_ID and settings.AWS_SECRET_ACCESS_KEY:
            client_kwargs["aws_access_key_id"] = settings.AWS_ACCESS_KEY_ID
            client_kwargs["aws_secret_access_key"] = settings.AWS_SECRET_ACCESS_KEY
            if settings.AWS_SESSION_TOKEN:
                client_kwargs["aws_session_token"] = settings.AWS_SESSION_TOKEN

        return boto3.client(**client_kwargs)

    def _create_base_client(self) -> ChatBedrockConverse:
        """Create reusable base client with connection pooling"""
        return ChatBedrockConverse(
            model=self._model_id,
            region_name=self._region,
            client=self._boto3_client,
        )

    def _check_circuit_breaker(self) -> bool:
        """
        Check if circuit breaker allows request.
        Returns True if request should proceed.
        """
        with self._cb_lock:
            cb = self._circuit_breaker

            if cb.state == "closed":
                return True

            if cb.state == "open":
                if cb.last_failure_time:
                    elapsed = (datetime.now() - cb.last_failure_time).total_seconds()
                    if elapsed >= cb.recovery_timeout:
                        cb.state = "half-open"
                        cb.success_count = 0
                        logger.info("Circuit breaker entering half-open state")
                        return True
                return False

            # half-open: allow limited requests
            return True

    def _record_circuit_success(self):
        """Record successful request for circuit breaker"""
        with self._cb_lock:
            cb = self._circuit_breaker

            if cb.state == "half-open":
                cb.success_count += 1
                if cb.success_count >= cb.success_threshold:
                    cb.state = "closed"
                    cb.failures = 0
                    logger.info("Circuit breaker closed after recovery")

            elif cb.state == "closed":
                cb.failures = 0

    def _record_circuit_failure(self):
        """Record failed request for circuit breaker"""
        with self._cb_lock:
            cb = self._circuit_breaker
            cb.failures += 1
            cb.last_failure_time = datetime.now()

            if cb.state == "half-open":
                cb.state = "open"
                self._metrics.record_circuit_trip()
                logger.warning("Circuit breaker re-opened after half-open failure")

            elif cb.state == "closed" and cb.failures >= cb.failure_threshold:
                cb.state = "open"
                self._metrics.record_circuit_trip()
                logger.warning(
                    f"Circuit breaker opened after {cb.failures} failures"
                )

    def _convert_messages(
        self,
        messages: List[Message],
        system_prompt: Optional[str] = None
    ) -> tuple:
        """Convert Message schema to LangChain messages"""
        langchain_messages = []
        system = system_prompt

        for msg in messages:
            if msg.role == "user":
                langchain_messages.append(HumanMessage(content=msg.content))
            elif msg.role == "assistant":
                langchain_messages.append(AIMessage(content=msg.content))
            elif msg.role == "system":
                if not system:
                    system = msg.content

        return langchain_messages, system

    def _calculate_backoff(self, attempt: int) -> float:
        """Calculate backoff with full jitter"""
        base_delay = 2 ** attempt
        max_delay = min(base_delay, 30)  # Cap at 30 seconds
        return random.uniform(0, max_delay)

    async def _invoke_with_retry(
        self,
        messages: list,
        system: Optional[str],
        max_tokens: int,
        temperature: float,
        request_id: str,
        tools: Optional[List[Dict[str, Any]]] = None
    ) -> dict:
        """Invoke LLM with retry logic, circuit breaker, and concurrency control"""
        last_exception = None

        for attempt in range(self._max_retries):
            # Check circuit breaker
            if not self._check_circuit_breaker():
                raise LLMError(
                    "Circuit breaker is open - service temporarily unavailable",
                    code="AI_120"
                )

            try:
                # Bedrock Converse API requirement: messages must start with user message
                # after system messages are extracted. ChatBedrockConverse extracts SystemMessage
                # and passes it to Bedrock's system param, then remaining messages must start with user.
                invoke_messages = []

                # Add system prompt as SystemMessage (will be extracted by ChatBedrockConverse)
                if system:
                    invoke_messages.append(SystemMessage(content=system))

                # Filter out leading assistant messages from conversation history
                # Bedrock requires first non-system message to be from user
                filtered_messages = list(messages)
                while filtered_messages and isinstance(filtered_messages[0], AIMessage):
                    logger.debug(f"[{request_id}] Removing leading AIMessage from conversation")
                    filtered_messages.pop(0)

                if not filtered_messages:
                    raise LLMInvalidRequestError("No user messages in conversation")

                invoke_messages.extend(filtered_messages)

                # Create client with specific params
                client = ChatBedrockConverse(
                    model=self._model_id,
                    region_name=self._region,
                    client=self._boto3_client,
                    max_tokens=max_tokens,
                    temperature=temperature,
                )

                # Bind tools if provided
                if tools:
                    logger.info(f"[{request_id}] Binding {len(tools)} tools to LLM: {[t.get('name') for t in tools]}")
                    client = client.bind_tools(tools)

                # Execute in thread pool with timeout
                loop = asyncio.get_event_loop()
                response = await asyncio.wait_for(
                    loop.run_in_executor(
                        self._thread_pool,
                        client.invoke,
                        invoke_messages
                    ),
                    timeout=self._timeout_seconds
                )

                self._record_circuit_success()
                # Log response details for debugging
                logger.info(f"[{request_id}] LLM response type: {type(response)}")
                logger.info(f"[{request_id}] LLM response content type: {type(response.content)}")
                if hasattr(response, 'tool_calls') and response.tool_calls:
                    logger.info(f"[{request_id}] Tool calls found: {response.tool_calls}")
                return response

            except asyncio.TimeoutError:
                logger.warning(
                    f"[{request_id}] LLM timeout (attempt {attempt + 1}/{self._max_retries})"
                )
                self._record_circuit_failure()
                last_exception = LLMTimeoutError(timeout_seconds=self._timeout_seconds)

            except Exception as e:
                error_str = str(e).lower()
                logger.warning(
                    f"[{request_id}] LLM error (attempt {attempt + 1}/{self._max_retries}): {e}"
                )

                # Non-retryable errors - fail immediately
                if "credential" in error_str or "auth" in error_str or "access denied" in error_str:
                    raise LLMAuthenticationError(str(e))
                if "not found" in error_str or "does not exist" in error_str:
                    raise LLMModelNotFoundError(model_id=self._model_id)
                if "content filter" in error_str or "blocked" in error_str:
                    raise LLMContentFilterError(str(e))
                if "validation" in error_str or "invalid" in error_str:
                    raise LLMInvalidRequestError(str(e))

                # Retryable errors
                self._record_circuit_failure()

                if "throttl" in error_str or "rate" in error_str:
                    self._metrics.record_failure(is_rate_limit=True)
                    last_exception = LLMRateLimitError()
                else:
                    last_exception = LLMError(str(e))

            # Backoff before retry
            if attempt < self._max_retries - 1:
                backoff = self._calculate_backoff(attempt)
                logger.info(f"[{request_id}] Retrying in {backoff:.2f}s...")
                await asyncio.sleep(backoff)

        raise last_exception or LLMError("Max retries exceeded")

    async def chat(
        self,
        messages: List[Message],
        system_prompt: Optional[str] = None,
        max_tokens: int = 4096,
        temperature: float = 0.3,
        request_id: Optional[str] = None,
        tools: Optional[List[Dict[str, Any]]] = None
    ) -> LLMResponse:
        """
        Send messages to Bedrock Claude with production safeguards.

        Args:
            messages: List of conversation messages
            system_prompt: Optional system prompt for context
            max_tokens: Maximum tokens in response
            temperature: Sampling temperature (0-1)
            request_id: Optional request ID for tracing
            tools: Optional list of tool definitions for function calling

        Returns:
            LLMResponse with content and token usage
        """
        request_id = request_id or f"llm_{int(time.time() * 1000)}"
        start_time = time.time()

        langchain_messages, system = self._convert_messages(messages, system_prompt)

        logger.debug(
            f"[{request_id}] Chat request: {len(messages)} messages, "
            f"max_tokens={max_tokens}, temp={temperature}"
        )

        # Acquire semaphore for concurrency control
        async with self._semaphore:
            try:
                response = await self._invoke_with_retry(
                    langchain_messages,
                    system,
                    max_tokens,
                    temperature,
                    request_id,
                    tools
                )

                input_tokens = response.usage_metadata.get("input_tokens", 0)
                output_tokens = response.usage_metadata.get("output_tokens", 0)
                stop_reason = response.response_metadata.get("stopReason", "unknown")
                total_tokens = input_tokens + output_tokens

                elapsed_ms = int((time.time() - start_time) * 1000)

                # Record metrics
                self._metrics.record_success(elapsed_ms, total_tokens)

                # Extract tool calls if present (LangChain format)
                tool_calls = None
                if hasattr(response, 'tool_calls') and response.tool_calls:
                    tool_calls = response.tool_calls
                    logger.info(f"[{request_id}] Tool calls in response: {len(tool_calls)}")

                logger.info(
                    f"[{request_id}] Response: {output_tokens} tokens, "
                    f"{elapsed_ms}ms, total={total_tokens}, tool_calls={len(tool_calls) if tool_calls else 0}"
                )

                return LLMResponse(
                    content=response.content,
                    input_tokens=input_tokens,
                    output_tokens=output_tokens,
                    model=self._model_id,
                    stop_reason=stop_reason,
                    tool_calls=tool_calls
                )

            except (
                LLMTimeoutError,
                LLMRateLimitError,
                LLMAuthenticationError,
                LLMModelNotFoundError,
                LLMContentFilterError,
                LLMInvalidRequestError
            ):
                self._metrics.record_failure()
                raise
            except LLMError:
                self._metrics.record_failure()
                raise
            except Exception as e:
                self._metrics.record_failure()
                logger.error(f"[{request_id}] Unexpected error: {e}", exc_info=True)
                raise LLMError(f"Unexpected error: {str(e)}")

    async def health_check(self) -> dict:
        """
        Check LLM service health.
        Uses minimal tokens to reduce cost.
        """
        start_time = time.time()

        # Check circuit breaker state first
        cb_state = self._circuit_breaker.state

        if cb_state == "open":
            return {
                "status": "circuit_open",
                "model": self._model_id,
                "error": "Circuit breaker is open due to recent failures"
            }

        try:
            test_message = Message(role="user", content="Hi")
            response = await self.chat(
                messages=[test_message],
                max_tokens=5,
                temperature=0,
                request_id="health_check"
            )

            latency_ms = int((time.time() - start_time) * 1000)

            return {
                "status": "connected",
                "model": self._model_id,
                "latency_ms": latency_ms,
                "circuit_breaker": cb_state
            }

        except LLMAuthenticationError as e:
            return {
                "status": "auth_error",
                "model": self._model_id,
                "error": e.message
            }
        except LLMTimeoutError:
            return {
                "status": "timeout",
                "model": self._model_id,
                "error": "Health check timed out"
            }
        except LLMError as e:
            return {
                "status": "error",
                "model": self._model_id,
                "error": e.message
            }
        except Exception as e:
            return {
                "status": "error",
                "model": self._model_id,
                "error": str(e)
            }

    def get_metrics(self) -> dict:
        """Get client metrics for monitoring dashboards"""
        metrics = self._metrics.to_dict()
        metrics["circuit_breaker_state"] = self._circuit_breaker.state
        metrics["model"] = self._model_id
        return metrics

    async def close(self):
        """Cleanup resources"""
        self._thread_pool.shutdown(wait=False)
        logger.info("LLM client shut down")


# Thread-safe singleton
_llm_client: Optional[ILLMClient] = None
_client_lock = threading.Lock()


def get_llm_client() -> ILLMClient:
    """
    Get thread-safe singleton LLM client instance.
    """
    global _llm_client

    if _llm_client is None:
        with _client_lock:
            # Double-check locking pattern
            if _llm_client is None:
                _llm_client = BedrockLLMClient(
                    max_retries=settings.LLM_MAX_RETRIES,
                    timeout_seconds=settings.LLM_TIMEOUT_SECONDS,
                    max_concurrent_requests=settings.LLM_MAX_CONCURRENT,
                    thread_pool_size=settings.LLM_THREAD_POOL_SIZE
                )

    return _llm_client


def reset_llm_client() -> None:
    """Reset singleton client (for testing)"""
    global _llm_client
    with _client_lock:
        if _llm_client is not None:
            # Cleanup thread pool synchronously
            if hasattr(_llm_client, '_thread_pool'):
                try:
                    _llm_client._thread_pool.shutdown(wait=False)
                except Exception:
                    pass
        _llm_client = None
