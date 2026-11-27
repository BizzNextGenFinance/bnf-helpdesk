"""
Token Counter Service

Utilities for counting and tracking token usage for LLM requests.
Uses tiktoken for Claude-compatible token estimation.
"""

from typing import List, Optional
import tiktoken

from app.core import logger
from app.core.exceptions import TokenCountError
from app.schemas.llm import Message


class TokenCounter:
    """
    Token counting utility for Claude/Nova models.

    Uses tiktoken with cl100k_base encoding (OpenAI's tokenizer) which provides
    an approximation for Claude/Nova tokenization. Estimates may be off by 10-20%
    compared to actual token usage reported by Bedrock.

    Note: This is intentional - Anthropic doesn't provide a public tokenizer,
    and cl100k_base gives reasonable estimates for cost/context planning.
    For exact counts, use the token usage returned in LLMResponse.
    """

    def __init__(self, encoding_name: str = "cl100k_base"):
        """
        Initialize token counter.

        Args:
            encoding_name: tiktoken encoding to use (default: cl100k_base for approximation)
        """
        try:
            self._encoding = tiktoken.get_encoding(encoding_name)
        except Exception as e:
            logger.error(f"Failed to load tiktoken encoding: {e}")
            raise TokenCountError(f"Failed to initialize tokenizer: {e}")

    def count_tokens(self, text: str) -> int:
        """
        Count tokens in a text string.

        Args:
            text: Text to count tokens for

        Returns:
            Number of tokens
        """
        if not text:
            return 0

        try:
            return len(self._encoding.encode(text))
        except Exception as e:
            logger.warning(f"Token counting failed, using estimate: {e}")
            return self._estimate_tokens(text)

    def count_messages(
        self,
        messages: List[Message],
        system_prompt: Optional[str] = None
    ) -> int:
        """
        Count total tokens in a list of messages.

        Accounts for message formatting overhead (role, separators).

        Args:
            messages: List of messages
            system_prompt: Optional system prompt

        Returns:
            Estimated total tokens
        """
        total = 0

        if system_prompt:
            total += self.count_tokens(system_prompt)
            total += 4  # System message overhead

        for msg in messages:
            total += self.count_tokens(msg.content)
            total += 4  # Per-message overhead (role + formatting)

        total += 2  # Conversation wrapper overhead

        return total

    def _estimate_tokens(self, text: str) -> int:
        """
        Fallback token estimation using character count.

        Roughly 4 characters per token for English text.

        Args:
            text: Text to estimate

        Returns:
            Estimated token count
        """
        return max(1, len(text) // 4)

    def fits_context(
        self,
        messages: List[Message],
        system_prompt: Optional[str] = None,
        max_context: int = 200000,
        reserve_output: int = 4096
    ) -> bool:
        """
        Check if messages fit within context window.

        Args:
            messages: List of messages
            system_prompt: Optional system prompt
            max_context: Model's max context window
            reserve_output: Tokens to reserve for output

        Returns:
            True if messages fit, False otherwise
        """
        input_tokens = self.count_messages(messages, system_prompt)
        available = max_context - reserve_output

        fits = input_tokens <= available

        if not fits:
            logger.warning(
                f"Messages exceed context: {input_tokens} tokens > {available} available"
            )

        return fits

    def truncate_to_fit(
        self,
        messages: List[Message],
        system_prompt: Optional[str] = None,
        max_context: int = 200000,
        reserve_output: int = 4096
    ) -> List[Message]:
        """
        Truncate messages to fit within context window.

        Removes oldest messages first (keeping most recent context).

        Args:
            messages: List of messages
            system_prompt: Optional system prompt
            max_context: Model's max context window
            reserve_output: Tokens to reserve for output

        Returns:
            Truncated list of messages that fits context
        """
        if self.fits_context(messages, system_prompt, max_context, reserve_output):
            return messages

        available = max_context - reserve_output
        if system_prompt:
            available -= self.count_tokens(system_prompt) + 4

        truncated = []
        current_tokens = 2  # Conversation overhead

        for msg in reversed(messages):
            msg_tokens = self.count_tokens(msg.content) + 4

            if current_tokens + msg_tokens <= available:
                truncated.insert(0, msg)
                current_tokens += msg_tokens
            else:
                logger.info(
                    f"Truncated {len(messages) - len(truncated)} messages to fit context"
                )
                break

        return truncated


_token_counter: Optional[TokenCounter] = None


def get_token_counter() -> TokenCounter:
    """
    Get singleton token counter instance.

    Returns:
        TokenCounter instance
    """
    global _token_counter

    if _token_counter is None:
        _token_counter = TokenCounter()
        logger.debug("Initialized token counter")

    return _token_counter


def count_tokens(text: str) -> int:
    """
    Convenience function to count tokens in text.

    Args:
        text: Text to count

    Returns:
        Token count
    """
    return get_token_counter().count_tokens(text)


def count_message_tokens(
    messages: List[Message],
    system_prompt: Optional[str] = None
) -> int:
    """
    Convenience function to count tokens in messages.

    Args:
        messages: List of messages
        system_prompt: Optional system prompt

    Returns:
        Total token count
    """
    return get_token_counter().count_messages(messages, system_prompt)
