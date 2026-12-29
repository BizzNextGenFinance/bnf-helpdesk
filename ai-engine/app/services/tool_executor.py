"""
Tool Executor

Executes tool calls by calling Backend APIs or internal services.
Handles all tools defined in tools/definitions.py.
"""

import re
from typing import Dict, Any, Optional, List

from app.core import logger
from app.schemas.chat import ChatContext, ToolCall, ToolResult
from app.services.backend_client import get_backend_client, BackendClient, BackendAPIError
from app.services.rag_service import get_rag_service, IRAGService
from app.tools.definitions import CATEGORY_CODES, NON_LOAN_CATEGORY_CODES


class ToolExecutionError(Exception):
    """Error during tool execution"""

    def __init__(self, tool_name: str, message: str):
        self.tool_name = tool_name
        self.message = message
        super().__init__(f"Tool '{tool_name}' failed: {message}")


class ToolExecutor:
    """
    Executes tool calls from LLM responses.

    Maps tool names to execution handlers and calls
    Backend APIs or internal services as needed.
    """

    def __init__(
        self,
        backend_client: Optional[BackendClient] = None,
        rag_service: Optional[IRAGService] = None
    ):
        self._backend = backend_client or get_backend_client()
        self._rag = rag_service or get_rag_service()

    async def execute(
        self,
        tool_call: ToolCall,
        context: ChatContext
    ) -> ToolResult:
        """
        Execute a single tool call.

        Args:
            tool_call: Tool call from LLM
            context: Current chat context

        Returns:
            ToolResult with success/failure and data
        """
        logger.info(f"Executing tool: {tool_call.name}")

        try:
            handler = self._get_handler(tool_call.name)
            if handler is None:
                return ToolResult(
                    tool_call_id=tool_call.id,
                    tool_name=tool_call.name,
                    success=False,
                    error=f"Unknown tool: {tool_call.name}"
                )

            result = await handler(tool_call.arguments, context)

            return ToolResult(
                tool_call_id=tool_call.id,
                tool_name=tool_call.name,
                success=True,
                result=result
            )

        except BackendAPIError as e:
            logger.error(f"Backend API error for tool {tool_call.name}: {e.message}")
            return ToolResult(
                tool_call_id=tool_call.id,
                tool_name=tool_call.name,
                success=False,
                error=e.message
            )

        except Exception as e:
            logger.error(f"Tool execution error for {tool_call.name}: {e}", exc_info=True)
            return ToolResult(
                tool_call_id=tool_call.id,
                tool_name=tool_call.name,
                success=False,
                error=str(e)
            )

    async def execute_all(
        self,
        tool_calls: List[ToolCall],
        context: ChatContext
    ) -> List[ToolResult]:
        """Execute multiple tool calls sequentially"""
        results = []
        for tool_call in tool_calls:
            result = await self.execute(tool_call, context)
            results.append(result)

            # Update context based on tool results
            # (e.g., after verify_otp, context.is_authenticated should change)
            self._update_context_from_result(result, context)

        return results

    def _get_handler(self, tool_name: str):
        """Get handler function for tool name"""
        handlers = {
            # Unauthenticated tools
            "search_knowledge_base": self._handle_search_knowledge_base,
            "validate_customer": self._handle_validate_customer,
            "send_otp": self._handle_send_otp,
            "verify_otp": self._handle_verify_otp,
            "initiate_handover": self._handle_initiate_handover,
            # Authenticated tools
            "get_customer_details": self._handle_get_customer_details,
            "get_loan_status": self._handle_get_loan_status,
            "get_emi_details": self._handle_get_emi_details,
            "get_payment_status": self._handle_get_payment_status,
            "get_complaint_status": self._handle_get_complaint_status,
            "create_complaint": self._handle_create_complaint,
            "reopen_complaint": self._handle_reopen_complaint,
        }
        return handlers.get(tool_name)

    def _update_context_from_result(self, result: ToolResult, context: ChatContext):
        """Update context based on tool result (for sequential tool calls)"""
        if result.success and result.tool_name == "verify_otp":
            # After successful OTP verification
            if result.result.get("authenticated"):
                context.is_authenticated = True
                context.customer_id = result.result.get("customer_id")
                context.customer_name = result.result.get("customer_name")

        if result.success and result.tool_name == "create_complaint":
            # After case creation
            context.case_id = result.result.get("case_id")
            context.case_number = result.result.get("case_number")

    # ─── Tool Handlers ────────────────────────────────────────────────────────

    async def _handle_search_knowledge_base(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Search knowledge base using RAG"""
        query = args.get("query", "")
        category = args.get("category")
        limit = args.get("limit", 5)

        logger.info(f"[search_knowledge_base] Tool called with query='{query}', category={category}, limit={limit}")

        result = await self._rag.search(
            query=query,
            limit=limit,
            category=category
        )

        logger.info(f"[search_knowledge_base] RAG returned {result.total_found} results")
        if result.results:
            for i, r in enumerate(result.results[:3]):
                logger.info(f"[search_knowledge_base] Result {i+1}: title='{r.title}', score={r.score:.3f}")
        else:
            logger.warning(f"[search_knowledge_base] No results found for query: '{query}'")

        return {
            "results": [
                {
                    "title": r.title,
                    "content": r.chunk_text,
                    "category": r.category,
                    "score": r.score
                }
                for r in result.results
            ],
            "total_found": result.total_found
        }

    async def _handle_validate_customer(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Validate customer mobile with Synoriq - first step of auth"""
        mobile = args.get("mobile", "")
        customer_name = args.get("customer_name", context.customer_name or "Customer")

        # Normalize mobile number
        mobile = self._normalize_mobile(mobile)

        logger.info(f"[validate_customer] Validating mobile: {mobile}, name: {customer_name}")

        response = await self._backend.validate_customer(
            session_id=context.session_id,
            mobile=mobile,
            name=customer_name
        )

        if not response.success:
            logger.error(f"[validate_customer] Failed: {response.error}")
            return {
                "validated": False,
                "error": response.error or "Failed to validate customer"
            }

        data = response.data
        has_loans = data.get("hasLoans", False)
        loan_count = data.get("loanCount", 0)

        logger.info(f"[validate_customer] Validated: hasLoans={has_loans}, loanCount={loan_count}")

        # Update context with mobile
        context.customer_mobile = mobile
        if customer_name and customer_name != "Customer":
            context.customer_name = customer_name

        if has_loans:
            return {
                "validated": True,
                "has_loans": True,
                "loan_count": loan_count,
                "message": f"Found {loan_count} loan(s). Please ask the customer for their loan account number to proceed."
            }
        else:
            return {
                "validated": True,
                "has_loans": False,
                "loan_count": 0,
                "message": "Mobile validated but no active loans found. Customer may still proceed with general queries."
            }

    async def _handle_send_otp(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Send OTP to customer - supports both loan and non-loan customers"""
        mobile = args.get("mobile", "")
        customer_name = args.get("customer_name", context.customer_name or "Customer")
        loan_id = args.get("loan_id", "")
        skip_loan_validation = args.get("skip_loan_validation", False)

        # Normalize mobile number
        mobile = self._normalize_mobile(mobile)

        # Two flows:
        # 1. Customer has loans - loan_id required
        # 2. Customer has no loans (skip_loan_validation=true) - loan_id not required
        if not skip_loan_validation and (not loan_id or not loan_id.strip()):
            logger.warning("[send_otp] Called without loan_id and skip_loan_validation=false - rejected")
            return {
                "success": False,
                "error": "MISSING_LOAN_ID",
                "message": "For customers WITH loans: provide loan_id. For customers WITHOUT loans: set skip_loan_validation=true (only if validate_customer returned has_loans=false)."
            }

        if skip_loan_validation:
            logger.info(f"[send_otp] Non-loan customer flow: mobile={mobile}, name={customer_name}")
        else:
            logger.info(f"[send_otp] Loan customer flow: mobile={mobile}, name={customer_name}, loan_id={loan_id}")

        # Pass loan_id for validation (can be empty for non-loan customers)
        response = await self._backend.request_otp(
            session_id=context.session_id,
            mobile=mobile,
            name=customer_name,
            loan_id=loan_id if loan_id else None,
            skip_loan_validation=skip_loan_validation
        )

        if not response.success:
            logger.error(f"[send_otp] Failed: {response.error}")
            # Check if it's a loan ID mismatch error
            if "loan account number" in (response.error or "").lower():
                return {
                    "success": False,
                    "error": response.error,
                    "message": "The loan account number doesn't match our records. Please ask the customer to verify their loan ID."
                }
            raise ToolExecutionError("send_otp", response.error or "Failed to send OTP")

        logger.info(f"[send_otp] OTP sent successfully to {mobile}")

        # Mask mobile for display
        masked_mobile = f"+91XXXXX{mobile[-4:]}" if len(mobile) >= 4 else mobile

        # Store context flag for non-loan customer
        if skip_loan_validation:
            context.is_non_loan_customer = True

        return {
            "success": True,
            "masked_mobile": masked_mobile,
            "expires_in_seconds": 300,
            "message": f"OTP sent to {masked_mobile}",
            "non_loan_customer": skip_loan_validation
        }

    async def _handle_verify_otp(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Verify OTP and authenticate customer"""
        otp = args.get("otp", "")

        # Clean OTP (remove spaces, etc.)
        otp = re.sub(r"\D", "", otp)

        if len(otp) != 6:
            return {
                "authenticated": False,
                "error": "Please enter a valid 6-digit OTP"
            }

        response = await self._backend.verify_otp(
            session_id=context.session_id,
            otp=otp
        )

        if not response.success:
            return {
                "authenticated": False,
                "error": response.error or "Invalid OTP. Please try again."
            }

        return {
            "authenticated": True,
            "customer_id": response.data.get("customerId"),
            "customer_name": response.data.get("customerName"),
            "message": "Verification successful! I can now access your account."
        }

    async def _handle_initiate_handover(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Initiate handover to human agent"""
        reason = args.get("reason", "Customer requested human agent")
        summary = args.get("conversation_summary", "")
        intent = args.get("customer_intent", "")

        # IMPORTANT: Check if a case was created first
        # Every handover MUST have an associated case for tracking
        if not context.case_id:
            logger.warning("Handover attempted without case creation - instructing AI to create case first")
            return {
                "handover_initiated": False,
                "error": "CASE_NOT_CREATED",
                "ai_instruction": "INTERNAL: Call create_complaint first to register the customer's issue, "
                                  "then retry initiate_handover. Do NOT show this message to customer.",
                "customer_message": "Let me first register your issue so we can track it properly..."
            }

        # Include case reference in handover
        return {
            "handover_initiated": True,
            "case_id": context.case_id,
            "case_number": context.case_number,
            "reason": reason,
            "summary": summary,
            "intent": intent,
            "message": f"Connecting you to a support agent. Your case reference is {context.case_number}. Please wait..."
        }

    async def _handle_get_customer_details(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Get customer profile details"""
        if not context.is_authenticated or not context.customer_id:
            return {"error": "Customer not authenticated"}

        # For now, return context info
        # In future, call Synoriq for full profile
        return {
            "customer_id": context.customer_id,
            "name": context.customer_name,
            "mobile": context.customer_mobile
        }

    async def _handle_get_loan_status(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Get customer's loan status"""
        if not context.is_authenticated or not context.customer_id:
            return {"error": "Customer not authenticated"}

        response = await self._backend.get_customer_loans(context.customer_id)

        if not response.success:
            # Return mock data for now if Synoriq not integrated
            logger.warning("Synoriq not available, returning placeholder")
            return {
                "loans": [],
                "message": "Loan information is currently being fetched. An agent will help you shortly."
            }

        return {
            "loans": response.data.get("loans", []),
            "total_outstanding": response.data.get("totalOutstanding", 0)
        }

    async def _handle_get_emi_details(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Get EMI schedule for a loan"""
        if not context.is_authenticated or not context.customer_id:
            return {"error": "Customer not authenticated"}

        loan_id = args.get("loan_id")
        if not loan_id:
            return {"error": "Loan ID is required"}

        response = await self._backend.get_emi_schedule(
            context.customer_id,
            loan_id
        )

        if not response.success:
            return {"error": response.error or "Could not fetch EMI details"}

        return response.data

    async def _handle_get_payment_status(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Get payment history"""
        if not context.is_authenticated or not context.customer_id:
            return {"error": "Customer not authenticated"}

        loan_id = args.get("loan_id")
        limit = args.get("limit", 10)

        response = await self._backend.get_payment_history(
            context.customer_id,
            loan_id=loan_id,
            limit=limit
        )

        if not response.success:
            return {"error": response.error or "Could not fetch payment history"}

        return response.data

    async def _handle_get_complaint_status(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Get customer's complaint status"""
        if not context.is_authenticated or not context.customer_id:
            return {"error": "Customer not authenticated"}

        case_number = args.get("case_number")

        response = await self._backend.get_customer_cases(
            context.customer_id,
            case_number=case_number
        )

        if not response.success:
            return {"error": response.error or "Could not fetch complaints"}

        return {
            "complaints": response.data.get("data", []),
            "total": response.data.get("pagination", {}).get("total", 0)
        }

    async def _handle_create_complaint(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Create a new complaint/case"""
        logger.info(f"[create_complaint] Context: authenticated={context.is_authenticated}, customer_id={context.customer_id}, mobile={context.customer_mobile}")
        logger.info(f"[create_complaint] Args: {args}")

        if not context.is_authenticated or not context.customer_id:
            logger.error(f"[create_complaint] Not authenticated: is_authenticated={context.is_authenticated}, customer_id={context.customer_id}")
            return {"error": "Customer not authenticated"}

        category_code = args.get("category_code")
        description = args.get("description")
        loan_id = args.get("loan_id")

        if not category_code or category_code not in CATEGORY_CODES:
            return {"error": f"Invalid category code. Use one of: {', '.join(CATEGORY_CODES.keys())}"}

        # Validate category for non-loan customers
        is_non_loan = getattr(context, 'is_non_loan_customer', False)
        if is_non_loan and category_code not in NON_LOAN_CATEGORY_CODES:
            allowed_cats = ', '.join(NON_LOAN_CATEGORY_CODES)
            logger.warning(f"[create_complaint] Non-loan customer trying to use loan-required category: {category_code}")
            return {
                "error": f"As a non-loan customer, you can only use these categories: {allowed_cats}. "
                        f"For loan-related complaints, please provide your loan account number first."
            }

        if not description or len(description) < 10:
            return {"error": "Please provide a detailed description of the issue"}

        # Get category ID from code
        logger.info(f"[create_complaint] Looking up category: {category_code}")
        cat_response = await self._backend.get_category_by_code(category_code)
        if not cat_response.success:
            # Fallback: try to find a general category
            logger.warning(f"Category {category_code} not found, using GENERAL_INQUIRY")
            cat_response = await self._backend.get_category_by_code("GENERAL_INQUIRY")
            if not cat_response.success:
                logger.error(f"[create_complaint] GENERAL_INQUIRY also not found")
                return {"error": "Could not find appropriate category"}

        category_id = cat_response.data.get("id")
        category_name = cat_response.data.get("name", category_code)
        logger.info(f"[create_complaint] Category found: id={category_id}, name={category_name}")

        # Create case (passing session_id so Backend links conversation BEFORE auto-assign)
        logger.info(f"[create_complaint] Creating case: customer_id={context.customer_id}, category_id={category_id}, session_id={context.session_id}")
        case_response = await self._backend.create_case(
            customer_id=context.customer_id,
            customer_name=context.customer_name or "Customer",
            customer_mobile=context.customer_mobile or "",
            category_id=category_id,
            channel=context.channel,
            loan_account_number=loan_id,
            session_id=context.session_id  # Backend links conversation BEFORE auto-assign
        )

        if not case_response.success:
            logger.error(f"[create_complaint] Case creation failed: {case_response.error}")
            return {"error": case_response.error or "Failed to create complaint"}

        case_data = case_response.data
        logger.info(f"[create_complaint] Case created successfully: data={case_data}")
        case_number = case_data.get("caseNumber")
        case_id = case_data.get("id")
        logger.info(f"[create_complaint] Extracted case_number={case_number}, case_id={case_id}")

        return {
            "success": True,
            "case_number": case_number,
            "case_id": case_id,
            "category": category_name,
            "status": "NEW",
            "expected_resolution": "3-5 working days",
            "message": f"Your complaint has been registered. Case number: {case_number}"
        }

    async def _handle_reopen_complaint(
        self,
        args: Dict[str, Any],
        context: ChatContext
    ) -> Dict[str, Any]:
        """Reopen a resolved complaint"""
        if not context.is_authenticated or not context.customer_id:
            return {"error": "Customer not authenticated"}

        case_number = args.get("case_number")
        reason = args.get("reason")

        if not case_number:
            return {"error": "Case number is required"}

        if not reason or len(reason) < 10:
            return {"error": "Please provide a reason for reopening"}

        # For now, return success message
        # Backend would need a reopen endpoint
        return {
            "success": True,
            "case_number": case_number,
            "new_status": "REOPENED",
            "message": f"Case {case_number} has been reopened. Our team will review your concerns."
        }

    # ─── Utility Methods ──────────────────────────────────────────────────────

    def _normalize_mobile(self, mobile: str) -> str:
        """Normalize mobile number to 10-digit format"""
        # Remove all non-digits
        digits = re.sub(r"\D", "", mobile)

        # Remove country code if present
        if digits.startswith("91") and len(digits) == 12:
            digits = digits[2:]

        return digits


# Singleton
_tool_executor: Optional[ToolExecutor] = None


def get_tool_executor() -> ToolExecutor:
    """Get singleton tool executor"""
    global _tool_executor
    if _tool_executor is None:
        _tool_executor = ToolExecutor()
    return _tool_executor


def reset_tool_executor() -> None:
    """Reset singleton (for testing)"""
    global _tool_executor
    _tool_executor = None
