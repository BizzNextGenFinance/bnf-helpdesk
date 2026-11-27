# AI Engine Implementation Roadmap

## Overview

This roadmap breaks down **Module 7: AI Integration** into smaller sub-modules. Each sub-module can be completed in a focused session with clear deliverables.

**Total Estimated Duration:** 5-6 days  
**Architecture:** Single LLM with Tools (not multi-agent)  
**Reference Design:** `.claude/docs/workflows/system-workflows/03-ai-decision-flow.md`

---

## Sub-Module Dependency Graph

```
Phase 1 (Foundation)
├── 7.1: Core Setup & LLM Client ─────────────────┐
└── 7.2: Configuration & Prompts ─────────────────┤
                                                  │
Phase 2 (Knowledge & Tools)                       ▼
├── 7.3: RAG Pipeline (Knowledge Base) ───────────┤
├── 7.4: Tool Definitions & Schemas ──────────────┤
└── 7.5: Tool Executor Framework ─────────────────┤
                                                  │
Phase 3 (Integration)                             ▼
├── 7.6: Synoriq Client (Data Fetching) ──────────┤
├── 7.7: Backend Integration Tools ───────────────┤
└── 7.8: Conversation Orchestrator ───────────────┤
                                                  │
Phase 4 (Production Ready)                        ▼
├── 7.9: Logging & Audit ─────────────────────────┤
└── 7.10: Testing & Error Handling ───────────────┘
```

---

## Phase 1: Foundation (Day 1)

### 7.1: Core Setup & LLM Client
**Duration:** 3-4 hours | **Dependencies:** None

**Objective:** Connect to AWS Bedrock and get basic LLM responses working.

**Deliverables:**
- [ ] AWS Bedrock client setup (boto3)
- [ ] LangChain integration with Bedrock
- [ ] Claude model configuration (claude-3-sonnet or claude-3-haiku)
- [ ] Basic chat completion (no tools yet)
- [ ] Token counting utility
- [ ] Rate limiting / retry logic
- [ ] Health check for LLM connectivity

**Folder Structure:**
```
ai-engine/app/
├── services/
│   ├── __init__.py
│   ├── llm_client.py          # Bedrock LLM wrapper
│   └── token_counter.py       # Token usage tracking
├── core/
│   ├── config.py              # Add Bedrock settings
│   └── exceptions.py          # AI-specific exceptions
```

**Key Code:**
```python
# llm_client.py - Interface
class ILLMClient(ABC):
    async def chat(self, messages: List[Message], tools: List[Tool] = None) -> LLMResponse
    async def chat_stream(self, messages: List[Message], tools: List[Tool] = None) -> AsyncIterator[str]
```

**Environment Variables:**
```
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=xxx
AWS_SECRET_ACCESS_KEY=xxx
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
LLM_MAX_TOKENS=4096
LLM_TEMPERATURE=0.3
```

**Verification:**
- [ ] Can call Bedrock and get response
- [ ] Token counting works
- [ ] Errors handled gracefully

---

### 7.2: Configuration & System Prompts
**Duration:** 2-3 hours | **Dependencies:** 7.1

**Objective:** Set up system prompts and configuration management.

**Deliverables:**
- [ ] System prompt template (from BRD/design)
- [ ] Prompt versioning system
- [ ] Dynamic prompt loading
- [ ] Prompt variables injection
- [ ] Kill switch configuration (enable/disable AI)

**Folder Structure:**
```
ai-engine/app/
├── prompts/
│   ├── __init__.py
│   ├── system_prompt.py       # Main system prompt
│   ├── templates/
│   │   ├── base_system.txt    # Base system prompt
│   │   ├── authenticated.txt  # For authenticated users
│   │   └── handover.txt       # Handover context
│   └── prompt_manager.py      # Load & version prompts
├── core/
│   └── feature_flags.py       # AI kill switches
```

**System Prompt (from design):**
```
You are BNF's customer support AI assistant.

## Your Role:
- Help customers with loan, EMI, payment queries
- Answer questions from approved knowledge base
- Register complaints when customer has grievance
- Hand over to human when you cannot resolve

## Available Tools:
[Dynamically injected]

## Rules:
1. For account-specific info, customer must be authenticated first
2. If not authenticated, use send_otp and verify_otp before other tools
3. You can call multiple tools if customer has multiple questions
4. Always use search_knowledge_base for policy/FAQ questions
5. If customer wants to complain, use create_complaint
6. If you cannot help, use initiate_handover

## You must NOT:
- Fabricate any data (balances, dates, amounts)
- Promise refunds or waivers (say "I'll raise a request")
- Close complaints yourself
- Answer questions unrelated to BNF services

## You must:
- Identify yourself as AI assistant
- Offer human help option when asked
- Be polite and professional
```

**Verification:**
- [ ] Prompts load correctly
- [ ] Variables inject properly
- [ ] Kill switch disables AI response

---

## Phase 2: Knowledge & Tools (Day 2-3)

### 7.3: RAG Pipeline (Knowledge Base Search)
**Duration:** 4-5 hours | **Dependencies:** 7.1

**Objective:** Implement vector search for FAQ/knowledge articles.

**Deliverables:**
- [ ] pgvector setup and configuration
- [ ] Embedding generation (Bedrock Titan or OpenAI)
- [ ] Vector store repository
- [ ] Knowledge article model
- [ ] Similarity search with filtering
- [ ] Chunk management (split large articles)
- [ ] Relevance scoring

**Folder Structure:**
```
ai-engine/app/
├── services/
│   ├── embedding_service.py   # Generate embeddings
│   └── rag_service.py         # RAG pipeline
├── repositories/
│   ├── __init__.py
│   ├── base.py                # Base repository
│   └── knowledge_repository.py # Vector store ops
├── models/
│   ├── __init__.py
│   └── knowledge.py           # SQLAlchemy models
```

**Database Table (already in LLD):**
```sql
CREATE TABLE knowledge_articles (
    id UUID PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(100),
    tags TEXT[],
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE TABLE article_embeddings (
    id UUID PRIMARY KEY,
    article_id UUID REFERENCES knowledge_articles(id),
    chunk_index INTEGER,
    chunk_text TEXT,
    embedding vector(1536),  -- pgvector
    created_at TIMESTAMP
);

CREATE INDEX ON article_embeddings USING ivfflat (embedding vector_cosine_ops);
```

**Key Interface:**
```python
class IRAGService(ABC):
    async def search(self, query: str, limit: int = 5, category: str = None) -> List[SearchResult]
    async def embed_article(self, article_id: str) -> None
    async def reindex_all(self) -> int
```

**Verification:**
- [ ] Can embed text and store in pgvector
- [ ] Similarity search returns relevant results
- [ ] Category filtering works

---

### 7.4: Tool Definitions & Schemas
**Duration:** 3-4 hours | **Dependencies:** 7.2

**Objective:** Define all 12 tools with their schemas for LLM.

**Deliverables:**
- [ ] Tool schema definitions (OpenAI function calling format)
- [ ] Tool registry (allowlist)
- [ ] Tool categorization (auth required vs not)
- [ ] Tool documentation for LLM

**Folder Structure:**
```
ai-engine/app/
├── tools/
│   ├── __init__.py
│   ├── registry.py            # Tool registry & allowlist
│   ├── schemas.py             # Pydantic schemas for tools
│   └── definitions/
│       ├── __init__.py
│       ├── knowledge_tools.py     # search_knowledge_base
│       ├── auth_tools.py          # send_otp, verify_otp
│       ├── customer_tools.py      # get_customer_details
│       ├── loan_tools.py          # get_loan_status, get_emi_details
│       ├── payment_tools.py       # get_payment_status
│       ├── complaint_tools.py     # get_complaint_status, create_complaint, reopen_complaint
│       ├── withdrawal_tools.py    # initiate_withdrawal
│       └── handover_tools.py      # initiate_handover
```

**Tool Schema Format (for Claude):**
```python
TOOLS = [
    {
        "name": "search_knowledge_base",
        "description": "Search FAQs, policies, and product information. Use this for general questions about BNF services.",
        "input_schema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "The search query"
                },
                "category": {
                    "type": "string",
                    "description": "Optional category filter",
                    "enum": ["FAQ", "Policy", "Product", "Process"]
                }
            },
            "required": ["query"]
        }
    },
    {
        "name": "get_loan_status",
        "description": "Get loan or application status for authenticated customer",
        "input_schema": {
            "type": "object",
            "properties": {
                "customer_id": {
                    "type": "string",
                    "description": "Authenticated customer ID"
                },
                "loan_id": {
                    "type": "string",
                    "description": "Optional specific loan ID"
                }
            },
            "required": ["customer_id"]
        }
    }
    # ... 10 more tools
]
```

**Tool Registry:**
```python
class ToolRegistry:
    # Tools that don't require authentication
    PUBLIC_TOOLS = ["search_knowledge_base", "send_otp", "verify_otp", "initiate_handover"]
    
    # Tools that require customer authentication
    AUTH_REQUIRED_TOOLS = [
        "get_customer_details", "get_loan_status", "get_emi_details",
        "get_payment_status", "get_complaint_status", "create_complaint",
        "reopen_complaint", "initiate_withdrawal"
    ]
    
    # All allowed tools (allowlist)
    ALLOWED_TOOLS = PUBLIC_TOOLS + AUTH_REQUIRED_TOOLS
```

**Verification:**
- [ ] All 12 tools defined with schemas
- [ ] Tool registry validates tool names
- [ ] Auth requirements correctly categorized

---

### 7.5: Tool Executor Framework
**Duration:** 3-4 hours | **Dependencies:** 7.4

**Objective:** Build the framework that executes tool calls from LLM.

**Deliverables:**
- [ ] Tool executor interface
- [ ] Tool validation (allowlist check)
- [ ] Parameter validation
- [ ] Auth state checking before execution
- [ ] Parallel tool execution support
- [ ] Tool result formatting
- [ ] Error handling per tool

**Folder Structure:**
```
ai-engine/app/
├── services/
│   └── tool_executor.py       # Main executor
├── tools/
│   └── base.py                # Base tool class
```

**Key Interface:**
```python
class IToolExecutor(ABC):
    async def execute(
        self,
        tool_name: str,
        arguments: dict,
        context: ToolContext
    ) -> ToolResult

    async def execute_multiple(
        self,
        tool_calls: List[ToolCall],
        context: ToolContext
    ) -> List[ToolResult]

@dataclass
class ToolContext:
    session_id: str
    customer_id: Optional[str]
    is_authenticated: bool
    conversation_id: str

@dataclass
class ToolResult:
    tool_name: str
    success: bool
    data: Optional[dict]
    error: Optional[str]
    error_code: Optional[str]  # e.g., "AUTH_REQUIRED"
```

**Execution Flow:**
```
LLM returns tool_calls
       ↓
Validate tool name (allowlist)
       ↓
Validate parameters (schema)
       ↓
Check auth if required
       ↓
Execute tool → Get result
       ↓
Format result for LLM
```

**Verification:**
- [ ] Unknown tools rejected
- [ ] Invalid params rejected
- [ ] Auth-required tools return AUTH_REQUIRED when not authenticated
- [ ] Multiple tools execute in parallel

---

## Phase 3: Integration (Day 3-4)

### 7.6: Synoriq Client (Data Fetching)
**Duration:** 3-4 hours | **Dependencies:** 7.5

**Objective:** Implement client to fetch customer/loan data from Synoriq.

**Deliverables:**
- [ ] Synoriq API client (httpx async)
- [ ] Customer lookup by mobile
- [ ] Loan details fetching
- [ ] EMI schedule fetching
- [ ] Payment history fetching
- [ ] Response mapping to our DTOs
- [ ] Error handling & timeouts
- [ ] Caching strategy (Redis)

**Folder Structure:**
```
ai-engine/app/
├── clients/
│   ├── __init__.py
│   ├── base.py                # Base HTTP client
│   └── synoriq_client.py      # Synoriq API client
├── schemas/
│   └── synoriq.py             # Response schemas
```

**Key Interface (from LLD):**
```python
class ISynoriqClient(ABC):
    async def get_customer_by_mobile(self, mobile: str) -> Optional[SynoriqCustomer]
    async def get_customer_by_id(self, customer_id: str) -> Optional[SynoriqCustomer]
    async def get_loan_details(self, loan_account_number: str) -> Optional[SynoriqLoanDetails]
    async def get_emi_schedule(self, loan_account_number: str) -> List[SynoriqEmiSchedule]
    async def get_payment_history(self, loan_account_number: str) -> List[SynoriqPayment]
    async def get_loan_status(self, loan_account_number: str) -> SynoriqLoanStatus
```

**Reference:** `.claude/docs/integration/synoriq-api-reference.md`

**Verification:**
- [ ] Can fetch customer by mobile
- [ ] Can fetch loan details
- [ ] Errors handled (timeout, not found)
- [ ] Response mapped correctly

---

### 7.7: Backend Integration Tools
**Duration:** 3-4 hours | **Dependencies:** 7.5, 7.6

**Objective:** Implement tool handlers that call backend API or Synoriq.

**Deliverables:**
- [ ] Tool: `search_knowledge_base` → RAG service
- [ ] Tool: `send_otp` → Backend API
- [ ] Tool: `verify_otp` → Backend API
- [ ] Tool: `get_customer_details` → Synoriq
- [ ] Tool: `get_loan_status` → Synoriq
- [ ] Tool: `get_emi_details` → Synoriq
- [ ] Tool: `get_payment_status` → Synoriq
- [ ] Tool: `get_complaint_status` → Backend API
- [ ] Tool: `create_complaint` → Backend API
- [ ] Tool: `reopen_complaint` → Backend API
- [ ] Tool: `initiate_withdrawal` → Backend API
- [ ] Tool: `initiate_handover` → Backend API

**Folder Structure:**
```
ai-engine/app/
├── tools/
│   └── handlers/
│       ├── __init__.py
│       ├── knowledge_handler.py
│       ├── auth_handler.py
│       ├── customer_handler.py
│       ├── loan_handler.py
│       ├── complaint_handler.py
│       └── handover_handler.py
├── clients/
│   └── backend_client.py      # Backend API client
```

**Handler Pattern:**
```python
class LoanToolHandler:
    def __init__(self, synoriq_client: ISynoriqClient):
        self.synoriq = synoriq_client
    
    async def get_loan_status(self, customer_id: str, loan_id: str = None) -> ToolResult:
        try:
            # Fetch from Synoriq
            loans = await self.synoriq.get_loans_by_customer(customer_id)
            if loan_id:
                loan = next((l for l in loans if l.id == loan_id), None)
            else:
                loan = loans[0] if loans else None
            
            if not loan:
                return ToolResult(success=False, error="No loan found")
            
            return ToolResult(
                success=True,
                data={
                    "loan_id": loan.id,
                    "status": loan.status,
                    "outstanding": loan.outstanding_amount,
                    "next_emi_date": loan.next_emi_date,
                    "next_emi_amount": loan.next_emi_amount
                }
            )
        except Exception as e:
            return ToolResult(success=False, error=str(e))
```

**Verification:**
- [ ] Each tool returns correct data format
- [ ] Errors return structured error response
- [ ] Backend API calls work

---

### 7.8: Conversation Orchestrator
**Duration:** 4-5 hours | **Dependencies:** 7.1-7.7

**Objective:** Main service that orchestrates the full AI conversation flow.

**Deliverables:**
- [ ] Conversation state management
- [ ] Message processing pipeline
- [ ] Tool call loop (LLM → Tools → LLM)
- [ ] Auth state tracking
- [ ] Handover detection
- [ ] Sensitive case detection
- [ ] Response formatting
- [ ] Confidence scoring

**Folder Structure:**
```
ai-engine/app/
├── services/
│   └── conversation_service.py  # Main orchestrator
├── schemas/
│   ├── chat.py                  # Request/Response schemas
│   └── conversation.py          # Conversation state
```

**Key Interface (from LLD):**
```python
class IConversationService(ABC):
    async def process_message(
        self,
        session_id: str,
        message: str,
        context: ConversationContext
    ) -> ConversationResponse

@dataclass
class ConversationContext:
    customer_id: Optional[str]
    is_authenticated: bool
    conversation_history: List[Message]
    channel: str  # WHATSAPP, WEB_CHAT

@dataclass
class ConversationResponse:
    response: str
    intent: Intent
    tools_called: List[ToolCall]
    requires_handover: bool
    handover_reason: Optional[str]
    is_sensitive: bool
    confidence: float
```

**Processing Flow:**
```
1. Receive message
2. Load conversation history
3. Build messages array (system + history + user)
4. Call LLM with tools
5. If tool_calls in response:
   a. Execute tools
   b. Append tool results
   c. Call LLM again
   d. Repeat until no more tool calls
6. Check for sensitive content
7. Check for handover triggers
8. Return response
```

**Verification:**
- [ ] Simple FAQ query works end-to-end
- [ ] Auth flow works (OTP → verify → fetch data)
- [ ] Multi-tool query works
- [ ] Handover triggers correctly

---

## Phase 4: Production Ready (Day 5-6)

### 7.9: Logging & Audit
**Duration:** 3-4 hours | **Dependencies:** 7.8

**Objective:** Comprehensive logging for audit and debugging.

**Deliverables:**
- [ ] AI decision logging model
- [ ] Log every LLM call (input/output)
- [ ] Log every tool call (name, params, result)
- [ ] Token usage tracking
- [ ] Session-level aggregation
- [ ] Structured log format for analysis

**Folder Structure:**
```
ai-engine/app/
├── services/
│   └── audit_service.py       # AI audit logging
├── models/
│   └── ai_log.py              # Log models
├── repositories/
│   └── ai_log_repository.py   # Log persistence
```

**Log Schema:**
```python
class AIConversationLog(Base):
    __tablename__ = "ai_conversation_logs"
    
    id = Column(UUID, primary_key=True)
    session_id = Column(String, index=True)
    conversation_id = Column(UUID, index=True)
    
    # Request
    customer_message = Column(Text)
    
    # LLM
    model_version = Column(String)
    prompt_version = Column(String)
    input_tokens = Column(Integer)
    output_tokens = Column(Integer)
    
    # Response
    ai_response = Column(Text)
    confidence = Column(Float)
    
    # Tools
    tools_called = Column(JSONB)  # [{name, params, result}]
    
    # Flags
    auth_state = Column(String)
    handover = Column(Boolean)
    handover_reason = Column(String)
    is_sensitive = Column(Boolean)
    
    created_at = Column(DateTime)
```

**Verification:**
- [ ] Every conversation logged
- [ ] Tool calls captured
- [ ] Token usage tracked

---

### 7.10: Testing & Error Handling
**Duration:** 4-5 hours | **Dependencies:** All above

**Objective:** Comprehensive testing and production-ready error handling.

**Deliverables:**
- [ ] Unit tests for each service
- [ ] Integration tests for tool execution
- [ ] Mock Synoriq client for testing
- [ ] Mock LLM for testing
- [ ] Error handling for all failure modes
- [ ] Graceful degradation (AI fails → handover)
- [ ] Rate limiting
- [ ] Circuit breaker for external services

**Test Structure:**
```
ai-engine/tests/
├── unit/
│   ├── test_llm_client.py
│   ├── test_rag_service.py
│   ├── test_tool_executor.py
│   └── test_conversation_service.py
├── integration/
│   ├── test_full_flow.py
│   └── test_tool_handlers.py
├── mocks/
│   ├── mock_llm.py
│   └── mock_synoriq.py
└── conftest.py
```

**Error Handling:**
```python
# Graceful degradation
class ConversationService:
    async def process_message(self, ...):
        try:
            # Normal AI flow
            response = await self._process_with_ai(...)
            return response
        except LLMError as e:
            # LLM failed - handover to human
            logger.error(f"LLM error: {e}")
            return ConversationResponse(
                response="I'm having trouble right now. Let me connect you to an agent.",
                requires_handover=True,
                handover_reason="AI_SERVICE_ERROR"
            )
        except SynoriqError as e:
            # Data fetch failed - inform and retry option
            return ConversationResponse(
                response="I couldn't fetch your account details. Please try again.",
                requires_handover=False
            )
```

**Verification:**
- [ ] >80% code coverage
- [ ] All error paths tested
- [ ] Integration tests pass

---

## API Endpoints (Final)

After all sub-modules complete:

```
POST /api/v1/chat              # Process message, get AI response
POST /api/v1/chat/classify     # Classify intent/category only
POST /api/v1/knowledge/search  # Direct knowledge search
POST /api/v1/knowledge/embed   # Embed new article
GET  /api/v1/health            # Health check with LLM status
GET  /api/v1/metrics           # Token usage, latency metrics
```

---

## Environment Variables (Complete)

```env
# App
APP_NAME=BNF-AI-Engine
APP_VERSION=1.0.0
DEBUG=true
HOST=0.0.0.0
PORT=8000

# AWS Bedrock
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=xxx
AWS_SECRET_ACCESS_KEY=xxx
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0

# LLM Settings
LLM_MAX_TOKENS=4096
LLM_TEMPERATURE=0.3
LLM_TIMEOUT_SECONDS=30

# Embedding
EMBEDDING_MODEL_ID=amazon.titan-embed-text-v1

# Database (pgvector)
DATABASE_URL=postgresql://user:pass@localhost:5432/bnf_helpdesk

# Redis (caching)
REDIS_URL=redis://localhost:6379/0

# Backend API
BACKEND_API_URL=http://localhost:3000/api/v1
BACKEND_API_KEY=xxx

# Synoriq
SYNORIQ_API_URL=https://api.synoriq.com
SYNORIQ_API_KEY=xxx
SYNORIQ_TIMEOUT_SECONDS=10

# Feature Flags
AI_ENABLED=true
RAG_ENABLED=true
```

---

## Progress Tracker

| Sub-Module | Status | Started | Completed | Notes |
|------------|--------|---------|-----------|-------|
| 7.1 Core Setup & LLM Client | Not Started | - | - | |
| 7.2 Configuration & Prompts | Not Started | - | - | |
| 7.3 RAG Pipeline | Not Started | - | - | |
| 7.4 Tool Definitions | Not Started | - | - | |
| 7.5 Tool Executor | Not Started | - | - | |
| 7.6 Synoriq Client | Not Started | - | - | |
| 7.7 Backend Integration Tools | Not Started | - | - | |
| 7.8 Conversation Orchestrator | Not Started | - | - | |
| 7.9 Logging & Audit | Not Started | - | - | |
| 7.10 Testing & Error Handling | Not Started | - | - | |

---

## Quick Start Prompts

When starting each sub-module, use these prompts:

### 7.1 Prompt:
```
AI Engine - Implement LLM Client:
- AWS Bedrock integration with boto3
- LangChain wrapper for Claude
- Basic chat completion (no tools)
- Token counting utility
- Retry logic and error handling

Reference: .claude/docs/implementation/07-ai-engine-roadmap.md (Section 7.1)
```

### 7.3 Prompt:
```
AI Engine - Implement RAG Pipeline:
- pgvector setup with SQLAlchemy
- Embedding generation (Bedrock Titan)
- Knowledge article model
- Similarity search with filtering
- Chunk management

Reference: .claude/docs/implementation/07-ai-engine-roadmap.md (Section 7.3)
```

*(Add more as needed)*

---

## Notes

1. **Each sub-module = focused session** - Don't try to do everything at once
2. **Test as you build** - Write tests alongside implementation
3. **Mock external services** - Don't depend on live Synoriq for development
4. **Follow existing patterns** - Backend already has clean architecture, mirror it
5. **Reference the design** - `03-ai-decision-flow.md` has all the tool specs and flows

---

*Document Version: 1.0*  
*Created: 2026-11-27*  
*Status: Ready for Implementation*
