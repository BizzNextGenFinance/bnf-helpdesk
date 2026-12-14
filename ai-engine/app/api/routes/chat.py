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


# ─── Conversation Summarization ──────────────────────────────────────────────

class SummarizeConversationRequest(BaseModel):
    """Request for conversation summarization"""
    messages: List[ChatMessage] = Field(..., description="Conversation messages to summarize")
    customer_name: Optional[str] = Field(None, description="Customer name for context")
    case_number: Optional[str] = Field(None, description="Case number if available")
    category: Optional[str] = Field(None, description="Complaint category if available")


class SummarizeConversationResponse(BaseModel):
    """Response with conversation summary"""
    summary: str = Field(..., description="AI-generated summary of the conversation")
    key_issues: List[str] = Field(default_factory=list, description="Key issues identified")
    customer_sentiment: str = Field(default="NEUTRAL", description="Overall customer sentiment")
    recommended_actions: List[str] = Field(default_factory=list, description="Suggested actions for agent")
    timestamp: str


@router.post("/summarize", response_model=SummarizeConversationResponse)
async def summarize_conversation(request: SummarizeConversationRequest):
    """
    Generate a summary of customer-AI conversation for agent handover.

    This endpoint creates a concise summary that helps human agents
    quickly understand the customer's issue and conversation context.
    """
    logger.info(f"Summarizing conversation with {len(request.messages)} messages")

    if not request.messages:
        return SummarizeConversationResponse(
            summary="No conversation history available.",
            key_issues=[],
            customer_sentiment="NEUTRAL",
            recommended_actions=["Review customer details and reach out proactively"],
            timestamp=datetime.utcnow().isoformat()
        )

    try:
        from app.services.llm_client import get_llm_client
        from app.schemas.llm import Message as LLMMessage

        llm_client = get_llm_client()

        # Format conversation for the prompt
        conversation_text = "\n".join([
            f"{'Customer' if msg.role == 'user' else 'AI Assistant'}: {msg.content}"
            for msg in request.messages
        ])

        # Build context info
        context_parts = []
        if request.customer_name:
            context_parts.append(f"Customer Name: {request.customer_name}")
        if request.case_number:
            context_parts.append(f"Case Number: {request.case_number}")
        if request.category:
            context_parts.append(f"Category: {request.category}")
        context_info = "\n".join(context_parts) if context_parts else "No additional context"

        system_prompt = """You are a customer service summarization assistant for BNF Finance, an NBFC focused on MSME lending in India.

Your task is to create a concise summary of a customer-AI conversation that will help a human support agent quickly understand the situation.

Guidelines:
- Be concise and factual
- Focus on the customer's main issue/request
- Note any authentication status or account details mentioned
- Highlight any frustration or urgency expressed
- Identify what actions have been taken and what's pending
- Write from a neutral, professional perspective

Output format:
1. First, write a 2-3 sentence summary paragraph
2. Then list key issues (bullet points)
3. Assess overall sentiment (POSITIVE, NEUTRAL, NEGATIVE, or ANGRY)
4. Suggest 1-2 recommended actions for the agent"""

        user_prompt = f"""Please summarize this customer-AI conversation for agent handover:

Context:
{context_info}

Conversation:
{conversation_text}

Provide a summary that helps the agent understand the customer's needs quickly."""

        messages = [LLMMessage(role="user", content=user_prompt)]

        response = await llm_client.chat(
            messages=messages,
            system_prompt=system_prompt,
            max_tokens=1024,
            temperature=0.3
        )

        # Parse the response to extract structured data
        response_text = response.content

        # Extract key issues (look for bullet points or numbered items)
        key_issues = []
        recommended_actions = []
        sentiment = "NEUTRAL"
        summary = response_text

        lines = response_text.split('\n')
        in_issues = False
        in_actions = False
        summary_lines = []

        for line in lines:
            line_lower = line.lower().strip()

            # Detect sentiment
            if 'angry' in line_lower or 'sentiment: angry' in line_lower:
                sentiment = "ANGRY"
            elif 'negative' in line_lower or 'sentiment: negative' in line_lower:
                sentiment = "NEGATIVE"
            elif 'positive' in line_lower or 'sentiment: positive' in line_lower:
                sentiment = "POSITIVE"

            # Detect section headers
            if 'key issue' in line_lower or 'main issue' in line_lower:
                in_issues = True
                in_actions = False
                continue
            elif 'recommend' in line_lower or 'action' in line_lower or 'next step' in line_lower:
                in_actions = True
                in_issues = False
                continue
            elif 'sentiment' in line_lower:
                in_issues = False
                in_actions = False
                continue

            # Extract bullet points
            if line.strip().startswith(('-', '•', '*')) or (line.strip() and line.strip()[0].isdigit() and '.' in line[:3]):
                clean_line = line.strip().lstrip('-•*0123456789. ').strip()
                if clean_line:
                    if in_issues:
                        key_issues.append(clean_line)
                    elif in_actions:
                        recommended_actions.append(clean_line)
            elif not in_issues and not in_actions and line.strip():
                summary_lines.append(line.strip())

        # Use first few lines as summary if we parsed sections
        if summary_lines:
            summary = ' '.join(summary_lines[:3])

        # Fallback defaults
        if not key_issues:
            key_issues = ["Customer inquiry requires agent attention"]
        if not recommended_actions:
            recommended_actions = ["Review conversation and respond to customer"]

        return SummarizeConversationResponse(
            summary=summary,
            key_issues=key_issues[:5],  # Limit to 5 issues
            customer_sentiment=sentiment,
            recommended_actions=recommended_actions[:3],  # Limit to 3 actions
            timestamp=datetime.utcnow().isoformat()
        )

    except Exception as e:
        logger.error(f"Summarization failed: {e}", exc_info=True)

        # Fallback: create a simple summary from messages
        customer_messages = [m.content for m in request.messages if m.role == "user"]
        fallback_summary = customer_messages[0][:200] + "..." if customer_messages else "Customer initiated conversation"

        return SummarizeConversationResponse(
            summary=f"Customer Query: {fallback_summary}",
            key_issues=["AI summarization unavailable - manual review required"],
            customer_sentiment="NEUTRAL",
            recommended_actions=["Review full conversation history", "Contact customer for clarification if needed"],
            timestamp=datetime.utcnow().isoformat()
        )


# ─── Resolution Suggestions (AI-Powered Resolution Assistant) ─────────────────

class SimilarCase(BaseModel):
    """Similar resolved case for reference"""
    case_number: str = Field(..., description="Case number")
    root_cause: str = Field(..., description="Root cause from investigation")
    action_taken: str = Field(..., description="Action taken to resolve")
    category: Optional[str] = Field(None, description="Case category")
    resolution_days: Optional[int] = Field(None, description="Days to resolve")


class ResolutionSuggestionsRequest(BaseModel):
    """Request for AI resolution suggestions"""
    case_id: str = Field(..., description="Current case ID")
    case_number: str = Field(..., description="Current case number")
    category: Optional[str] = Field(None, description="Case category")
    messages: List[ChatMessage] = Field(default_factory=list, description="Conversation messages")
    similar_cases: List[SimilarCase] = Field(default_factory=list, description="Similar resolved cases with investigation notes")


class ResolutionSuggestionsResponse(BaseModel):
    """AI-powered resolution suggestions"""
    suggested_root_cause: str = Field(..., description="Suggested root cause based on case analysis")
    root_cause_confidence: float = Field(default=0.7, ge=0.0, le=1.0, description="Confidence in root cause suggestion")
    suggested_action: str = Field(..., description="Suggested action to resolve")
    suggested_resolution: str = Field(..., description="Suggested resolution summary for customer")
    reasoning: str = Field(..., description="Why AI suggests this root cause/action")
    similar_case_reference: Optional[str] = Field(None, description="Most similar case number for reference")
    timestamp: str


@router.post("/resolution-suggestions", response_model=ResolutionSuggestionsResponse)
async def get_resolution_suggestions(request: ResolutionSuggestionsRequest):
    """
    Generate AI-powered resolution suggestions for agents.

    Analyzes the current case conversation and similar resolved cases
    to suggest root cause, action, and resolution.

    This helps agents:
    - Resolve cases faster with AI assistance
    - Maintain consistency across similar cases
    - Learn from past resolutions
    """
    logger.info(f"Generating resolution suggestions for case {request.case_number}")

    try:
        from app.services.llm_client import get_llm_client
        from app.schemas.llm import Message as LLMMessage

        llm_client = get_llm_client()

        # Format conversation
        conversation_text = ""
        if request.messages:
            conversation_text = "\n".join([
                f"{'Customer' if msg.role == 'user' else 'Agent/AI'}: {msg.content}"
                for msg in request.messages[-20:]  # Last 20 messages
            ])

        # Format similar cases
        similar_cases_text = ""
        if request.similar_cases:
            cases_list = []
            for i, case in enumerate(request.similar_cases[:5], 1):  # Top 5 similar
                case_text = f"""
Case {i}: {case.case_number}
- Root Cause: {case.root_cause}
- Action Taken: {case.action_taken}
- Category: {case.category or 'N/A'}"""
                cases_list.append(case_text)
            similar_cases_text = "\n".join(cases_list)

        system_prompt = """You are an expert resolution assistant for BNF Finance, an NBFC focused on MSME lending in India.

Your task is to analyze a customer complaint/case and suggest:
1. Root Cause - What likely caused this issue
2. Action - What action should be taken to resolve it
3. Resolution Summary - A customer-friendly summary of the resolution

Guidelines:
- Be specific and actionable, not generic
- If similar cases exist, learn from their patterns
- Consider common NBFC issues: EMI calculations, NACH/mandate issues, payment reconciliation, loan documentation
- Root cause should explain WHY the issue happened
- Action should be concrete steps (refund, waiver, escalation to tech team, etc.)
- Resolution summary should be professional and empathetic for the customer

Output as JSON with these exact fields:
{
  "suggested_root_cause": "...",
  "root_cause_confidence": 0.0-1.0,
  "suggested_action": "...",
  "suggested_resolution": "...",
  "reasoning": "...",
  "similar_case_reference": "case number or null"
}"""

        user_prompt = f"""Analyze this case and suggest resolution:

**Case Number:** {request.case_number}
**Category:** {request.category or 'Not specified'}

**Customer Conversation:**
{conversation_text if conversation_text else 'No conversation history available'}

**Similar Resolved Cases:**
{similar_cases_text if similar_cases_text else 'No similar cases found'}

Based on the conversation and similar cases, suggest the most likely root cause and resolution approach."""

        messages = [LLMMessage(role="user", content=user_prompt)]

        response = await llm_client.chat(
            messages=messages,
            system_prompt=system_prompt,
            max_tokens=1024,
            temperature=0.3
        )

        # Parse JSON response
        import json
        import re

        response_text = response.content

        # Try to extract JSON from response
        json_match = re.search(r'\{[\s\S]*\}', response_text)
        if json_match:
            try:
                parsed = json.loads(json_match.group())
                return ResolutionSuggestionsResponse(
                    suggested_root_cause=parsed.get("suggested_root_cause", "Unable to determine root cause"),
                    root_cause_confidence=float(parsed.get("root_cause_confidence", 0.7)),
                    suggested_action=parsed.get("suggested_action", "Review case details and investigate further"),
                    suggested_resolution=parsed.get("suggested_resolution", "We are investigating your concern and will update you shortly."),
                    reasoning=parsed.get("reasoning", "Based on case analysis"),
                    similar_case_reference=parsed.get("similar_case_reference"),
                    timestamp=datetime.utcnow().isoformat()
                )
            except json.JSONDecodeError:
                pass

        # Fallback: return basic suggestion
        return ResolutionSuggestionsResponse(
            suggested_root_cause="Investigation required - unable to determine from conversation",
            root_cause_confidence=0.5,
            suggested_action="Review case details thoroughly and investigate with relevant team",
            suggested_resolution="We have reviewed your concern and are working on a resolution. We will update you within 24-48 hours.",
            reasoning="Insufficient information for confident suggestion - manual review recommended",
            similar_case_reference=request.similar_cases[0].case_number if request.similar_cases else None,
            timestamp=datetime.utcnow().isoformat()
        )

    except Exception as e:
        logger.error(f"Resolution suggestions failed: {e}", exc_info=True)

        return ResolutionSuggestionsResponse(
            suggested_root_cause="AI suggestion unavailable",
            root_cause_confidence=0.0,
            suggested_action="Please investigate manually",
            suggested_resolution="We are working on resolving your concern.",
            reasoning=f"AI suggestion service temporarily unavailable",
            similar_case_reference=None,
            timestamp=datetime.utcnow().isoformat()
        )
