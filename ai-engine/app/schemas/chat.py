"""
Chat Request/Response Schemas

Defines the data structures for AI chat communication between
Backend and AI Engine.
"""

from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum
from pydantic import BaseModel, Field


class MessageRole(str, Enum):
    """Role of message sender"""
    CUSTOMER = "customer"
    AI = "ai"
    AGENT = "agent"
    SYSTEM = "system"


class ConversationMessage(BaseModel):
    """Single message in conversation history"""
    role: MessageRole
    content: str
    timestamp: Optional[datetime] = None


class ChatContext(BaseModel):
    """
    Context passed from Backend to AI Engine for generating response.

    Contains all information AI needs to:
    - Understand auth state (which tools are available)
    - Access customer info (for authenticated tools)
    - Maintain conversation context
    """
    # Session identifiers
    session_id: str = Field(..., description="WebChat session ID")
    conversation_id: str = Field(..., description="Conversation ID in database")
    channel: str = Field(default="WEB_CHAT", description="Channel: WEB_CHAT, WHATSAPP")

    # Authentication state
    is_authenticated: bool = Field(default=False, description="Whether customer verified OTP")
    is_non_loan_customer: bool = Field(default=False, description="Whether customer has no loans (can only create non-loan complaints)")
    customer_id: Optional[str] = Field(None, description="Customer ID after OTP verification")
    customer_mobile: Optional[str] = Field(None, description="Customer mobile number")
    customer_name: Optional[str] = Field(None, description="Customer name")

    # Current message
    message: str = Field(..., description="Customer's current message")

    # Conversation history (last N messages)
    conversation_history: List[ConversationMessage] = Field(
        default_factory=list,
        description="Recent conversation history for context"
    )

    # Case context (if exists)
    case_id: Optional[str] = Field(None, description="Linked case ID if any")
    case_number: Optional[str] = Field(None, description="Case number like BNF-2026-00123")

    # Optional metadata
    metadata: Dict[str, Any] = Field(default_factory=dict)


class ToolCall(BaseModel):
    """Tool call requested by LLM"""
    id: str = Field(..., description="Unique tool call ID")
    name: str = Field(..., description="Tool name")
    arguments: Dict[str, Any] = Field(default_factory=dict, description="Tool arguments")


class ToolResult(BaseModel):
    """Result from tool execution"""
    tool_call_id: str
    tool_name: str
    success: bool
    result: Dict[str, Any] = Field(default_factory=dict)
    error: Optional[str] = None


class ChatResponse(BaseModel):
    """
    Response from AI Engine back to Backend.
    """
    # Main response
    response: str = Field(..., description="AI response text to send to customer")

    # Confidence and analysis
    confidence: float = Field(default=0.8, ge=0.0, le=1.0, description="Response confidence")
    intent: Optional[str] = Field(None, description="Detected intent: LOAN_STATUS, COMPLAINT, etc")

    # Implicit complaint detection (RBI compliance requirement)
    complaint_detected: bool = Field(default=False, description="Whether implicit complaint was detected from sentiment/keywords")
    complaint_signals: List[str] = Field(default_factory=list, description="Signals that indicated complaint: frustrated, angry_tone, repeated_issue, etc")

    # Handover decision
    requires_handover: bool = Field(default=False, description="Should hand over to human agent")
    handover_reason: Optional[str] = Field(None, description="Reason for handover")

    # Tools executed
    tools_called: List[str] = Field(default_factory=list, description="Names of tools called")

    # Sources used (from RAG)
    sources: List[str] = Field(default_factory=list, description="Knowledge base sources used")

    # State changes
    auth_state_changed: bool = Field(default=False, description="Did auth state change (OTP verified)")
    case_created: Optional[str] = Field(None, description="Case number if case was created")

    # Metadata
    processing_time_ms: int = Field(default=0)
    model: Optional[str] = None


class GenerateResponseRequest(BaseModel):
    """Request body for /generate-response endpoint"""
    context: ChatContext


class GenerateResponseResponse(BaseModel):
    """Response body for /generate-response endpoint"""
    success: bool = True
    data: ChatResponse
    meta: Dict[str, Any] = Field(default_factory=dict)
