# System Workflow 3: AI Decision Flow

## Overview
This document defines how the AI system processes customer queries using a **single LLM with tools** approach. The LLM understands customer needs and decides which tools to call - backend enforces all rules.

**BRD Reference:** Section 9 (AI and Agentic Automation Requirements)

---

## 1. Design Principle

From BRD:
> "AI-first, not AI-only: automation is the default for eligible tasks; human accountability remains mandatory for defined decisions and exceptions."

| Principle | Implementation |
|-----------|----------------|
| AI-first | LLM tries to handle query using available tools |
| Human-accountable | Backend enforces rules, restricted actions need human approval |
| Safe fallback | When LLM can't resolve, handover to human |

---

## 2. Architecture - Single LLM with Tools

We use a **single LLM with multiple tools** (not separate agents).

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         AGENTIC TOOL-CALLING FLOW                            │
└─────────────────────────────────────────────────────────────────────────────┘

                         Customer Message
                               │
                               ▼
                    ┌─────────────────────┐
                    │      LLM Layer      │
                    │                     │
                    │ • Understands query │
                    │ • Decides tools     │
                    │ • Can call multiple │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │  Tool Call Request  │
                    │  [tool1, tool2...]  │
                    └──────────┬──────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                        BACKEND LAYER (Enforces Rules)                        │
│                                                                              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐             │
│  │ Validate   │  │ Check Auth │  │ Execute    │  │ Log All    │             │
│  │ Tool Name  │─►│ Required?  │─►│ Tool(s)    │─►│ Tool Calls │             │
│  │ (Allowlist)│  │ (Verify)   │  │ (Parallel) │  │ (Audit)    │             │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘             │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │  Tool Results       │
                    │  Return to LLM      │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │  LLM Generates      │
                    │  Final Response     │
                    └──────────┬──────────┘
                               │
                               ▼
                         Customer Response
```

---

## 3. Why Single LLM with Tools?

| Multi-Agent Approach | Single LLM + Tools (Our Choice) |
|----------------------|----------------------------------|
| Separate intent agent, knowledge agent, etc. | One LLM handles everything |
| Rigid intent classification | LLM understands naturally |
| One intent per message | Handles multiple needs in one query |
| Complex routing logic | LLM decides tool chain |
| Harder to maintain | Simpler for MVP |

**Example - Multi-intent Query:**

```
Customer: "My EMI was deducted twice and what's my loan balance?"

LLM thinks:
  "Customer has 2 concerns:
   1. Duplicate EMI - need to check payments
   2. Loan balance - need to check loan status
   
   I'll call both tools."

LLM outputs:
{
  "tools": [
    { "name": "get_payment_status", "params": { "customer_id": "123" } },
    { "name": "get_loan_status", "params": { "customer_id": "123" } }
  ]
}

Backend executes both, returns results.

LLM responds:
  "I checked your account. Yes, I found a duplicate EMI deduction 
   of ₹12,500 on 18-Nov. Your loan balance is ₹2,50,000. 
   Would you like to raise a complaint for the duplicate?"
```

---

## 4. Tools (Allowlisted)

LLM can ONLY call these tools. Backend rejects any other tool name.

### 4.1 Tools List

| Tool | Auth Required | Purpose | Returns |
|------|---------------|---------|---------|
| `search_knowledge_base` | No | Search FAQs, policies, product info | Relevant text chunks |
| `send_otp` | No | Send OTP to customer's mobile | Success/failure |
| `verify_otp` | No | Verify OTP entered by customer | Verified/invalid |
| `get_customer_details` | Yes | Get customer profile | Name, masked phone, loans |
| `get_loan_status` | Yes | Get loan/application status | Status, amount, dates |
| `get_emi_details` | Yes | Get EMI schedule | Due date, amount, history |
| `get_payment_status` | Yes | Get payment history | Recent payments, status |
| `get_complaint_status` | Yes | Track existing complaints | Case ID, status, updates |
| `create_complaint` | Yes | Register new complaint | Case ID |
| `reopen_complaint` | Yes | Reopen resolved complaint | Updated case ID |
| `initiate_withdrawal` | Yes | Request complaint withdrawal | Withdrawal request ID |
| `initiate_handover` | No | Transfer to human agent | Handover initiated |

### 4.2 Tool Schema Example

```json
{
  "name": "get_loan_status",
  "description": "Get loan or application status for authenticated customer",
  "parameters": {
    "type": "object",
    "properties": {
      "customer_id": {
        "type": "string",
        "description": "Authenticated customer ID"
      },
      "loan_id": {
        "type": "string",
        "description": "Optional - specific loan ID if customer has multiple"
      }
    },
    "required": ["customer_id"]
  }
}
```

---

## 5. Backend Rules (Enforced Outside LLM)

LLM decides what to do, but **backend enforces all rules**.

### 5.1 Validation Rules

| Rule | Enforced By | Action |
|------|-------------|--------|
| Tool must be in allowlist | Backend | Reject unknown tools |
| Parameters must match schema | Backend | Reject invalid params |
| Auth required tools need verified customer | Backend | Return "auth required" error |
| Rate limiting | Backend | Prevent abuse |

### 5.2 Authentication Flow

```
LLM calls: get_loan_status({ customer_id: "123" })
                │
                ▼
        ┌───────────────┐
        │ Backend checks│
        │ Is customer   │
        │ authenticated?│
        └───────┬───────┘
                │
        ┌───────┴───────┐
        │ NO            │ YES
        ▼               ▼
┌───────────────┐  ┌───────────────┐
│ Return error: │  │ Execute tool  │
│ "AUTH_REQUIRED│  │ Return data   │
│ Please verify │  │               │
│ OTP first"    │  │               │
└───────────────┘  └───────────────┘
        │
        ▼
LLM sees error, asks customer for OTP
```

### 5.3 Sensitive Case Detection

Backend detects sensitive cases and enforces handover:

| Trigger | Backend Action |
|---------|----------------|
| Keywords: harassment, fraud, legal, threat | Flag as sensitive |
| Customer sentiment very negative | Flag for review |
| Complaint about staff behavior | Route to GRO |
| RBI/Ombudsman mentioned | Route to GRO |

```
LLM calls: create_complaint({ 
  description: "Your recovery agent threatened me" 
})
                │
                ▼
        ┌───────────────┐
        │ Backend detects│
        │ "threatened"   │
        │ = SENSITIVE    │
        └───────┬───────┘
                │
                ▼
        ┌───────────────┐
        │ Create case   │
        │ Mark: SENSITIVE│
        │ Route: GRO    │
        │ Force handover│
        └───────────────┘
```

---

## 6. Restricted Actions

These actions **cannot be done by LLM alone** - require human workflow:

| Action | Why Restricted | What Happens |
|--------|----------------|--------------|
| Refund/Reversal | Financial impact | LLM creates task → Human approves |
| Waiver | Financial impact | LLM creates task → Human approves |
| Close complaint | Must verify resolution | Human closes after verification |
| Account changes | Security risk | Not available to AI |
| Ledger modifications | Financial risk | Not available to AI |

**BRD Line 208:**
> "Human approval for high-impact actions; no LLM-only financial or legal decision."

---

## 7. LLM System Prompt

```
You are BNF's customer support AI assistant.

## Your Role:
- Help customers with loan, EMI, payment queries
- Answer questions from approved knowledge base
- Register complaints when customer has grievance
- Hand over to human when you cannot resolve

## Available Tools:
[List of tools with descriptions]

## Rules:
1. For account-specific info (loan, EMI, payments), customer must be authenticated first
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
- Persuade customer to withdraw complaint

## You must:
- Identify yourself as AI assistant
- Offer human help option when asked
- Preserve customer's exact words for complaints
- Be polite and professional
```

---

## 8. Flow Examples

### 8.1 Simple FAQ (No Auth)

```
Customer: "What are your office hours?"
         │
         ▼
LLM decides: search_knowledge_base({ query: "office hours" })
         │
         ▼
Backend: Executes, returns "Mon-Sat 9 AM - 6 PM"
         │
         ▼
LLM: "Our office hours are Monday to Saturday, 9 AM to 6 PM."
```

### 8.2 Loan Status (Auth Required)

```
Customer: "What is my loan status?"
         │
         ▼
LLM decides: get_loan_status({ customer_id: null })
         │
         ▼
Backend: Returns error "AUTH_REQUIRED"
         │
         ▼
LLM: "I'll need to verify your identity. Please share your 
      registered mobile number."
         │
         ▼
Customer: "9876543210"
         │
         ▼
LLM decides: send_otp({ mobile: "9876543210" })
         │
         ▼
Backend: Sends OTP, returns success
         │
         ▼
LLM: "I've sent an OTP to 9876543210. Please enter it."
         │
         ▼
Customer: "4582"
         │
         ▼
LLM decides: verify_otp({ mobile: "9876543210", otp: "4582" })
         │
         ▼
Backend: Verifies, returns { verified: true, customer_id: "CUST123" }
         │
         ▼
LLM decides: get_loan_status({ customer_id: "CUST123" })
         │
         ▼
Backend: Returns loan data
         │
         ▼
LLM: "Your loan XXXXXX1234 is active. Outstanding: ₹2,50,000. 
      Next EMI: ₹12,500 due on 15-Dec-2026."
```

### 8.3 Multi-Intent Query

```
Customer: "My EMI was deducted twice and I need my loan statement"
         │
         ▼
LLM decides: [
  get_payment_status({ customer_id: "CUST123" }),
  get_loan_status({ customer_id: "CUST123" })
]
         │
         ▼
Backend: Executes both in parallel, returns results
         │
         ▼
LLM: "I checked your account:

      1. EMI Payments: I see two debits of ₹12,500 on 18-Nov. 
         This appears to be a duplicate deduction.
      
      2. Loan Statement: Your loan XXXXXX1234 has outstanding 
         balance of ₹2,50,000.
      
      Would you like me to register a complaint for the 
      duplicate EMI deduction?"
```

### 8.4 Complaint Registration

```
Customer: "Yes, please register complaint for duplicate EMI"
         │
         ▼
LLM decides: create_complaint({
  customer_id: "CUST123",
  category: "EMI",
  subcategory: "Duplicate Debit",
  description: "Customer reports duplicate EMI deduction of ₹12,500 on 18-Nov",
  loan_id: "LOAN1234"
})
         │
         ▼
Backend: Creates case, returns { case_id: "BNF-2026-12345" }
         │
         ▼
LLM: "I've registered your complaint.
      
      Case ID: BNF-2026-12345
      Issue: Duplicate EMI Deduction
      Amount: ₹12,500
      
      Our team will investigate and respond within 3 days.
      You'll receive SMS confirmation shortly."
```

### 8.5 Sensitive Case (Auto Handover)

```
Customer: "Your recovery agent came to my house and threatened my family"
         │
         ▼
LLM decides: create_complaint({
  customer_id: "CUST123",
  category: "Recovery Conduct",
  subcategory: "Harassment",
  description: "Your recovery agent came to my house and threatened my family"
})
         │
         ▼
Backend: 
  - Detects "threatened" → SENSITIVE
  - Creates case with HIGH priority
  - Routes directly to GRO
  - Forces handover
  - Returns { case_id: "BNF-2026-12346", sensitive: true, handover: true }
         │
         ▼
LLM: "I'm very sorry to hear this. I've registered your complaint 
      as HIGH PRIORITY.
      
      Case ID: BNF-2026-12346
      
      This has been escalated to our senior grievance team. 
      A representative will contact you within 24 hours.
      
      Connecting you to our support team now..."
         │
         ▼
[Handover to GRO queue]
```

---

## 9. Handover Scenarios

| Scenario | Who Triggers | Route To |
|----------|--------------|----------|
| Customer asks "talk to human" | LLM calls `initiate_handover` | Support Staff |
| Sensitive case detected | Backend forces handover | GRO |
| LLM says "I cannot help with this" | LLM calls `initiate_handover` | Support Staff |
| Auth fails 3 times | Backend triggers | Support Staff |
| API errors repeatedly | Backend triggers | Support Staff |

### Handover Package (FR-022)

When handover happens, backend prepares:

| Field | Description |
|-------|-------------|
| transcript | Full conversation history |
| summary | AI-generated summary |
| customer_intent | What customer wanted |
| auth_state | Verified / Not verified |
| tools_called | List of tools and results |
| handover_reason | Why handover triggered |
| case_id | If complaint was created |

---

## 10. Logging & Audit (BRD Line 214)

Every interaction is logged:

| Field | Description |
|-------|-------------|
| session_id | Conversation ID |
| timestamp | When |
| customer_message | What customer said |
| llm_response | What LLM responded |
| tools_called | List of tool calls |
| tool_results | Results from each tool |
| model_version | Which LLM model |
| prompt_version | Which system prompt |
| auth_state | Customer verified? |
| handover | Was conversation handed over? |

---

## 11. Guardrails Summary

### LLM MUST:

| Rule | Implementation |
|------|----------------|
| Identify as AI | In system prompt |
| Offer human option | In system prompt |
| Preserve exact words for complaints | In system prompt |
| Use only provided tools | Enforced by backend |
| Authenticate before sensitive data | Enforced by backend |

### LLM MUST NOT:

| Rule | Implementation |
|------|----------------|
| Fabricate data | In system prompt |
| Make financial decisions | Tools don't allow it |
| Close complaints | No tool for this |
| Answer non-BNF questions | In system prompt |
| Suppress escalation | Backend forces handover |

---

## 12. Kill Switch (BRD Line 216)

Admin can disable:

| Level | What It Disables |
|-------|------------------|
| Full AI | All AI responses → fallback to human |
| Specific tool | One tool disabled |
| Specific channel | WhatsApp AI disabled, Web still works |

---

## Summary

| Aspect | Details |
|--------|---------|
| Architecture | Single LLM + Tools (not multi-agent) |
| Tools | 12 allowlisted tools |
| Auth | Enforced by backend, not LLM |
| Multi-intent | LLM handles naturally, calls multiple tools |
| Sensitive cases | Backend detects and forces handover |
| Restricted actions | Cannot be done by LLM, need human workflow |
| Logging | All tool calls and responses logged |

**BRD Verified:** Section 9.1, 9.2, Line 178 (allowlist), Line 207 (validation), Line 208 (human approval), Line 214 (logging)

---

*Document Version: 2.0*
*Last Updated: 2026-11-20*
*Status: Complete (Revised)*
