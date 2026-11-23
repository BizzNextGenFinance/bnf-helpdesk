# System Flows

## 1. Customer Message Flow

```
    STEP 1: Customer sends message
    ═══════════════════════════════

         Customer
            │
            │  "My EMI was deducted twice"
            ▼
    ┌───────────────┐
    │   WhatsApp    │
    │   or Web      │
    └───────┬───────┘
            │
            │  Webhook / WebSocket
            ▼

    STEP 2: Channel Adapter converts to common format
    ═════════════════════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                     CHANNEL ADAPTER                           │
    │                                                               │
    │   WhatsApp Payload           Common Format                    │
    │   {                    ───►  {                                │
    │     "from": "919xxx",          "sender_id": "919xxx",         │
    │     "text": {...}              "channel": "WHATSAPP",         │
    │   }                            "text": "My EMI..."            │
    │                              }                                │
    └───────────────────────────────────────────────────────────────┘
            │
            ▼

    STEP 3: Chat API checks authentication
    ══════════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                       CHAT API                                │
    │                                                               │
    │   Is customer authenticated?                                  │
    │                                                               │
    │       ┌─────────┐                  ┌─────────┐               │
    │       │   NO    │                  │   YES   │               │
    │       └────┬────┘                  └────┬────┘               │
    │            │                            │                     │
    │            ▼                            ▼                     │
    │   ┌─────────────────┐          ┌─────────────────┐          │
    │   │ Send OTP        │          │ Continue to     │          │
    │   │ Wait for verify │          │ AI Service      │          │
    │   └─────────────────┘          └─────────────────┘          │
    │                                                               │
    │   Save message to conversation history                        │
    └───────────────────────────────────────────────────────────────┘
            │
            ▼

    STEP 4: AI Service processes message
    ════════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                       AI SERVICE                              │
    │                                                               │
    │   LLM (AWS Bedrock)                                          │
    │                                                               │
    │   Input: "My EMI was deducted twice"                         │
    │                                                               │
    │   LLM Thinks:                                                │
    │     • Customer has duplicate EMI issue                       │
    │     • Need to verify - call get_payment_status tool          │
    │                                                               │
    │   Tool Call: get_payment_status                              │
    │            │                                                  │
    │            ▼                                                  │
    │   ┌────────────────────────────────────────────┐             │
    │   │  SYNORIQ CLIENT                            │             │
    │   │  Call Synoriq API → Get payment history    │             │
    │   │  Result: 2 debits of ₹12,500 on same day  │             │
    │   └────────────────────────────────────────────┘             │
    │            │                                                  │
    │            ▼                                                  │
    │   LLM generates response:                                    │
    │   "I found 2 EMI debits of ₹12,500 on 18-Nov.               │
    │    Would you like me to register a complaint?"               │
    │                                                               │
    └───────────────────────────────────────────────────────────────┘
            │
            ▼

    STEP 5: Response sent back through adapter
    ══════════════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                     CHANNEL ADAPTER                           │
    │                                                               │
    │   Common Format              WhatsApp Payload                 │
    │   {                    ───►  {                                │
    │     "text": "I found.."        "to": "919xxx",                │
    │     "session_id": "abc"        "type": "text",                │
    │   }                            "text": {...}                  │
    │                              }                                │
    └───────────────────────────────────────────────────────────────┘
            │
            ▼

    STEP 6: Customer receives response
    ══════════════════════════════════

         Customer sees:
         "I found 2 EMI debits of ₹12,500 on 18-Nov.
          Would you like me to register a complaint?"
```

---

## 2. Complaint Registration Flow

```
    STEP 1: Customer confirms
    ═════════════════════════

         Customer: "Yes, register complaint"
            │
            ▼

    STEP 2: AI decides to create complaint
    ══════════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                       AI SERVICE                              │
    │                                                               │
    │   LLM decides: Call create_complaint tool                    │
    │                                                               │
    │   Tool Call:                                                  │
    │   {                                                           │
    │     "tool": "create_complaint",                              │
    │     "params": {                                               │
    │       "customer_id": "CUST123",                              │
    │       "category": "EMI",                                      │
    │       "subcategory": "Duplicate Debit",                      │
    │       "description": "Customer reports duplicate EMI"        │
    │     }                                                         │
    │   }                                                           │
    └───────────────────────────────────────────────────────────────┘
            │
            ▼

    STEP 3: Backend API creates case
    ════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                      BACKEND API                              │
    │                                                               │
    │   CASE SERVICE                                                │
    │   1. Generate Case ID: BNF-2026-12345                        │
    │   2. Set Status: OPEN                                         │
    │   3. Set Priority: HIGH                                       │
    │   4. Save to Database                                         │
    │   5. Fire Event: case.created                                │
    │                                                               │
    │   EVENT HANDLERS (Run in parallel)                           │
    │   ┌─────────────────┐ ┌─────────────────┐ ┌────────────────┐ │
    │   │   SLA ENGINE    │ │   ASSIGNMENT    │ │  NOTIFICATION  │ │
    │   │ • Calculate     │ │ • Route to      │ │ • Send Email   │ │
    │   │   due dates     │ │   EMI Queue     │ │ • Send WhatsApp│ │
    │   └─────────────────┘ └─────────────────┘ └────────────────┘ │
    │                                                               │
    │   Return: { case_id: "BNF-2026-12345" }                      │
    └───────────────────────────────────────────────────────────────┘
            │
            ▼

    STEP 4: AI responds with Case ID
    ════════════════════════════════

    Customer receives:
    "I've registered your complaint.
     Case ID: BNF-2026-12345
     Our team will respond within 3 days."

            │
            ▼

    STEP 5: Case appears in Staff Portal
    ════════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                STAFF PORTAL (EMI Queue)                       │
    │                                                               │
    │   EMI Queue (5 cases)                                        │
    │   │ Case ID        │ Category      │ SLA      │ Action │     │
    │   │────────────────│───────────────│──────────│────────│     │
    │   │ BNF-2026-12345 │ Duplicate EMI │ 🟢 3 days│ [Pick] │ NEW │
    │                                                               │
    └───────────────────────────────────────────────────────────────┘
```

---

## 3. Staff Case Handling Flow

```
    STEP 1: Staff views queue and picks case
    ════════════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                      STAFF PORTAL                             │
    │                                                               │
    │   EMI Queue (5 unassigned cases)                             │
    │   │ Case ID        │ Category      │ SLA      │              │
    │   │────────────────│───────────────│──────────│              │
    │   │ BNF-2026-12345 │ Duplicate EMI │ 🟢 3 days│ [Pick Case]  │
    │                                                               │
    └───────────────────────────────────────────────────────────────┘
            │
            │  POST /api/cases/BNF-12345/pick
            ▼

    STEP 2: Backend assigns case to staff
    ═════════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                      BACKEND API                              │
    │                                                               │
    │   • Update assigned_to = Staff ID                            │
    │   • Update status = ASSIGNED                                  │
    │   • Remove from queue for others                              │
    │   • Fire event: case.picked                                  │
    └───────────────────────────────────────────────────────────────┘
            │
            ▼

    STEP 3: Staff views case details
    ════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                STAFF PORTAL - Case View                       │
    │                                                               │
    │   Case: BNF-2026-12345              SLA: 🟢 3 days left      │
    │   ────────────────────────────────────────────────────────   │
    │   Customer: Rahul Sharma                                      │
    │   Category: EMI > Duplicate Debit                            │
    │                                                               │
    │   CONVERSATION HISTORY                                        │
    │   👤 Customer: My EMI was deducted twice                     │
    │   🤖 AI: I found 2 debits. Want to register?                 │
    │   👤 Customer: Yes                                            │
    │   🤖 AI: Registered. Case ID: BNF-2026-12345                 │
    │                                                               │
    │   SYNORIQ DATA (Live)                                        │
    │   Loan: XXXXXX1234 | EMI: ₹12,500                           │
    │   Recent Payments:                                            │
    │   • 18-Nov ₹12,500 ⚠️ Duplicate                             │
    │   • 18-Nov ₹12,500 ⚠️ Duplicate                             │
    │                                                               │
    │   [Reply] [Request Info] [Resolve] [Escalate]                │
    └───────────────────────────────────────────────────────────────┘
            │
            │  Staff clicks "Resolve"
            ▼

    STEP 4: Staff submits resolution
    ════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                    RESOLVE POPUP                              │
    │                                                               │
    │   Resolution Type: [ Refund Initiated ▼]                     │
    │                                                               │
    │   Resolution Note:                                            │
    │   ┌─────────────────────────────────────────────────────┐    │
    │   │ Verified duplicate debit. Refund initiated.         │    │
    │   │ Expected credit: 3-5 working days.                   │    │
    │   └─────────────────────────────────────────────────────┘    │
    │                                                               │
    │                         [Cancel]  [Submit Resolution]         │
    └───────────────────────────────────────────────────────────────┘
            │
            │  POST /api/cases/BNF-12345/resolve
            ▼

    STEP 5: Backend processes resolution
    ════════════════════════════════════

    ┌───────────────────────────────────────────────────────────────┐
    │                      BACKEND API                              │
    │                                                               │
    │   CASE SERVICE                                                │
    │   • Update status = RESOLVED                                  │
    │   • Save resolution details                                   │
    │   • Fire event: case.resolved                                │
    │                                                               │
    │   NOTIFICATION SERVICE                                        │
    │   • Send WhatsApp: "Your complaint resolved..."              │
    │   • Send Email: Formal resolution letter                     │
    │                                                               │
    │   SLA SERVICE                                                 │
    │   • Mark SLA as MET                                          │
    └───────────────────────────────────────────────────────────────┘
            │
            ▼

         Customer receives resolution notification
```
