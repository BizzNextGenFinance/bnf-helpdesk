from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from app.core import logger

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatMessage(BaseModel):
    role: str = Field(..., description="Message role: user, assistant, system")
    content: str = Field(..., description="Message content")


class ChatRequest(BaseModel):
    conversation_id: str = Field(..., description="Unique conversation identifier")
    customer_id: Optional[str] = Field(None, description="Customer identifier for context")
    message: str = Field(..., description="User message")
    history: List[ChatMessage] = Field(default_factory=list, description="Conversation history")
    metadata: Optional[dict] = Field(None, description="Additional context metadata")


class Tool(BaseModel):
    name: str
    arguments: dict


class ChatResponse(BaseModel):
    conversation_id: str
    message: str
    confidence: float = Field(..., ge=0, le=1)
    intent: Optional[str] = None
    category: Optional[str] = None
    requires_handover: bool = False
    handover_reason: Optional[str] = None
    tools_called: List[Tool] = Field(default_factory=list)
    sources: List[str] = Field(default_factory=list)
    timestamp: str


@router.post("", response_model=ChatResponse)
async def process_chat(request: ChatRequest):
    logger.info(f"Processing chat for conversation: {request.conversation_id}")

    response = ChatResponse(
        conversation_id=request.conversation_id,
        message="I understand you need help. Let me connect you with an agent who can assist you better.",
        confidence=0.5,
        intent="general_inquiry",
        category=None,
        requires_handover=True,
        handover_reason="AI service not fully configured",
        tools_called=[],
        sources=[],
        timestamp=datetime.utcnow().isoformat()
    )

    return response


class ClassifyRequest(BaseModel):
    text: str = Field(..., description="Text to classify")


class ClassifyResponse(BaseModel):
    intent: str
    category: str
    sub_category: Optional[str] = None
    confidence: float = Field(..., ge=0, le=1)
    timestamp: str


@router.post("/classify", response_model=ClassifyResponse)
async def classify_intent(request: ClassifyRequest):
    logger.info(f"Classifying text: {request.text[:50]}...")

    return ClassifyResponse(
        intent="general_inquiry",
        category="General",
        sub_category=None,
        confidence=0.5,
        timestamp=datetime.utcnow().isoformat()
    )
