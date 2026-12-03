"""
Email Processing API Routes

Handles agent email reply extraction and intent detection.
Uses LLM to intelligently parse email content and determine agent's intent.
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from typing import Optional, List, Literal
from datetime import datetime
from enum import Enum

from app.core import logger
from app.services.llm_client import get_llm_client
from app.schemas.llm import Message

router = APIRouter(prefix="/email", tags=["email"])


class AgentEmailAction(str, Enum):
    """Possible actions detected from agent's email reply"""
    REPLY_TO_CUSTOMER = "reply_to_customer"
    ESCALATE_TO_GRO = "escalate_to_gro"
    ADD_INTERNAL_NOTE = "add_internal_note"
    CLOSE_CASE = "close_case"


class ProcessEmailRequest(BaseModel):
    """Request to process an agent's email reply"""
    raw_email_body: str = Field(..., description="Raw HTML or text email body")
    case_number: str = Field(..., description="Case number for context")
    case_summary: Optional[str] = Field(None, description="Brief summary of the case")


class ProcessEmailResponse(BaseModel):
    """Processed email result"""
    action: AgentEmailAction = Field(..., description="Detected action from email")
    content: str = Field(..., description="Extracted reply content (cleaned)")
    escalation_reason: Optional[str] = Field(None, description="Reason if escalating")
    confidence: float = Field(..., ge=0, le=1, description="Confidence in extraction")
    timestamp: str


SYSTEM_PROMPT = """You are an email parser for a customer service system called BNF Helpdesk.

Your task is to analyze an agent's email reply and extract:
1. The agent's actual message content (removing all email artifacts)
2. The agent's intended action

## Content to REMOVE (email artifacts):
- Email warnings like "⚠ Warning: This user is external" or similar security warnings
- Quoted original email text (usually starts with "On [date] ... wrote:")
- Email signatures and footers
- Automated message disclaimers
- Copyright notices
- HTML formatting artifacts
- Original case notification content

## Detecting Agent Intent:
- If the agent mentions "escalate", "GRO", "senior", "grievance officer" → ESCALATE_TO_GRO
- If the agent says "internal note", "note to self", "for team" → ADD_INTERNAL_NOTE
- If the agent says "close", "resolved", "closing this" → CLOSE_CASE
- Otherwise → REPLY_TO_CUSTOMER (default)

## Response Format (JSON):
{
  "action": "reply_to_customer" | "escalate_to_gro" | "add_internal_note" | "close_case",
  "content": "The extracted clean message from the agent",
  "escalation_reason": "Only if action is escalate_to_gro, extract the reason",
  "confidence": 0.0 to 1.0
}

IMPORTANT:
- Extract ONLY the new content the agent wrote
- Remove ALL email artifacts, warnings, quoted text
- If you cannot find any agent-written content, return empty string for content
- Be conservative - if unsure about intent, default to reply_to_customer"""


@router.post("/process-reply", response_model=ProcessEmailResponse)
async def process_email_reply(request: ProcessEmailRequest):
    """
    Process an agent's email reply to extract clean content and detect intent.

    Uses LLM to intelligently:
    1. Remove email artifacts (warnings, quoted text, signatures)
    2. Extract only the agent's new reply content
    3. Detect the agent's intended action (reply, escalate, etc.)
    """
    logger.info(f"Processing email reply for case: {request.case_number}")
    logger.debug(f"Raw email body length: {len(request.raw_email_body)}")

    try:
        llm_client = get_llm_client()

        user_message = f"""Parse this agent's email reply for case {request.case_number}:

---EMAIL START---
{request.raw_email_body}
---EMAIL END---

{f"Case context: {request.case_summary}" if request.case_summary else ""}

Extract the agent's actual reply and detect their intended action. Return JSON only."""

        response = await llm_client.chat(
            messages=[Message(role="user", content=user_message)],
            system_prompt=SYSTEM_PROMPT,
            max_tokens=1024,
            temperature=0.1,
            request_id=f"email-{request.case_number}-{datetime.utcnow().timestamp()}"
        )

        # Parse LLM response
        import json
        import re

        response_text = response.content.strip()
        logger.debug(f"LLM response: {response_text}")

        # Extract JSON from response (handle markdown code blocks)
        json_match = re.search(r'\{[\s\S]*\}', response_text)
        if not json_match:
            logger.warning("Could not extract JSON from LLM response")
            return ProcessEmailResponse(
                action=AgentEmailAction.REPLY_TO_CUSTOMER,
                content="",
                escalation_reason=None,
                confidence=0.0,
                timestamp=datetime.utcnow().isoformat()
            )

        try:
            parsed = json.loads(json_match.group())
        except json.JSONDecodeError as e:
            logger.warning(f"Failed to parse JSON: {e}")
            return ProcessEmailResponse(
                action=AgentEmailAction.REPLY_TO_CUSTOMER,
                content="",
                escalation_reason=None,
                confidence=0.0,
                timestamp=datetime.utcnow().isoformat()
            )

        # Map action string to enum
        action_str = parsed.get("action", "reply_to_customer").lower()
        action_map = {
            "reply_to_customer": AgentEmailAction.REPLY_TO_CUSTOMER,
            "escalate_to_gro": AgentEmailAction.ESCALATE_TO_GRO,
            "add_internal_note": AgentEmailAction.ADD_INTERNAL_NOTE,
            "close_case": AgentEmailAction.CLOSE_CASE,
        }
        action = action_map.get(action_str, AgentEmailAction.REPLY_TO_CUSTOMER)

        content = parsed.get("content", "").strip()
        escalation_reason = parsed.get("escalation_reason")
        confidence = float(parsed.get("confidence", 0.8))

        logger.info(
            f"Email processed: action={action.value}, content_length={len(content)}, "
            f"confidence={confidence}"
        )

        return ProcessEmailResponse(
            action=action,
            content=content,
            escalation_reason=escalation_reason if action == AgentEmailAction.ESCALATE_TO_GRO else None,
            confidence=confidence,
            timestamp=datetime.utcnow().isoformat()
        )

    except Exception as e:
        logger.error(f"Email processing failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "code": "EMAIL_500",
                "message": f"Failed to process email: {str(e)}"
            }
        )
