# Customer Journey - MVP

## Overview
This document describes the end-to-end journey of a Customer interacting with BNF's AI-first customer service platform via WhatsApp or Web Chat.

---

## 1. Entry Points

| Channel | How Customer Reaches |
|---------|---------------------|
| WhatsApp | Messages BNF's WhatsApp Business number |
| Web Chat | Clicks chat widget on BNF website |

---

## 2. Language Handling

**Approach:** Multilingual AI (Auto-detect)

- AI automatically detects customer's language from their message
- AI responds in the same language
- No "Select language" prompt needed
- Supported: All languages (model handles)
- Critical data (EMI, dates, amounts): Show in customer's language + English

**Example:**
```
Customer (Hindi): "Mera EMI kab hai?"
AI (Hindi + English): 
  "Aapka agla EMI: 15-Dec-2026, ₹12,500
   (Next EMI: 15-Dec-2026, ₹12,500)"
```

---

## 3. Initial Greeting

**Approach:** Free text with light guidance (not rigid menu)

```
AI: "Welcome to BNF Support! How can I help you today?

You can ask me about:
- Loan or application status
- EMI and payment details
- Raise a complaint
- Or anything else!"

Customer: [types freely]
```

- Customer types in natural language
- AI detects intent from message
- No "Press 1, Press 2" menus

---

## 4. Customer Intents (MVP)

| # | Intent | Auth Required? |
|---|--------|----------------|
| 1 | General FAQ | No |
| 2 | Loan/Application Status | Yes |
| 3 | EMI/Payment Info | Yes |
| 4 | Raise Complaint | Yes |
| 5 | Track Complaint | Yes |

---

## 5. AI Guardrails - Stay in Scope

AI should ONLY answer questions related to:
- BNF products (loans, services)
- Customer's account
- Policies, charges, processes
- Complaints, support

AI should NOT answer:
- General knowledge ("What is Docker?")
- Unrelated topics ("Who won IPL?")
- Other company info

**Out-of-scope response:**
```
AI: "I'm BNF's customer support assistant. I can help you with 
     loan information, EMI details, or any complaints.
     
     How can I assist you with your BNF account?"
```

---

## 6. Authentication Flow

Required for: Loan Status, EMI Info, Raise Complaint, Track Complaint

**OTP Settings (Hardcoded):**
| Setting | Value |
|---------|-------|
| OTP attempts | 3 |
| OTP expiry | 5 minutes |
| Cooldown after 3 fails | 30 minutes |

**Flow:**
```
Customer: "What is my EMI date?"
    │
    ▼
AI: "Please share your registered mobile number"
    │
    ▼
Customer: "9876543210"
    │
    ▼
AI: Sends OTP to 9876543210
AI: "I've sent an OTP to your number. Please enter it."
    │
    ▼
Customer: "4582"
    │
    ▼
OTP correct? 
    ├── YES → Customer verified ✓ → Proceed with request
    └── NO → "Invalid OTP. Please try again." (Max 3 attempts)
```

---

## 7. Intent Flows

### 7.1 General FAQ (No Auth)

**Example:** "What documents are needed for business loan?"

```
Customer question
    │
    ▼
Related to BNF? 
    │
    ├── NO → "I can only help with BNF services..." 
    │         (No handover, just redirect)
    │
    └── YES
          │
          ▼
    Search Knowledge Base (RAG)
          │
          ▼
    Answer found?
          │
          ├── YES → Respond with answer
          │
          └── NO → "I don't have this information right now.
                     You can visit bnf.com or call 1800-XXX-XXXX"
                    (No handover for basic FAQ miss)
```

**Note:** Human handover NOT triggered for basic FAQ misses or out-of-scope questions.

---

### 7.2 Loan/Application Status (Auth Required)

**Example:** "What is my loan application status?"

```
Customer: "What is my loan status?"
    │
    ▼
Auth complete ✓
    │
    ▼
LLM calls tool: get_loan_status(customer_id)
    │
    ▼
Backend hits LOS API
    │
    ▼
Customer has multiple loans?
    │
    ├── NO (1 loan) → Show status directly
    │
    └── YES (multiple) → Ask "Which loan?"
                          Show masked list: "Loan ****1234 - Business Loan"
    │
    ▼
Show: Application ID, Product type, Status, Branch, Next steps
    │
    ▼
AI: "Anything else I can help with?"
```

---

### 7.3 EMI/Loan Info (Auth Required)

**Example:** "When is my next EMI due?"

```
Customer: "When is my next EMI?"
    │
    ▼
Auth complete ✓
    │
    ▼
LLM calls tool: get_emi_details(customer_id)
    │
    ▼
Backend hits LMS API
    │
    ▼
If multiple loans → Ask which one
    │
    ▼
Show: Next EMI date, Amount, Outstanding balance
    │
    ▼
AI: "Anything else I can help with?"
```

---

### 7.4 Raise Complaint (Auth Required)

**Example:** "You deducted my EMI twice!"

#### Normal Complaint Flow:
```
Customer: "You deducted my EMI twice this month!"
    │
    ▼
Auth complete ✓
    │
    ▼
AI detects: Complaint intent
    │
    ▼
AI asks clarifying questions (if needed):
  - "Which loan account?"
  - "When did this happen?"
  - "What amount?"
    │
    ▼
AI collects all details
    │
    ▼
LLM calls tool: create_complaint({
  customer_id,
  category: "EMI",
  subcategory: "Duplicate Debit",
  description: <customer's exact words - not paraphrased>,
  loan_id,
  date,
  amount
})
    │
    ▼
Backend:
  - Creates case in system
  - Generates Case ID
  - Assigns to Support Staff queue
  - Triggers SMS/Email acknowledgement
    │
    ▼
AI: "I've registered your complaint.
     Case ID: BNF-2026-12345
     Date: 19-Nov-2026
     
     Our team will investigate and respond within 7 days.
     You'll receive updates on this number."
```

#### Sensitive Complaint Flow (Harassment/Fraud/Legal):
```
Customer: "Your recovery agent threatened me!"
    │
    ▼
AI detects: Complaint + SENSITIVE (harassment)
    │
    ▼
AI: "I'm very sorry to hear this. I'm registering this 
     as a formal complaint right away."
    │
    ▼
AI captures (minimal questions):
  - Customer's exact words (preserved as-is)
  - Marks: Sensitive, High Priority
  - Category: Recovery Conduct / Harassment
    │
    ▼
Backend:
  - Creates case
  - Routes DIRECTLY to GRO queue (bypasses Support Staff)
  - SMS/Email acknowledgement
    │
    ▼
AI: "Your complaint is registered.
     Case ID: BNF-2026-12345
     
     This is marked as high priority and has been 
     escalated to our senior grievance team.
     
     Someone will contact you within 24 hours."
```

#### Key Rules for Complaints (from BRD):
| Rule | Description |
|------|-------------|
| Detect implied complaints | "This is frustrating!" = potential complaint |
| Preserve exact words | Never paraphrase customer's allegations |
| Auto-route sensitive | Harassment, fraud, legal → GRO directly |
| Don't persuade withdrawal | Never ask "Are you sure you want to complain?" |
| Acknowledge immediately | SMS + Email with Case ID, date, channel |
| Close only with confirmation | Cannot auto-close complaints |

---

### 7.5 Track Complaint (Auth Required)

**Example:** "What's the status of my complaint?"

```
Customer: "What happened to my complaint?"
    │
    ▼
Auth complete ✓
    │
    ▼
LLM calls tool: get_complaint_status(customer_id)
    │
    ▼
Backend fetches all complaints for customer
    │
    ▼
How many complaints?
    │
    ├── ZERO → "You don't have any active complaints."
    │
    ├── ONE → Show status directly
    │
    └── MULTIPLE → "Which complaint do you want to check?"
                    Show list:
                    1. BNF-2026-12345 (Duplicate EMI) - In Progress
                    2. BNF-2026-12300 (Charges) - Resolved
    │
    ▼
Show:
  - Case ID
  - Status (In Progress / Resolved / etc.)
  - Category
  - Created date
  - Last update date
  - Expected resolution date
  - Resolution details (if resolved)

Do NOT show:
  - Internal notes
  - Investigation details
  - Staff names
  - Internal communications
```

**Example Response:**
```
AI: "Here's the status of your complaint:

Case ID: BNF-2026-12345
Issue: Duplicate EMI Debit
Status: In Progress
Created: 15-Nov-2026
Last Update: 18-Nov-2026

Our team is investigating with the payment department.
Expected resolution: Within 3 days.

Is there anything else you'd like to know?"
```

---

### 7.6 Reopen Complaint (Auth Required)

**When:** Customer is not satisfied with resolution OR has new evidence

**Example:** "I'm not satisfied with the resolution"

```
Customer: "I'm not satisfied with the resolution of my complaint"
    │
    ▼
Auth complete ✓
    │
    ▼
LLM detects: Reopen intent
    │
    ▼
LLM calls tool: get_complaint_status(customer_id)
    │
    ▼
Find resolved/closed complaints
    │
    ▼
Any resolved complaints exist?
    │
    ├── NO → "You don't have any resolved complaints to reopen.
    │          Would you like to raise a new complaint?"
    │
    └── YES → Show list of resolved complaints
              "Which complaint would you like to reopen?"
              1. BNF-2026-12345 (Duplicate EMI) - Resolved on 18-Nov
    │
    ▼
Customer selects complaint
    │
    ▼
AI: "I understand you're not satisfied with the resolution.
     Could you please tell me:
     - What is your concern with the resolution?
     - Do you have any new information to add?"
    │
    ▼
Customer explains reason
    │
    ▼
LLM calls tool: reopen_complaint({
  case_id: "BNF-2026-12345",
  reason: <customer's exact words>,
  has_new_evidence: true/false
})
    │
    ▼
Backend:
  - Changes status: Resolved → Reopened
  - Links to original complaint (preserves history)
  - Assigns to queue (may escalate to senior)
  - Triggers notification to original handler
  - SMS/Email acknowledgement to customer
    │
    ▼
AI: "Your complaint has been reopened.
     Case ID: BNF-2026-12345
     
     Your concerns have been noted and our team will 
     review this again. You'll receive an update within 5 days.
     
     Is there anything else I can help with?"
```

**Key Rules (from BRD):**
| Rule | Description |
|------|-------------|
| Preserve history | Original complaint date, all previous notes kept |
| Capture reason | Why customer is dissatisfied |
| May escalate | Reopened complaints may go to senior/GRO |
| New SLA starts | Resolution SLA restarts from reopen date |
| Don't force closure | Never pressure customer to accept resolution |

---

### 7.7 Withdraw Complaint (Auth Required)

**When:** Customer wants to cancel/withdraw their complaint

**Example:** "I want to withdraw my complaint"

**Important:** Customer initiates, but Support Staff must approve before closure.

```
Customer: "I want to withdraw my complaint"
    │
    ▼
Auth complete ✓
    │
    ▼
LLM detects: Withdraw intent
    │
    ▼
LLM calls tool: get_complaint_status(customer_id)
    │
    ▼
Find active complaints (New/In Progress/Assigned)
    │
    ▼
Any active complaints exist?
    │
    ├── NO → "You don't have any active complaints.
    │          Is there something else I can help with?"
    │
    └── YES → Show list of active complaints
              "Which complaint would you like to withdraw?"
    │
    ▼
Customer selects complaint
    │
    ▼
AI: "Before I process this, may I know the reason for withdrawing?
     1. Issue resolved on its own
     2. Raised by mistake
     3. Other reason"
    │
    ▼
Customer provides reason
    │
    ▼
AI: "Are you sure you want to withdraw complaint BNF-2026-12345?
     Please confirm by typing YES."
    │
    ▼
Customer: "YES"
    │
    ▼
LLM calls tool: initiate_withdrawal({
  case_id: "BNF-2026-12345",
  reason: <customer's reason>
})
    │
    ▼
Backend:
  - Changes status: Current → "Withdrawal Requested"
  - Records reason, timestamp, channel
  - Assigns to Support Staff for review
  - Does NOT close yet (needs approval)
    │
    ▼
AI: "Your withdrawal request has been submitted.
     Case ID: BNF-2026-12345
     
     Our team will review and confirm the withdrawal 
     within 24-48 hours.
     
     Is there anything else I can help with?"
```

**Approval Flow (Support Staff side):**
```
Support Staff sees: Case in "Withdrawal Requested" status
    │
    ▼
Reviews:
  - Customer's reason
  - Complaint type (sensitive?)
  - Any red flags?
    │
    ▼
Decision:
    ├── APPROVE → Status: "Withdrawn", Customer notified via SMS
    │
    └── REJECT (rare) → Status back to "In Progress"
                         Contact customer to clarify
                         (e.g., suspected pressure to withdraw)
```

**Status Flow:**
```
In Progress → Withdrawal Requested → Withdrawn (approved)
                      │
                      └── Back to In Progress (if rejected)
```

**Key Rules (from BRD):**
| Rule | Description |
|------|-------------|
| Record request | Log withdrawal with reason and timestamp |
| Don't erase | History preserved, status = Withdrawn |
| Require confirmation | Customer must confirm (prevent accidental) |
| Needs approval | Support Staff (or GRO for sensitive) must approve |
| AI never suggests | AI should never say "Would you like to withdraw?" |

**Who Approves:**
| Complaint Type | Approver |
|----------------|----------|
| Normal complaint | Support Staff |
| Sensitive (harassment, fraud) | GRO |

---

## 8. Feedback System

### 8.1 Message-Level Feedback (Per AI Response)

Every AI message shows thumbs up/down for feedback.

**On Web (Popup):**
```
┌─────────────────────────────────────────┐
│ AI: Your next EMI is ₹12,500 due on    │
│     15-Dec-2026.                        │
│                                         │
│                          [👍]  [👎]     │
└─────────────────────────────────────────┘
```

If 👎 clicked → Popup:
```
┌─────────────────────────────────────┐
│ What went wrong?                    │
│                                     │
│ ○ Incorrect information             │
│ ○ Didn't answer my question         │
│ ○ Confusing response                │
│ ○ Other: [____________]             │
│                                     │
│            [Submit]  [Cancel]       │
└─────────────────────────────────────┘
```

**On WhatsApp (Message-based, no popup):**
```
Customer clicks 👎 (or types "wrong answer")
    │
    ▼
AI: "Sorry about that. Please tell me what went wrong:
     1. Wrong information
     2. Didn't understand me
     3. Confusing answer
     4. Other - please type your reason"
    │
    ▼
Customer replies with reason
    │
    ▼
Store feedback
    │
    ▼
AI: "Thanks for the feedback! Let me try to help better..."
```

**Data Stored (Schema):**
| Field | Description |
|-------|-------------|
| feedback_id | Unique ID |
| session_id | Conversation ID |
| message_id | Which AI message |
| channel | WhatsApp / Web |
| customer_query | What customer asked |
| llm_response | What AI replied |
| feedback_type | positive / negative |
| user_reason | Why thumbs down (if negative) |
| timestamp | When feedback given |
| status | new / reviewed / added_to_golden / ignored |
| reviewer_notes | Developer/Agent notes after review |

**Purpose:**
| Use | How |
|-----|-----|
| Debug RAG | See which queries return wrong docs |
| Debug LLM | See where LLM hallucinates |
| Golden Dataset | Add good query-response pairs for testing |
| Quality Score | Track % negative feedback over time |

---

### 8.2 Case-Level Feedback (CSAT - After Resolution)

**When:** After complaint is resolved and communicated to customer

```
[Complaint resolved, customer notified]
    │
    ▼
AI: "Your complaint BNF-2026-12345 has been resolved.
     
     Resolution: Duplicate EMI of ₹12,500 has been 
     reversed to your account.
     
     Are you satisfied with this resolution?
     1. Yes, satisfied
     2. No, not satisfied"
    │
    ▼
Customer response:
    │
    ├── "Yes" / Satisfied
    │       │
    │       ▼
    │   AI: "Great! How would you rate your experience?
    │        1 - Poor | 2 - Fair | 3 - Good | 4 - Excellent
    │        (Or type SKIP to skip rating)"
    │       │
    │       ▼
    │   Customer rates or skips
    │       │
    │       ▼
    │   AI: "Thank you for your feedback!"
    │   Status: Resolved → Closed
    │
    └── "No" / Not satisfied
            │
            ▼
        AI: "I'm sorry to hear that. Would you like to:
             1. Reopen this complaint
             2. Speak with a senior officer
             3. Close anyway"
            │
            ▼
        Customer chooses:
            ├── Reopen → [Reopen flow]
            ├── Senior officer → [Handover to GRO]
            └── Close anyway → Record dissatisfaction, close case
```

**Key Rules (from BRD):**
| Rule | Description |
|------|-------------|
| Optional | Customer can skip feedback |
| Not a blocker | Case can close even without feedback |
| Record dissatisfaction | If not satisfied, capture and flag |
| Offer options | Reopen or escalate if unhappy |

---

## 9. Human Handover Triggers

**Handover TO Support Staff / GRO when:**
| Trigger | Route To |
|---------|----------|
| Customer asks for human | Support Staff |
| Complaint needs investigation | Support Staff |
| Sensitive complaint (harassment, fraud) | GRO directly |
| Customer is angry/upset | Support Staff |
| AI confidence low on important matter | Support Staff |
| Financial action needed (refund, waiver) | Support Staff |

**NO handover for:**
- Out-of-scope questions (just decline politely)
- Simple FAQ not in knowledge base (provide alternate contact)

**Handover includes:**
- Full conversation transcript
- Customer intent summary
- Authentication status
- Data fetched so far
- Actions attempted
- Reason for handover

---

## 10. Tools Available to LLM

| Tool | Purpose | Backend Calls |
|------|---------|---------------|
| `search_knowledge_base` | Search FAQs | RAG / Vector DB |
| `get_loan_status` | Fetch loan/application status | LOS API |
| `get_emi_details` | Fetch EMI schedule, due dates | LMS API |
| `create_complaint` | Register new complaint | Internal Case API |
| `get_complaint_status` | Check complaint status | Internal Case API |
| `reopen_complaint` | Reopen resolved complaint | Internal Case API |
| `initiate_withdrawal` | Request complaint withdrawal | Internal Case API |
| `initiate_handover` | Transfer to human agent | Internal Routing |
| `submit_feedback` | Store message-level feedback | Internal Feedback API |

---

## 11. Session Continuity

- Once authenticated, session remains valid for the conversation
- If customer returns on same channel within 24 hours, may not need re-auth (configurable)
- Conversation history preserved across the session

---

## 12. End of Conversation

After resolving customer's query:
```
AI: "Is there anything else I can help you with?"
    │
    ├── Customer has more questions → Continue
    │
    └── Customer says no / bye
          │
          ▼
AI: "Thank you for contacting BNF! Have a great day.
     
     If you need help later, just message us anytime."
```

---

## Summary - Customer Journey Scenarios

| # | Scenario | Auth | Section |
|---|----------|------|---------|
| 1 | General FAQ | No | 7.1 |
| 2 | Loan/Application Status | Yes | 7.2 |
| 3 | EMI/Payment Info | Yes | 7.3 |
| 4 | Raise Complaint | Yes | 7.4 |
| 5 | Track Complaint | Yes | 7.5 |
| 6 | Reopen Complaint | Yes | 7.6 |
| 7 | Withdraw Complaint | Yes | 7.7 |
| 8 | Message Feedback (👍👎) | No | 8.1 |
| 9 | Case Feedback (CSAT) | Yes | 8.2 |

---

## 13. Visual Workflow Diagrams

### Diagram 1: Overall Customer Journey

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                           CUSTOMER JOURNEY - HIGH LEVEL                                  │
└─────────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────┐        ┌─────────┐
    │WhatsApp │        │Web Chat │
    └────┬────┘        └────┬────┘
         │                  │
         └────────┬─────────┘
                  │
                  ▼
         ┌────────────────┐
         │  AI Assistant  │
         │   (Welcome)    │
         └───────┬────────┘
                 │
                 ▼
         ┌────────────────┐
         │ Detect Intent  │
         └───────┬────────┘
                 │
    ┌────────────┼────────────┬──────────────┬──────────────┐
    │            │            │              │              │
    ▼            ▼            ▼              ▼              ▼
┌───────┐  ┌──────────┐  ┌─────────┐  ┌───────────┐  ┌───────────┐
│  FAQ  │  │Loan/EMI  │  │Complaint│  │  Track/   │  │  Human    │
│(No Auth)│ │Status    │  │Register │  │Reopen/    │  │  Request  │
└───┬───┘  └────┬─────┘  └────┬────┘  │Withdraw   │  └─────┬─────┘
    │           │             │       └─────┬─────┘        │
    │           │             │             │              │
    │           └──────┬──────┴─────────────┘              │
    │                  │                                   │
    │                  ▼                                   │
    │         ┌────────────────┐                           │
    │         │  OTP Auth      │                           │
    │         │  Required      │                           │
    │         └───────┬────────┘                           │
    │                 │                                    │
    │                 ▼                                    │
    │         ┌────────────────┐                           │
    │         │ Process Request│                           │
    │         └───────┬────────┘                           │
    │                 │                                    │
    └────────┬────────┘                                    │
             │                                             │
             ▼                                             ▼
    ┌────────────────┐                           ┌────────────────┐
    │   AI Handles   │                           │ Human Handover │
    │   Response     │                           │ to Support     │
    └───────┬────────┘                           └────────────────┘
            │
            ▼
    ┌────────────────┐
    │  Feedback      │
    │  (👍 / 👎)    │
    └───────┬────────┘
            │
            ▼
    ┌────────────────┐
    │  End / More    │
    │   Questions?   │
    └────────────────┘
```

---

### Diagram 2: Authentication Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    OTP AUTHENTICATION FLOW                           │
└─────────────────────────────────────────────────────────────────────┘

         Customer Request (Loan/EMI/Complaint)
                        │
                        ▼
              ┌─────────────────┐
              │ "Enter mobile   │
              │  number"        │
              └────────┬────────┘
                       │
                       ▼
              ┌─────────────────┐
              │ Customer enters │
              │ 9876543210      │
              └────────┬────────┘
                       │
                       ▼
              ┌─────────────────┐
              │ System sends    │
              │ OTP to mobile   │
              └────────┬────────┘
                       │
                       ▼
              ┌─────────────────┐
              │ "Enter OTP"     │
              └────────┬────────┘
                       │
                       ▼
              ┌─────────────────┐
              │ Verify OTP      │
              └────────┬────────┘
                       │
         ┌─────────────┼─────────────┐
         │             │             │
         ▼             ▼             ▼
    ┌─────────┐  ┌───────────┐  ┌───────────────┐
    │ VALID   │  │ INVALID   │  │ 3 FAILURES    │
    │ ✓       │  │ (Retry)   │  │ (30min block) │
    └────┬────┘  └─────┬─────┘  └───────────────┘
         │             │
         │             └──► Back to "Enter OTP"
         │                  (Max 3 attempts)
         ▼
    ┌─────────────────┐
    │ Customer        │
    │ VERIFIED ✓      │
    └────────┬────────┘
             │
             ▼
    ┌─────────────────┐
    │ Proceed with    │
    │ Request         │
    └─────────────────┘
```

---

### Diagram 3: Complaint Lifecycle (Customer View)

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                         COMPLAINT LIFECYCLE - CUSTOMER VIEW                          │
└─────────────────────────────────────────────────────────────────────────────────────┘

                    ┌──────────────────────────────────────────┐
                    │           RAISE COMPLAINT                │
                    │      "My EMI was deducted twice"         │
                    └─────────────────┬────────────────────────┘
                                      │
                         ┌────────────┴────────────┐
                         │                         │
                         ▼                         ▼
                  ┌─────────────┐          ┌─────────────────┐
                  │   NORMAL    │          │   SENSITIVE     │
                  │ (EMI issue) │          │ (Harassment)    │
                  └──────┬──────┘          └────────┬────────┘
                         │                          │
                         ▼                          ▼
                  ┌─────────────┐          ┌─────────────────┐
                  │ Assigned to │          │ Direct to GRO   │
                  │Support Staff│          │ (High Priority) │
                  └──────┬──────┘          └────────┬────────┘
                         │                          │
                         └────────────┬─────────────┘
                                      │
                                      ▼
                          ┌───────────────────┐
                          │   IN PROGRESS     │
                          │  (Investigation)  │
                          └─────────┬─────────┘
                                    │
                                    ▼
                          ┌───────────────────┐
                          │    RESOLVED       │
                          │ (Solution Given)  │
                          └─────────┬─────────┘
                                    │
                                    ▼
                         ┌───────────────────┐
                         │ Customer Feedback │
                         │ "Are you satisfied?"│
                         └─────────┬─────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              │                    │                    │
              ▼                    ▼                    ▼
       ┌─────────────┐     ┌─────────────┐     ┌─────────────────┐
       │    YES      │     │     NO      │     │   WITHDRAW      │
       │ Satisfied   │     │ Not Happy   │     │   Request       │
       └──────┬──────┘     └──────┬──────┘     └────────┬────────┘
              │                   │                     │
              ▼                   ▼                     ▼
       ┌─────────────┐     ┌─────────────┐     ┌─────────────────┐
       │   CLOSED    │     │  REOPENED   │     │   WITHDRAWAL    │
       │   ✓         │     │(New SLA)    │     │   REQUESTED     │
       └─────────────┘     └──────┬──────┘     └────────┬────────┘
                                  │                     │
                                  │                     ▼
                                  │            ┌─────────────────┐
                                  │            │Staff/GRO Approves│
                                  │            └────────┬────────┘
                                  │                     │
                                  │                     ▼
                                  │            ┌─────────────────┐
                                  └───────────►│   WITHDRAWN /   │
                                               │    CLOSED       │
                                               └─────────────────┘
```

---

### Diagram 4: Human Handover Triggers

```
┌─────────────────────────────────────────────────────────────────────┐
│                    HUMAN HANDOVER DECISION TREE                      │
└─────────────────────────────────────────────────────────────────────┘

                         Customer Query
                              │
                              ▼
                    ┌─────────────────┐
                    │ Is it BNF       │
                    │ related?        │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │ NO                          │ YES
              ▼                             ▼
    ┌─────────────────┐           ┌─────────────────┐
    │ Decline Politely│           │ Can AI handle   │
    │ NO HANDOVER     │           │ from KB?        │
    └─────────────────┘           └────────┬────────┘
                                           │
                            ┌──────────────┴──────────────┐
                            │ YES                         │ NO
                            ▼                             ▼
                  ┌─────────────────┐          ┌─────────────────┐
                  │ AI Responds     │          │ Is it Sensitive?│
                  │ ✓               │          │ (Harassment/    │
                  └─────────────────┘          │  Fraud/Legal)   │
                                               └────────┬────────┘
                                                        │
                                         ┌──────────────┴──────────────┐
                                         │ YES                         │ NO
                                         ▼                             ▼
                              ┌─────────────────┐          ┌─────────────────┐
                              │ HANDOVER TO GRO │          │ Customer angry  │
                              │ (Direct)        │          │ OR asks for     │
                              └─────────────────┘          │ human?          │
                                                           └────────┬────────┘
                                                                    │
                                                      ┌─────────────┴─────────┐
                                                      │ YES                   │ NO
                                                      ▼                       ▼
                                          ┌─────────────────┐     ┌─────────────────┐
                                          │ HANDOVER TO     │     │ Provide Contact │
                                          │ SUPPORT STAFF   │     │ Info / Helpline │
                                          └─────────────────┘     └─────────────────┘
```

---

### Diagram 5: Feedback Collection Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                       FEEDBACK SYSTEM FLOW                           │
└─────────────────────────────────────────────────────────────────────┘

              ┌─────────────────────────────────────────┐
              │        MESSAGE-LEVEL FEEDBACK           │
              │         (Every AI Response)             │
              └────────────────────┬────────────────────┘
                                   │
                                   ▼
                          ┌────────────────┐
                          │ AI Response    │
                          │ with 👍 👎    │
                          └───────┬────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
                    ▼                           ▼
              ┌──────────┐               ┌──────────┐
              │   👍     │               │    👎    │
              │ Positive │               │ Negative │
              └────┬─────┘               └────┬─────┘
                   │                          │
                   │                          ▼
                   │                   ┌──────────────┐
                   │                   │ "What went   │
                   │                   │  wrong?"     │
                   │                   │ - Wrong info │
                   │                   │ - Confusing  │
                   │                   │ - Other      │
                   │                   └──────┬───────┘
                   │                          │
                   └────────────┬─────────────┘
                                │
                                ▼
                   ┌────────────────────┐
                   │ Store in Feedback  │
                   │ Database           │
                   └────────────────────┘


              ┌─────────────────────────────────────────┐
              │         CASE-LEVEL FEEDBACK (CSAT)      │
              │         (After Complaint Resolved)      │
              └────────────────────┬────────────────────┘
                                   │
                                   ▼
                         ┌──────────────────┐
                         │ Complaint        │
                         │ Resolved         │
                         └────────┬─────────┘
                                  │
                                  ▼
                         ┌──────────────────┐
                         │ "Are you         │
                         │  satisfied?"     │
                         └────────┬─────────┘
                                  │
                  ┌───────────────┼───────────────┐
                  │               │               │
                  ▼               ▼               ▼
            ┌──────────┐   ┌──────────┐   ┌──────────┐
            │   YES    │   │    NO    │   │   SKIP   │
            └────┬─────┘   └────┬─────┘   └────┬─────┘
                 │              │              │
                 ▼              ▼              │
          ┌───────────┐  ┌───────────┐        │
          │ Rate 1-4  │  │ Reopen or │        │
          │ (Optional)│  │ Escalate? │        │
          └─────┬─────┘  └─────┬─────┘        │
                │              │              │
                └──────────────┴──────────────┘
                               │
                               ▼
                      ┌────────────────┐
                      │  Case Closed   │
                      └────────────────┘
```

---

*Document Version: 1.1*
*Last Updated: 2026-11-20*
*Status: Complete - MVP*
