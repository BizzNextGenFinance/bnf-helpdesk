"""
Chat Service

Main orchestrator for AI chat responses.
Coordinates RAG search, LLM calls with tools, and tool execution.
"""

import time
import json
import asyncio
from typing import List, Optional, Dict, Any
from dataclasses import dataclass

from app.core import settings, logger
from app.schemas.chat import (
    ChatContext,
    ChatResponse,
    ConversationMessage,
    MessageRole,
    ToolCall,
    ToolResult,
)
from app.services.rag_service import get_rag_service, IRAGService
from app.services.llm_client import get_llm_client, ILLMClient
from app.services.tool_executor import get_tool_executor, ToolExecutor
from app.services.input_sanitizer import get_input_sanitizer, InputSanitizer, ThreatLevel
from app.prompts.prompt_manager import get_prompt_manager, PromptManager, PromptContext
from app.tools.definitions import get_tools_for_context
from app.schemas.llm import Message


MAX_TOOL_ITERATIONS = 5


@dataclass
class ToolCallInfo:
    """Parsed tool call from LLM response"""
    id: str
    name: str
    arguments: Dict[str, Any]


class ChatService:
    """
    Main AI chat service.

    Orchestrates:
    1. RAG search for knowledge context
    2. Prompt building with context and tools
    3. LLM calls with tool definitions
    4. Tool execution loop
    5. Final response generation
    """

    def __init__(
        self,
        rag_service: Optional[IRAGService] = None,
        llm_client: Optional[ILLMClient] = None,
        tool_executor: Optional[ToolExecutor] = None,
        prompt_manager: Optional[PromptManager] = None,
        input_sanitizer: Optional[InputSanitizer] = None,
    ):
        self._rag = rag_service or get_rag_service()
        self._llm = llm_client or get_llm_client()
        self._tool_executor = tool_executor or get_tool_executor()
        self._prompt_manager = prompt_manager or get_prompt_manager()
        self._sanitizer = input_sanitizer or get_input_sanitizer()

    async def generate_response(self, context: ChatContext) -> ChatResponse:
        """
        Generate AI response for customer message.

        Flow:
        1. Search knowledge base (RAG)
        2. Build system prompt with RAG context
        3. Call LLM with tools
        4. If tool calls → execute → return results to LLM
        5. Return final response

        Args:
            context: Chat context from Backend

        Returns:
            ChatResponse with AI response and metadata
        """
        start_time = time.time()
        tools_called = []
        sources = []
        auth_state_changed = False
        case_created = None

        # Step 0: Sanitize input for prompt injection protection
        sanitization_result = self._sanitizer.sanitize(context.message)
        if sanitization_result.threats_detected:
            logger.warning(
                f"Input sanitization detected threats: {sanitization_result.threats_detected}",
                extra={
                    "conversation_id": context.conversation_id,
                    "threat_level": sanitization_result.threat_level.value,
                    "was_modified": sanitization_result.was_modified
                }
            )
        # Use sanitized input for processing
        sanitized_message = sanitization_result.sanitized_input

        try:
            # Step 1: Search knowledge base for relevant context (use sanitized message)
            rag_context = await self._search_knowledge(sanitized_message)
            if rag_context:
                sources = [r["title"] for r in rag_context[:3]]

            # Step 2: Build system prompt
            system_prompt = self._build_system_prompt(context, rag_context)
            logger.debug(f"System prompt (first 500 chars): {system_prompt[:500]}...")

            # Step 3: Build conversation messages (use sanitized message)
            messages = self._build_messages(context, sanitized_message)

            # Step 4: Get available tools based on auth state
            tools = get_tools_for_context(context.is_authenticated)

            # Step 5: Call LLM with tool loop
            final_response, tools_called, auth_state_changed, case_created = \
                await self._llm_with_tools(
                    messages=messages,
                    system_prompt=system_prompt,
                    tools=tools,
                    context=context
                )

            processing_time_ms = int((time.time() - start_time) * 1000)

            # Determine if handover is needed
            requires_handover = self._check_handover_needed(
                final_response,
                tools_called,
                context
            )

            # Detect implicit complaints (RBI compliance)
            complaint_detected, complaint_signals = self._detect_implicit_complaint(context.message)
            detected_intent = self._detect_intent(context.message)

            # Log complaint detection for monitoring
            if complaint_detected:
                logger.info(f"Implicit complaint detected - signals: {complaint_signals}")

            return ChatResponse(
                response=final_response,
                confidence=0.85 if not requires_handover else 0.4,
                intent=detected_intent,
                complaint_detected=complaint_detected,
                complaint_signals=complaint_signals,
                requires_handover=requires_handover,
                handover_reason="Customer requested or AI unable to resolve" if requires_handover else None,
                tools_called=tools_called,
                sources=sources,
                auth_state_changed=auth_state_changed,
                case_created=case_created,
                processing_time_ms=processing_time_ms,
                model=settings.BEDROCK_MODEL_ID
            )

        except Exception as e:
            logger.error(f"Chat service error: {e}", exc_info=True)
            processing_time_ms = int((time.time() - start_time) * 1000)

            # Still check for implicit complaints even on error
            complaint_detected, complaint_signals = self._detect_implicit_complaint(context.message)

            # Return fallback response with handover
            return ChatResponse(
                response="I apologize, but I'm having trouble processing your request. "
                         "Let me connect you with a support agent who can help.",
                confidence=0.3,
                requires_handover=True,
                handover_reason=f"AI service error: {str(e)}",
                tools_called=tools_called,
                sources=[],
                complaint_detected=complaint_detected,
                complaint_signals=complaint_signals,
                processing_time_ms=processing_time_ms
            )

    async def _search_knowledge(self, query: str) -> List[Dict[str, Any]]:
        """Search knowledge base for relevant context"""
        try:
            logger.info(f"[Auto-RAG] Searching knowledge base for context, query='{query[:100]}...'")
            result = await self._rag.search(
                query=query,
                limit=3,
                min_score=settings.MIN_SIMILARITY_SCORE
            )
            logger.info(f"[Auto-RAG] Found {len(result.results)} results")
            if result.results:
                for i, r in enumerate(result.results):
                    logger.info(f"[Auto-RAG] Result {i+1}: title='{r.title}', score={r.score:.3f}")
            else:
                logger.warning(f"[Auto-RAG] No results found - check if documents are embedded in knowledge base")
            return [
                {
                    "title": r.title,
                    "content": r.chunk_text,
                    "category": r.category,
                    "score": r.score
                }
                for r in result.results
            ]
        except Exception as e:
            logger.warning(f"RAG search failed, continuing without context: {e}")
            return []

    def _build_system_prompt(
        self,
        context: ChatContext,
        rag_context: List[Dict[str, Any]]
    ) -> str:
        """Build system prompt with RAG context and auth state"""
        # Get base prompt from templates
        prompt_context = PromptContext(
            is_authenticated=context.is_authenticated,
            customer_id=context.customer_id,
            customer_name=context.customer_name,
            channel=context.channel
        )
        base_prompt = self._prompt_manager.get_system_prompt(prompt_context)

        # Add RAG context if available
        if rag_context:
            rag_section = "\n\n## Relevant Knowledge Base Information\n"
            rag_section += "Use this information to answer customer queries:\n\n"
            for item in rag_context:
                rag_section += f"### {item['title']}\n{item['content']}\n\n"
            base_prompt += rag_section

        # Add session context with explicit auth state
        session_section = "\n\n## Current Session State\n"
        session_section += f"- Session ID: {context.session_id}\n"
        session_section += f"- Authenticated: {context.is_authenticated}\n"
        if context.customer_name:
            session_section += f"- Customer Name: {context.customer_name}\n"
        if context.customer_mobile:
            session_section += f"- Customer Mobile: {context.customer_mobile}\n"
        if context.case_number:
            session_section += f"- Active Case: {context.case_number}\n"

        # Add explicit auth status warning
        if context.is_authenticated:
            session_section += "\n### ⚠️ AUTH STATUS: VERIFIED\n"
            session_section += "Customer is ALREADY AUTHENTICATED. DO NOT:\n"
            session_section += "- Ask for mobile number\n"
            session_section += "- Ask for OTP\n"
            session_section += "- Call send_otp or verify_otp tools\n"
            session_section += "Proceed directly to help with their request.\n"
        else:
            session_section += "\n### AUTH STATUS: NOT VERIFIED\n"
            session_section += "Customer needs OTP verification for account-specific requests.\n"
            if context.customer_mobile:
                session_section += f"Mobile already provided: {context.customer_mobile}\n"

        base_prompt += session_section

        return base_prompt

    def _build_messages(self, context: ChatContext, sanitized_message: Optional[str] = None) -> List[Message]:
        """Build message list for LLM"""
        messages = []

        # Debug: Log conversation history
        logger.info(f"Building messages - history count: {len(context.conversation_history)}")
        logger.debug(f"System prompt snippet: {system_prompt[:200] if hasattr(self, '_last_system_prompt') else 'N/A'}...")
        for i, msg in enumerate(context.conversation_history):
            logger.debug(f"  History[{i}]: role={msg.role}, content={msg.content[:50]}...")

        # Add conversation history
        for msg in context.conversation_history:
            role = "user" if msg.role == MessageRole.CUSTOMER else "assistant"
            messages.append(Message(role=role, content=msg.content))

        # Add current message (use sanitized version if provided)
        current_message = sanitized_message if sanitized_message is not None else context.message
        messages.append(Message(role="user", content=current_message))

        logger.info(f"Total messages for LLM: {len(messages)}")

        return messages

    async def _llm_with_tools(
        self,
        messages: List[Message],
        system_prompt: str,
        tools: List[Dict[str, Any]],
        context: ChatContext
    ) -> tuple[str, List[str], bool, Optional[str]]:
        """
        Call LLM with tool execution loop.

        Returns:
            tuple of (final_response, tools_called, auth_state_changed, case_created)
        """
        tools_called = []
        auth_state_changed = False
        case_created = None
        current_messages = messages.copy()

        for iteration in range(MAX_TOOL_ITERATIONS):
            # Call LLM with tools
            logger.info(f"LLM call iteration {iteration + 1}, tools={len(tools) if tools else 0}")
            response = await self._llm.chat(
                messages=current_messages,
                system_prompt=system_prompt,
                max_tokens=settings.MAX_TOKENS,
                temperature=settings.TEMPERATURE,
                tools=tools
            )

            # Parse response content
            content = response.content

            # Check if response contains tool calls
            # LangChain can return tool calls in two ways:
            # 1. In response.tool_calls (LangChain format)
            # 2. In content as blocks (Claude native format)
            logger.debug(f"LLM response content type: {type(content)}, tool_calls attr: {response.tool_calls}")

            # First check LangChain tool_calls attribute
            tool_calls = []
            if response.tool_calls:
                for tc in response.tool_calls:
                    tool_calls.append(ToolCallInfo(
                        id=tc.get('id', f"tc_{len(tool_calls)}") if isinstance(tc, dict) else getattr(tc, 'id', f"tc_{len(tool_calls)}"),
                        name=tc.get('name', '') if isinstance(tc, dict) else getattr(tc, 'name', ''),
                        arguments=tc.get('args', {}) if isinstance(tc, dict) else getattr(tc, 'args', {})
                    ))
            else:
                # Fall back to parsing content blocks
                tool_calls = self._parse_tool_calls(content)

            if not tool_calls:
                logger.info(f"No tool calls found in response")
                # No tool calls, return final response
                final_text = self._extract_text_response(content)
                return final_text, tools_called, auth_state_changed, case_created

            # Execute tools
            logger.info(f"Found {len(tool_calls)} tool calls: {[tc.name for tc in tool_calls]}")
            tool_results = []
            for tc in tool_calls:
                tools_called.append(tc.name)
                tool_call = ToolCall(
                    id=tc.id,
                    name=tc.name,
                    arguments=tc.arguments
                )
                result = await self._tool_executor.execute(tool_call, context)
                tool_results.append(result)

                # Check for state changes
                if result.success:
                    if tc.name == "verify_otp" and result.result.get("authenticated"):
                        auth_state_changed = True
                        # Update context for subsequent tool calls in this iteration
                        context.is_authenticated = True
                        context.customer_id = result.result.get("customer_id")
                        context.customer_name = result.result.get("customer_name")
                        # Also update customer_mobile if not already set (customer_id is mobile)
                        if not context.customer_mobile and context.customer_id:
                            context.customer_mobile = context.customer_id
                        # Update tools available after auth
                        tools = get_tools_for_context(True)
                        logger.info(f"Context updated after OTP verification: customer_id={context.customer_id}, mobile={context.customer_mobile}")
                    if tc.name == "create_complaint":
                        case_created = result.result.get("case_number")
                    if tc.name == "initiate_handover":
                        # Return handover message immediately
                        return result.result.get("message", "Connecting you to an agent..."), \
                               tools_called, auth_state_changed, case_created

            # Add assistant message with tool use
            current_messages.append(Message(
                role="assistant",
                content=self._format_tool_use_for_message(tool_calls)
            ))

            # Add tool results as user message
            current_messages.append(Message(
                role="user",
                content=self._format_tool_results_for_message(tool_results)
            ))

        # Max iterations reached
        logger.warning("Max tool iterations reached")
        return "I'm having trouble completing your request. Let me connect you with an agent.", \
               tools_called, auth_state_changed, case_created

    def _parse_tool_calls(self, content: Any) -> List[ToolCallInfo]:
        """Parse tool calls from LLM response content"""
        tool_calls = []

        # Content can be a string or a list of blocks
        if isinstance(content, str):
            # Plain text response, no tool calls
            return []

        if isinstance(content, list):
            for block in content:
                # Handle dict blocks (Claude format)
                if isinstance(block, dict):
                    if block.get("type") == "tool_use":
                        tool_calls.append(ToolCallInfo(
                            id=block.get("id", f"tc_{len(tool_calls)}"),
                            name=block.get("name", ""),
                            arguments=block.get("input", {})
                        ))
                # Handle LangChain ToolCall objects
                elif hasattr(block, 'type') and block.type == "tool_use":
                    tool_calls.append(ToolCallInfo(
                        id=getattr(block, 'id', f"tc_{len(tool_calls)}"),
                        name=getattr(block, 'name', ""),
                        arguments=getattr(block, 'input', {})
                    ))

        # Also check for tool_calls attribute (LangChain format)
        # This is handled separately in _llm_with_tools

        return tool_calls

    def _extract_text_response(self, content: Any) -> str:
        """Extract text from LLM response content"""
        if isinstance(content, str):
            text = content
        elif isinstance(content, list):
            text_parts = []
            for block in content:
                if isinstance(block, dict):
                    if block.get("type") == "text":
                        text_parts.append(block.get("text", ""))
                elif isinstance(block, str):
                    text_parts.append(block)
            text = "\n".join(text_parts)
        else:
            text = str(content)

        # Strip any <thinking> tags from the response (should not be shown to customer)
        return self._strip_thinking_tags(text)

    def _strip_thinking_tags(self, text: str) -> str:
        """Remove <thinking>...</thinking> blocks from text"""
        import re
        # Remove thinking tags and their contents
        cleaned = re.sub(r'<thinking>.*?</thinking>\s*', '', text, flags=re.DOTALL)
        return cleaned.strip()

    def _format_tool_use_for_message(self, tool_calls: List[ToolCallInfo]) -> str:
        """Format tool calls for conversation history"""
        parts = []
        for tc in tool_calls:
            parts.append(f"[Called tool: {tc.name}]")
        return " ".join(parts)

    def _format_tool_results_for_message(self, results: List[ToolResult]) -> str:
        """Format tool results for LLM"""
        parts = []
        for result in results:
            if result.success:
                parts.append(f"Tool {result.tool_name} result: {json.dumps(result.result)}")
            else:
                parts.append(f"Tool {result.tool_name} failed: {result.error}")
        return "\n".join(parts)

    def _check_handover_needed(
        self,
        response: str,
        tools_called: List[str],
        context: ChatContext
    ) -> bool:
        """Check if handover to human is needed"""
        # Explicit handover tool called
        if "initiate_handover" in tools_called:
            return True

        # Check response for handover indicators
        handover_phrases = [
            "connect you with an agent",
            "transfer you to",
            "let me get a human",
            "speak to a person"
        ]
        response_lower = response.lower()
        for phrase in handover_phrases:
            if phrase in response_lower:
                return True

        return False

    def _detect_intent(self, message: str) -> str:
        """Simple intent detection from message"""
        message_lower = message.lower()

        if any(w in message_lower for w in ["loan status", "loan amount", "disbursement"]):
            return "LOAN_STATUS"
        if any(w in message_lower for w in ["emi", "payment", "installment"]):
            return "EMI_STATUS"
        if any(w in message_lower for w in ["complaint", "issue", "problem", "wrong"]):
            return "COMPLAINT"
        if any(w in message_lower for w in ["agent", "human", "person", "speak"]):
            return "HUMAN_HANDOVER"

        # Check for implicit complaint signals
        complaint_detected, signals = self._detect_implicit_complaint(message)
        if complaint_detected:
            return "IMPLICIT_COMPLAINT"

        return "GENERAL_INQUIRY"

    def _detect_implicit_complaint(self, message: str) -> tuple[bool, List[str]]:
        """
        Detect implicit complaints from customer messages.
        RBI requires NBFCs to track grievances even when not explicitly stated.

        Returns:
            tuple of (is_complaint_detected, list_of_signals)
        """
        message_lower = message.lower()
        signals = []

        # Frustration keywords - English
        frustration_en = [
            "frustrated", "annoyed", "angry", "upset", "furious", "ridiculous",
            "nonsense", "unfair", "cheated", "scam", "fraud", "harassment",
            "harassing", "threatening", "torture", "unacceptable", "terrible",
            "worst", "horrible", "disgusted", "pathetic", "useless"
        ]
        for word in frustration_en:
            if word in message_lower:
                signals.append(f"frustration_keyword:{word}")

        # Hindi/Hinglish frustration indicators
        frustration_hi = [
            "bakwas", "bekaar", "galat", "dhokha", "fraud", "pareshan",
            "tang", "sataya", "torture", "bezti", "insult", "ignore",
            "cheating", "loot", "pagal", "bewakoof"
        ]
        for word in frustration_hi:
            if word in message_lower:
                signals.append(f"hinglish_frustration:{word}")

        # Financial harm indicators
        financial_harm = [
            "double charge", "duplicate charge", "wrong deduction", "excess amount",
            "overcharged", "unauthorized", "without consent", "penalty wrong",
            "refund not", "money stuck", "deducted twice", "do baar cut",
            "paisa kata", "galat charge", "extra charge"
        ]
        for phrase in financial_harm:
            if phrase in message_lower:
                signals.append(f"financial_harm:{phrase.replace(' ', '_')}")

        # Repeated follow-up signals
        repeated_signals = [
            "again", "phir se", "third time", "already told", "mentioned before",
            "still not resolved", "how many times", "kitni baar", "kab tak",
            "same issue", "same problem", "repeatedly"
        ]
        for phrase in repeated_signals:
            if phrase in message_lower:
                signals.append(f"repeated_issue:{phrase.replace(' ', '_')}")

        # Escalation threats
        escalation = [
            "rbi", "consumer court", "legal", "lawyer", "court", "ombudsman",
            "media", "twitter", "social media", "complaint forum"
        ]
        for word in escalation:
            if word in message_lower:
                signals.append(f"escalation_threat:{word}")

        # Emotional distress patterns
        if message.isupper() and len(message) > 10:
            signals.append("emotional:all_caps")
        if message.count("!") >= 2:
            signals.append("emotional:multiple_exclamation")
        if message.count("?") >= 3:
            signals.append("emotional:multiple_questions")

        # Severity indicators
        severity_words = [
            "emergency", "urgent", "immediately", "credit score", "cibil",
            "family", "medical", "hardship"
        ]
        for word in severity_words:
            if word in message_lower:
                signals.append(f"severity:{word}")

        # Determine if complaint detected (at least one strong signal or multiple weak)
        is_complaint = len(signals) >= 1

        return is_complaint, signals


# Singleton
_chat_service: Optional[ChatService] = None


def get_chat_service() -> ChatService:
    """Get singleton chat service"""
    global _chat_service
    if _chat_service is None:
        _chat_service = ChatService()
    return _chat_service


def reset_chat_service() -> None:
    """Reset singleton (for testing)"""
    global _chat_service
    _chat_service = None
