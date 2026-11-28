"""
Tool Input/Output Schemas

Pydantic models for all tool inputs and outputs.
These schemas are used for validation and generating Claude tool definitions.
"""

from typing import List, Optional
from pydantic import BaseModel, Field
from enum import Enum


# =============================================================================
# Enums
# =============================================================================

class LoanStatus(str, Enum):
    """Loan status values"""
    ACTIVE = "ACTIVE"
    CLOSED = "CLOSED"
    OVERDUE = "OVERDUE"
    NPA = "NPA"


class EMIStatus(str, Enum):
    """EMI payment status"""
    PAID = "PAID"
    DUE = "DUE"
    OVERDUE = "OVERDUE"
    UPCOMING = "UPCOMING"


class PaymentMode(str, Enum):
    """Payment modes"""
    AUTO_DEBIT = "AUTO_DEBIT"
    ONLINE = "ONLINE"
    CASH = "CASH"
    CHEQUE = "CHEQUE"
    UPI = "UPI"
    NEFT = "NEFT"


class PaymentStatus(str, Enum):
    """Payment transaction status"""
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"
    PENDING = "PENDING"


class ComplaintStatus(str, Enum):
    """Complaint status values"""
    NEW = "NEW"
    IN_PROGRESS = "IN_PROGRESS"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"
    REOPENED = "REOPENED"
    WITHDRAWN = "WITHDRAWN"
    WITHDRAW_REQUESTED = "WITHDRAW_REQUESTED"


# =============================================================================
# Knowledge Base Tool Schemas
# =============================================================================

class SearchKnowledgeBaseInput(BaseModel):
    """Input for knowledge base search"""
    query: str = Field(
        ...,
        min_length=2,
        max_length=500,
        description="Search query for knowledge base"
    )
    category: Optional[str] = Field(
        None,
        description="Filter by category: FAQ, Policy, Product, Process"
    )
    limit: int = Field(
        default=5,
        ge=1,
        le=10,
        description="Maximum number of results to return"
    )


class KnowledgeResult(BaseModel):
    """Single knowledge base search result"""
    title: str
    content: str
    category: str
    relevance_score: float = Field(ge=0.0, le=1.0)


class SearchKnowledgeBaseOutput(BaseModel):
    """Output from knowledge base search"""
    success: bool
    results: List[KnowledgeResult] = []
    message: Optional[str] = None


# =============================================================================
# Authentication Tool Schemas
# =============================================================================

class SendOtpInput(BaseModel):
    """Input for sending OTP"""
    mobile: str = Field(
        ...,
        pattern=r"^\+91[6-9]\d{9}$",
        description="Mobile number in +91XXXXXXXXXX format"
    )


class SendOtpOutput(BaseModel):
    """Output from send OTP operation"""
    success: bool
    session_id: str = Field(
        ...,
        description="Session ID for OTP verification"
    )
    masked_mobile: str = Field(
        ...,
        description="Masked mobile like +91XXXXX1234"
    )
    expires_in_seconds: int = Field(default=300)
    message: Optional[str] = None


class VerifyOtpInput(BaseModel):
    """Input for verifying OTP"""
    session_id: str = Field(
        ...,
        description="Session ID from send_otp"
    )
    otp: str = Field(
        ...,
        pattern=r"^\d{6}$",
        description="6-digit OTP"
    )


class CustomerInfo(BaseModel):
    """Basic customer information returned after OTP verification"""
    customer_id: str
    name: str
    mobile: str
    email: Optional[str] = None
    has_active_loan: bool


class VerifyOtpOutput(BaseModel):
    """Output from OTP verification"""
    success: bool
    verified: bool = False
    customer: Optional[CustomerInfo] = None
    message: Optional[str] = None


# =============================================================================
# Customer Tool Schemas
# =============================================================================

class GetCustomerDetailsInput(BaseModel):
    """Input for getting customer details"""
    customer_id: str = Field(
        ...,
        description="Authenticated customer ID"
    )


class GetCustomerDetailsOutput(BaseModel):
    """Output with customer details"""
    success: bool
    customer_id: str
    name: str
    mobile: str
    email: Optional[str] = None
    pan_masked: Optional[str] = None  # XXXXX1234X format
    active_loans_count: int = 0
    total_outstanding: float = 0.0
    message: Optional[str] = None


# =============================================================================
# Loan Tool Schemas
# =============================================================================

class GetLoanStatusInput(BaseModel):
    """Input for getting loan status"""
    customer_id: str = Field(
        ...,
        description="Authenticated customer ID"
    )
    loan_id: Optional[str] = Field(
        None,
        description="Specific loan ID if customer has multiple loans"
    )


class LoanInfo(BaseModel):
    """Loan information"""
    loan_id: str
    loan_account_number: str
    product_name: str
    status: str  # Using str for flexibility with Synoriq data
    principal_amount: float
    outstanding_amount: float
    interest_rate: float
    tenure_months: int
    emi_amount: float
    next_emi_date: Optional[str] = None
    disbursement_date: Optional[str] = None
    emis_paid: int = 0
    emis_remaining: int = 0


class GetLoanStatusOutput(BaseModel):
    """Output with loan status"""
    success: bool
    loans: List[LoanInfo] = []
    message: Optional[str] = None


class GetEmiDetailsInput(BaseModel):
    """Input for getting EMI details"""
    customer_id: str = Field(
        ...,
        description="Authenticated customer ID"
    )
    loan_id: str = Field(
        ...,
        description="Loan ID to get EMI details for"
    )


class EmiScheduleItem(BaseModel):
    """Single EMI schedule entry"""
    emi_number: int
    due_date: str
    emi_amount: float
    principal: float
    interest: float
    status: str  # PAID, DUE, OVERDUE, UPCOMING


class GetEmiDetailsOutput(BaseModel):
    """Output with EMI details"""
    success: bool
    loan_id: str
    total_emis: int = 0
    paid_emis: int = 0
    next_emi_date: Optional[str] = None
    next_emi_amount: Optional[float] = None
    schedule: List[EmiScheduleItem] = []  # Last 6 months + next 3
    message: Optional[str] = None


class GetPaymentStatusInput(BaseModel):
    """Input for getting payment history"""
    customer_id: str = Field(
        ...,
        description="Authenticated customer ID"
    )
    loan_id: Optional[str] = Field(
        None,
        description="Filter by loan ID"
    )
    limit: int = Field(
        default=10,
        ge=1,
        le=50,
        description="Number of recent payments to retrieve"
    )


class PaymentInfo(BaseModel):
    """Payment transaction information"""
    payment_id: str
    loan_id: str
    amount: float
    payment_date: str
    payment_mode: str  # AUTO_DEBIT, ONLINE, CASH, CHEQUE, UPI, NEFT
    status: str  # SUCCESS, FAILED, PENDING
    reference_number: Optional[str] = None


class GetPaymentStatusOutput(BaseModel):
    """Output with payment history"""
    success: bool
    payments: List[PaymentInfo] = []
    total_paid_amount: float = 0.0
    message: Optional[str] = None


# =============================================================================
# Complaint Tool Schemas
# =============================================================================

class GetComplaintStatusInput(BaseModel):
    """Input for getting complaint status"""
    customer_id: str = Field(
        ...,
        description="Authenticated customer ID"
    )
    case_number: Optional[str] = Field(
        None,
        description="Specific case number to check"
    )


class ComplaintInfo(BaseModel):
    """Complaint information"""
    case_number: str
    status: str  # NEW, IN_PROGRESS, RESOLVED, CLOSED, REOPENED
    category: str
    subcategory: Optional[str] = None
    created_at: str
    last_updated: str
    resolution_summary: Optional[str] = None


class GetComplaintStatusOutput(BaseModel):
    """Output with complaint status"""
    success: bool
    complaints: List[ComplaintInfo] = []
    message: Optional[str] = None


class CreateComplaintInput(BaseModel):
    """Input for creating a new complaint"""
    customer_id: str = Field(
        ...,
        description="Authenticated customer ID"
    )
    category_code: str = Field(
        ...,
        description="Category code like EMI_DEDUCTION_ISSUE, LOAN_DISBURSEMENT_DELAY"
    )
    description: str = Field(
        ...,
        min_length=10,
        max_length=2000,
        description="Customer's complaint in their own words"
    )
    loan_id: Optional[str] = Field(
        None,
        description="Related loan ID if applicable"
    )


class CreateComplaintOutput(BaseModel):
    """Output from complaint creation"""
    success: bool
    case_number: Optional[str] = None  # BNF-2026-00123 format
    case_id: Optional[str] = None
    category: Optional[str] = None
    expected_resolution_date: Optional[str] = None
    message: Optional[str] = None


class ReopenComplaintInput(BaseModel):
    """Input for reopening a complaint"""
    customer_id: str = Field(
        ...,
        description="Authenticated customer ID"
    )
    case_number: str = Field(
        ...,
        description="Case number to reopen"
    )
    reason: str = Field(
        ...,
        min_length=10,
        max_length=1000,
        description="Reason for reopening"
    )


class ReopenComplaintOutput(BaseModel):
    """Output from complaint reopen"""
    success: bool
    case_number: Optional[str] = None
    new_status: Optional[str] = None
    message: Optional[str] = None


class InitiateWithdrawalInput(BaseModel):
    """Input for complaint withdrawal"""
    customer_id: str = Field(
        ...,
        description="Authenticated customer ID"
    )
    case_number: str = Field(
        ...,
        description="Case number to withdraw"
    )
    reason: str = Field(
        ...,
        min_length=10,
        max_length=500,
        description="Reason for withdrawal"
    )


class InitiateWithdrawalOutput(BaseModel):
    """Output from withdrawal request"""
    success: bool
    case_number: Optional[str] = None
    status: Optional[str] = None  # WITHDRAW_REQUESTED
    message: Optional[str] = None


# =============================================================================
# Support Tool Schemas
# =============================================================================

class InitiateHandoverInput(BaseModel):
    """Input for human agent handover"""
    reason: str = Field(
        ...,
        min_length=5,
        max_length=500,
        description="Reason for handover to human agent"
    )
    conversation_summary: Optional[str] = Field(
        None,
        max_length=2000,
        description="AI-generated conversation summary"
    )
    customer_intent: Optional[str] = Field(
        None,
        max_length=500,
        description="What customer was trying to accomplish"
    )


class InitiateHandoverOutput(BaseModel):
    """Output from handover initiation"""
    success: bool
    handover_initiated: bool = True
    queue: Optional[str] = None  # Which queue customer will be routed to
    estimated_wait_time: Optional[str] = None
    message: str = "Connecting you to a support agent..."
