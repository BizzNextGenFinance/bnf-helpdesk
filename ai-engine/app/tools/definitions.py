"""
Tool Definitions for Claude

Defines all tools available to the AI in Claude's tool format.
Tools are grouped by authentication requirement.
"""

from typing import List, Dict, Any

# Category codes that AI can use for case creation
CATEGORY_CODES = {
    # Loan Related
    "LOAN_DISBURSEMENT_DELAY": "Delay in loan disbursement",
    "LOAN_AMOUNT_DISCREPANCY": "Mismatch in sanctioned vs disbursed amount",
    "LOAN_INTEREST_RATE": "Interest rate calculation issues",
    "LOAN_FORECLOSURE": "Early loan closure queries",
    # EMI & Payment
    "EMI_DEDUCTION_ISSUE": "Auto-debit problems",
    "EMI_RECEIPT_NOT_RECEIVED": "Payment receipt missing",
    "EMI_OVERCHARGE": "Excess amount debited",
    "EMI_BOUNCE_CHARGES": "Bounce charge disputes",
    # Documentation
    "DOC_NOC_REQUEST": "No Objection Certificate request",
    "DOC_STATEMENT_REQUEST": "Loan statement request",
    "DOC_ORIGINAL_RETURN": "Original document return",
    # Staff Behavior (Sensitive)
    "STAFF_RUDE_BEHAVIOR": "Rude/unprofessional behavior",
    "STAFF_HARASSMENT": "Harassment by staff",
    "STAFF_WRONG_INFO": "Incorrect information given",
    # Fraud (Sensitive)
    "FRAUD_UNAUTHORIZED_LOAN": "Loan without knowledge",
    "FRAUD_IDENTITY_THEFT": "Identity misuse",
    # General
    "GENERAL_INQUIRY": "General questions",
}


# ─── Tools that don't require authentication ─────────────────────────────────

UNAUTHENTICATED_TOOLS: List[Dict[str, Any]] = [
    {
        "name": "search_knowledge_base",
        "description": "Search the knowledge base for FAQs, policies, product information, and process documentation. Use this for general questions that don't require customer authentication.",
        "input_schema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Search query for knowledge base"
                },
                "category": {
                    "type": "string",
                    "enum": ["FAQ", "Policy", "Product", "Process"],
                    "description": "Optional category filter"
                },
                "limit": {
                    "type": "integer",
                    "description": "Maximum results (1-10)",
                    "default": 5
                }
            },
            "required": ["query"]
        }
    },
    {
        "name": "validate_customer",
        "description": "⚠️ MANDATORY FIRST STEP: When customer provides mobile number, you MUST call this tool FIRST before send_otp. This validates the mobile with our loan system. After success, ask customer for their LOAN ACCOUNT NUMBER (they must provide it - never reveal it). Only after they provide loan ID can you call send_otp.",
        "input_schema": {
            "type": "object",
            "properties": {
                "mobile": {
                    "type": "string",
                    "description": "Mobile number in format 9876543210 (10 digits) or +919876543210"
                },
                "customer_name": {
                    "type": "string",
                    "description": "Customer's name for personalization"
                }
            },
            "required": ["mobile"]
        }
    },
    {
        "name": "send_otp",
        "description": "⚠️ CANNOT call directly - requires validate_customer first AND customer's loan_id. Send OTP only after: 1) validate_customer returned has_loans=true, 2) customer provided their loan account number. If called without loan_id or if loan_id doesn't match, it will fail.",
        "input_schema": {
            "type": "object",
            "properties": {
                "mobile": {
                    "type": "string",
                    "description": "Mobile number in format 9876543210 (10 digits) or +919876543210"
                },
                "customer_name": {
                    "type": "string",
                    "description": "Customer's name for personalization"
                },
                "loan_id": {
                    "type": "string",
                    "description": "Loan account number that CUSTOMER provided (e.g., LANLAPBMUM00000001). REQUIRED - customer must tell you this."
                }
            },
            "required": ["mobile", "loan_id"]
        }
    },
    {
        "name": "verify_otp",
        "description": "Verify the OTP entered by customer. After successful verification, you can access account-specific tools.",
        "input_schema": {
            "type": "object",
            "properties": {
                "otp": {
                    "type": "string",
                    "description": "6-digit OTP entered by customer"
                }
            },
            "required": ["otp"]
        }
    },
    {
        "name": "initiate_handover",
        "description": "Transfer the conversation to a human agent. Use this when: 1) Customer explicitly asks for human, 2) You cannot resolve their issue, 3) Customer seems frustrated, 4) The issue requires human judgment.",
        "input_schema": {
            "type": "object",
            "properties": {
                "reason": {
                    "type": "string",
                    "description": "Reason for handover to human agent"
                },
                "conversation_summary": {
                    "type": "string",
                    "description": "Brief summary of the conversation for the agent"
                },
                "customer_intent": {
                    "type": "string",
                    "description": "What the customer was trying to accomplish"
                }
            },
            "required": ["reason"]
        }
    }
]


# ─── Tools that require authentication ───────────────────────────────────────

AUTHENTICATED_TOOLS: List[Dict[str, Any]] = [
    {
        "name": "get_customer_details",
        "description": "Get customer's profile information including name, contact details, and loan summary.",
        "input_schema": {
            "type": "object",
            "properties": {},
            "required": []
        }
    },
    {
        "name": "get_loan_status",
        "description": "Get status of customer's loans including outstanding amount, EMI details, and payment status.",
        "input_schema": {
            "type": "object",
            "properties": {
                "loan_id": {
                    "type": "string",
                    "description": "Specific loan ID if customer has multiple loans. If not provided, returns all loans."
                }
            },
            "required": []
        }
    },
    {
        "name": "get_emi_details",
        "description": "Get EMI schedule and payment details for a specific loan.",
        "input_schema": {
            "type": "object",
            "properties": {
                "loan_id": {
                    "type": "string",
                    "description": "Loan ID to get EMI details for"
                }
            },
            "required": ["loan_id"]
        }
    },
    {
        "name": "get_payment_status",
        "description": "Get recent payment history for the customer.",
        "input_schema": {
            "type": "object",
            "properties": {
                "loan_id": {
                    "type": "string",
                    "description": "Filter by specific loan ID"
                },
                "limit": {
                    "type": "integer",
                    "description": "Number of recent payments (default 10)",
                    "default": 10
                }
            },
            "required": []
        }
    },
    {
        "name": "get_complaint_status",
        "description": "Check status of customer's existing complaints/cases.",
        "input_schema": {
            "type": "object",
            "properties": {
                "case_number": {
                    "type": "string",
                    "description": "Specific case number (e.g., BNF-2026-00123). If not provided, returns all cases."
                }
            },
            "required": []
        }
    },
    {
        "name": "create_complaint",
        "description": f"Register a new complaint for the customer. Available category codes: {', '.join(CATEGORY_CODES.keys())}",
        "input_schema": {
            "type": "object",
            "properties": {
                "category_code": {
                    "type": "string",
                    "enum": list(CATEGORY_CODES.keys()),
                    "description": "Category code that best matches the complaint"
                },
                "description": {
                    "type": "string",
                    "description": "Detailed description of the complaint in customer's own words"
                },
                "loan_id": {
                    "type": "string",
                    "description": "Related loan ID if applicable"
                }
            },
            "required": ["category_code", "description"]
        }
    },
    {
        "name": "reopen_complaint",
        "description": "Reopen a previously resolved complaint if the customer is not satisfied.",
        "input_schema": {
            "type": "object",
            "properties": {
                "case_number": {
                    "type": "string",
                    "description": "Case number to reopen"
                },
                "reason": {
                    "type": "string",
                    "description": "Reason for reopening the complaint"
                }
            },
            "required": ["case_number", "reason"]
        }
    }
]


def get_tools_for_context(is_authenticated: bool) -> List[Dict[str, Any]]:
    """
    Get available tools based on authentication state.

    Args:
        is_authenticated: Whether customer has verified OTP

    Returns:
        List of tool definitions in Claude format
    """
    tools = UNAUTHENTICATED_TOOLS.copy()

    if is_authenticated:
        tools.extend(AUTHENTICATED_TOOLS)

    return tools


def get_tool_names(is_authenticated: bool) -> List[str]:
    """Get list of available tool names"""
    tools = get_tools_for_context(is_authenticated)
    return [t["name"] for t in tools]
