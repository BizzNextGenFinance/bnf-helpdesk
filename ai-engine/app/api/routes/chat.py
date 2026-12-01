"""
Chat API Routes

Main AI chat endpoints for customer conversations.
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

from app.core import logger
from app.schemas.chat import (
    ChatContext,
    ChatResponse,
    GenerateResponseRequest,
    GenerateResponseResponse,
    ConversationMessage,
    MessageRole,
)
from app.services.chat_service import get_chat_service

router = APIRouter(prefix="/chat", tags=["chat"])


# ─── Request/Response Models ─────────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str = Field(..., description="Message role: user, assistant, system")
    content: str = Field(..., description="Message content")


class LegacyChatRequest(BaseModel):
    """Legacy request format for backwards compatibility"""
    conversation_id: str = Field(..., description="Unique conversation identifier")
    customer_id: Optional[str] = Field(None, description="Customer identifier for context")
    message: str = Field(..., description="User message")
    history: List[ChatMessage] = Field(default_factory=list, description="Conversation history")
    metadata: Optional[dict] = Field(None, description="Additional context metadata")


class Tool(BaseModel):
    name: str
    arguments: dict


class LegacyChatResponse(BaseModel):
    """Legacy response format for backwards compatibility"""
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


# ─── Main Endpoints ───────────────────────────────────────────────────────────

class FlatGenerateResponseResponse(BaseModel):
    """Flat response format expected by Backend"""
    response: str
    confidence: float
    sources: List[str] = []
    requires_human_review: bool = False
    suggested_actions: List[str] = []


@router.post(
    "/generate-response",
    response_model=FlatGenerateResponseResponse,
    summary="Generate AI Response",
    description="Generate AI response with RAG and tool calling support"
)
async def generate_response(request: GenerateResponseRequest):
    """
    Main endpoint for AI chat responses.

    This endpoint:
    1. Searches knowledge base for relevant context (RAG)
    2. Calls LLM with tool definitions
    3. Executes tools if needed (OTP, case creation, etc.)
    4. Returns final response with metadata

    The context should include:
    - session_id: WebChat session identifier
    - conversation_id: Conversation ID in database
    - is_authenticated: Whether customer has verified OTP
    - customer_id: Customer ID (if authenticated)
    - message: Current customer message
    - conversation_history: Recent messages for context
    """
    logger.info(
        f"Generate response request: session={request.context.session_id}, "
        f"authenticated={request.context.is_authenticated}"
    )

    try:
        chat_service = get_chat_service()
        response = await chat_service.generate_response(request.context)

        # Return flat response matching Backend's expected format
        return FlatGenerateResponseResponse(
            response=response.response,
            confidence=response.confidence,
            sources=response.sources,
            requires_human_review=response.requires_handover,
            suggested_actions=[]
        )

    except Exception as e:
        logger.error(f"Generate response failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "code": "AI_500",
                "message": f"Failed to generate response: {str(e)}"
            }
        )


@router.post("", response_model=LegacyChatResponse)
async def process_chat(request: LegacyChatRequest):
    """
    Legacy chat endpoint for backwards compatibility.

    Converts legacy request format to new ChatContext format.
    """
    logger.info(f"Processing chat for conversation: {request.conversation_id}")

    # Convert to new format
    conversation_history = [
        ConversationMessage(
            role=MessageRole.CUSTOMER if msg.role == "user" else MessageRole.AI,
            content=msg.content
        )
        for msg in request.history
    ]

    context = ChatContext(
        session_id=request.conversation_id,
        conversation_id=request.conversation_id,
        is_authenticated=request.customer_id is not None,
        customer_id=request.customer_id,
        message=request.message,
        conversation_history=conversation_history,
        metadata=request.metadata or {}
    )

    try:
        chat_service = get_chat_service()
        response = await chat_service.generate_response(context)

        return LegacyChatResponse(
            conversation_id=request.conversation_id,
            message=response.response,
            confidence=response.confidence,
            intent=response.intent,
            category=None,
            requires_handover=response.requires_handover,
            handover_reason=response.handover_reason,
            tools_called=[
                Tool(name=name, arguments={})
                for name in response.tools_called
            ],
            sources=response.sources,
            timestamp=datetime.utcnow().isoformat()
        )

    except Exception as e:
        logger.error(f"Chat processing failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "code": "AI_500",
                "message": f"Failed to process chat: {str(e)}"
            }
        )


# ─── Intent Classification ────────────────────────────────────────────────────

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
    """Classify customer intent from message text"""
    logger.info(f"Classifying text: {request.text[:50]}...")

    # Simple keyword-based classification for now
    text_lower = request.text.lower()

    intent = "general_inquiry"
    category = "General"
    confidence = 0.6

    if any(w in text_lower for w in ["loan status", "loan amount", "disbursement"]):
        intent = "loan_status"
        category = "Loan Related"
        confidence = 0.8
    elif any(w in text_lower for w in ["emi", "payment", "installment", "deduction"]):
        intent = "emi_payment"
        category = "EMI & Payment"
        confidence = 0.8
    elif any(w in text_lower for w in ["complaint", "issue", "problem", "wrong", "excess"]):
        intent = "complaint"
        category = "Complaint"
        confidence = 0.75
    elif any(w in text_lower for w in ["document", "noc", "statement", "certificate"]):
        intent = "documentation"
        category = "Documentation"
        confidence = 0.75
    elif any(w in text_lower for w in ["agent", "human", "person", "speak"]):
        intent = "human_handover"
        category = "Support"
        confidence = 0.9

    return ClassifyResponse(
        intent=intent,
        category=category,
        sub_category=None,
        confidence=confidence,
        timestamp=datetime.utcnow().isoformat()
    )


# ─── Category Suggestion ──────────────────────────────────────────────────────

class SuggestCategoryRequest(BaseModel):
    message: str = Field(..., description="Customer message to analyze")


class CategorySuggestion(BaseModel):
    category_id: str
    category_code: str
    category_name: str
    confidence: float


class SuggestCategoryResponse(BaseModel):
    primary: CategorySuggestion
    alternatives: List[CategorySuggestion] = []
    timestamp: str


@router.post("/suggest-category", response_model=SuggestCategoryResponse)
async def suggest_category(request: SuggestCategoryRequest):
    """Suggest complaint category based on message content"""
    logger.info(f"Suggesting category for: {request.message[:50]}...")

    text_lower = request.message.lower()

    # Simple rule-based category suggestion
    if any(w in text_lower for w in ["disbursement", "not received", "delay"]):
        primary = CategorySuggestion(
            category_id="",
            category_code="LOAN_DISBURSEMENT_DELAY",
            category_name="Disbursement Delay",
            confidence=0.8
        )
    elif any(w in text_lower for w in ["excess", "extra", "overcharge", "more than"]):
        primary = CategorySuggestion(
            category_id="",
            category_code="EMI_OVERCHARGE",
            category_name="Overcharge/Extra Debit",
            confidence=0.8
        )
    elif any(w in text_lower for w in ["bounce", "returned", "failed"]):
        primary = CategorySuggestion(
            category_id="",
            category_code="EMI_BOUNCE_CHARGES",
            category_name="Bounce Charges",
            confidence=0.75
        )
    elif any(w in text_lower for w in ["receipt", "proof", "confirmation"]):
        primary = CategorySuggestion(
            category_id="",
            category_code="EMI_RECEIPT_NOT_RECEIVED",
            category_name="Receipt Not Received",
            confidence=0.75
        )
    elif any(w in text_lower for w in ["noc", "no objection"]):
        primary = CategorySuggestion(
            category_id="",
            category_code="DOC_NOC_REQUEST",
            category_name="NOC Request",
            confidence=0.85
        )
    elif any(w in text_lower for w in ["statement", "account summary"]):
        primary = CategorySuggestion(
            category_id="",
            category_code="DOC_STATEMENT_REQUEST",
            category_name="Statement Request",
            confidence=0.85
        )
    elif any(w in text_lower for w in ["rude", "misbehave", "unprofessional"]):
        primary = CategorySuggestion(
            category_id="",
            category_code="STAFF_RUDE_BEHAVIOR",
            category_name="Rude Behavior",
            confidence=0.8
        )
    elif any(w in text_lower for w in ["harass", "threat", "force"]):
        primary = CategorySuggestion(
            category_id="",
            category_code="STAFF_HARASSMENT",
            category_name="Harassment",
            confidence=0.85
        )
    else:
        primary = CategorySuggestion(
            category_id="",
            category_code="GENERAL_INQUIRY",
            category_name="General Inquiry",
            confidence=0.5
        )

    return SuggestCategoryResponse(
        primary=primary,
        alternatives=[],
        timestamp=datetime.utcnow().isoformat()
    )


# ─── Sentiment Analysis ───────────────────────────────────────────────────────

class AnalyzeSentimentRequest(BaseModel):
    message: str = Field(..., description="Message to analyze")


class AnalyzeSentimentResponse(BaseModel):
    sentiment: str  # POSITIVE, NEUTRAL, NEGATIVE, ANGRY
    score: float
    urgency: str  # LOW, MEDIUM, HIGH, CRITICAL
    keywords: List[str] = []
    timestamp: str


@router.post("/analyze-sentiment", response_model=AnalyzeSentimentResponse)
async def analyze_sentiment(request: AnalyzeSentimentRequest):
    """Analyze sentiment and urgency of customer message"""
    logger.info(f"Analyzing sentiment for: {request.message[:50]}...")

    text_lower = request.message.lower()

    # Simple rule-based sentiment
    negative_words = ["angry", "frustrated", "upset", "terrible", "worst", "hate", "useless"]
    positive_words = ["thank", "great", "good", "excellent", "happy", "pleased"]
    urgent_words = ["urgent", "immediately", "asap", "emergency", "critical"]

    negative_count = sum(1 for w in negative_words if w in text_lower)
    positive_count = sum(1 for w in positive_words if w in text_lower)
    urgent_count = sum(1 for w in urgent_words if w in text_lower)

    if negative_count > 1 or any(w in text_lower for w in ["harass", "threat", "cheat"]):
        sentiment = "ANGRY"
        score = -0.8
        urgency = "HIGH"
    elif negative_count > 0:
        sentiment = "NEGATIVE"
        score = -0.5
        urgency = "MEDIUM"
    elif positive_count > 0:
        sentiment = "POSITIVE"
        score = 0.6
        urgency = "LOW"
    else:
        sentiment = "NEUTRAL"
        score = 0.0
        urgency = "MEDIUM"

    if urgent_count > 0:
        urgency = "HIGH"

    return AnalyzeSentimentResponse(
        sentiment=sentiment,
        score=score,
        urgency=urgency,
        keywords=[],
        timestamp=datetime.utcnow().isoformat()
    )
