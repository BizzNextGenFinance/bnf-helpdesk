"""
LLM Request/Response Schemas

Pydantic models for LLM interactions with proper validation.
"""

from typing import List, Optional, Literal, Any, Union
from pydantic import BaseModel, Field


class Message(BaseModel):
    """Single message in a conversation"""
    role: Literal["user", "assistant", "system"] = Field(
        description="Role of the message sender"
    )
    content: str = Field(
        description="Content of the message",
        min_length=1
    )

    class Config:
        json_schema_extra = {
            "example": {
                "role": "user",
                "content": "What is my loan status?"
            }
        }


class LLMRequest(BaseModel):
    """Request to LLM service"""
    messages: List[Message] = Field(
        description="List of messages in the conversation",
        min_length=1
    )
    system_prompt: Optional[str] = Field(
        default=None,
        description="System prompt to set context for the LLM"
    )
    max_tokens: int = Field(
        default=4096,
        ge=1,
        le=100000,
        description="Maximum tokens in response"
    )
    temperature: float = Field(
        default=0.3,
        ge=0.0,
        le=1.0,
        description="Sampling temperature (0 = deterministic, 1 = creative)"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "messages": [
                    {"role": "user", "content": "What is my EMI amount?"}
                ],
                "system_prompt": "You are a helpful customer service assistant.",
                "max_tokens": 1024,
                "temperature": 0.3
            }
        }


class LLMResponse(BaseModel):
    """Response from LLM service"""
    content: Any = Field(
        description="Generated response content (string or list of content blocks)"
    )
    input_tokens: int = Field(
        ge=0,
        description="Number of tokens in the input"
    )
    output_tokens: int = Field(
        ge=0,
        description="Number of tokens in the output"
    )
    model: str = Field(
        description="Model ID that generated the response"
    )
    stop_reason: str = Field(
        description="Reason why generation stopped (end_turn, max_tokens, tool_use, etc.)"
    )
    tool_calls: Optional[List[Any]] = Field(
        default=None,
        description="Tool calls from the LLM (LangChain format)"
    )

    @property
    def total_tokens(self) -> int:
        return self.input_tokens + self.output_tokens

    class Config:
        json_schema_extra = {
            "example": {
                "content": "Your current EMI amount is Rs. 15,000.",
                "input_tokens": 150,
                "output_tokens": 25,
                "model": "anthropic.claude-3-sonnet-20240229-v1:0",
                "stop_reason": "end_turn"
            }
        }


class ChatRequest(BaseModel):
    """API request for chat endpoint"""
    message: str = Field(
        description="User's message",
        min_length=1,
        max_length=10000
    )
    conversation_id: Optional[str] = Field(
        default=None,
        description="Existing conversation ID for context"
    )
    customer_id: Optional[str] = Field(
        default=None,
        description="Customer ID for context lookup"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "message": "What is my loan status?",
                "conversation_id": "conv_123",
                "customer_id": "cust_456"
            }
        }


class ChatResponse(BaseModel):
    """API response from chat endpoint"""
    response: str = Field(
        description="AI-generated response"
    )
    conversation_id: str = Field(
        description="Conversation ID for future context"
    )
    tokens_used: int = Field(
        description="Total tokens used in this request"
    )
    requires_human: bool = Field(
        default=False,
        description="Whether this needs human handover"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "response": "Your loan is active with 24 EMIs remaining.",
                "conversation_id": "conv_123",
                "tokens_used": 175,
                "requires_human": False
            }
        }
