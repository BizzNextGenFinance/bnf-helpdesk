# Support Staff Journey - MVP

## Overview
This document describes the journey of Support Staff (Customer Service Agent) using the Employee Portal to handle customer cases.

---

## 1. Who is Support Staff?

| Attribute | Detail |
|-----------|--------|
| Who | BNF customer service employees |
| Channel | Employee Portal (Web app) |
| Role | Handle customer cases, respond, investigate, resolve |
| Access | Only assigned cases in their queue/category |

---

## 2. Login & Authentication

| Step | Detail |
|------|--------|
| 1 | Enter Username + Password |
| 2 | Receive OTP on registered mobile/email |
| 3 | Enter OTP |
| 4 | Access granted to Employee Portal |

---

## 3. Dashboard (Home Screen)

After login, Support Staff sees:

### Dashboard Widgets:

| Widget | What It Shows |
|--------|---------------|
| My Queue | List of cases assigned to me |
| SLA Alerts | Cases approaching/breached deadline (Yellow/Red) |
| Today's Stats | New, In Progress, Resolved counts |
| Notifications | New assignments, customer replies, GRO comments |

### Case List View:

| Column | Description |
|--------|-------------|
| Case ID | BNF-2026-12345 |
| Customer Name | Masked: R****** K**** |
| Category | EMI / Duplicate Debit |
| Status | In Progress |
| Priority | High / Medium / Low |
| SLA Due | 20-Nov-2026, 5:00 PM |
| SLA Status | Green / Yellow / Red |
| Last Update | 2 hours ago |

### Sorting & Filtering:

**Sort by:**
- SLA Due (urgent first)
- Priority
- Created date
- Last update

**Filter by:**
- Status (New, In Progress, Awaiting Customer)
- Priority
- Category

---

## 4. Case/Conversation View

When Support Staff opens a case, they see a **3-column layout**:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           Employee Portal                                │
├──────────┬─────────────────────────────────────┬────────────────────────┤
│          │                                     │                        │
│  Case    │       Conversation View             │   Customer &           │
│  List    │                                     │   Case Info            │
│          │  ┌─────────────────────────────┐    │                        │
│ [Case 1] │  │ Handover Summary Card       │    │  Contact Info          │
│ [Case 2] │  │ (Intent, Reason, AI Tips)   │    │  - Name                │
│ [Case 3] │  └─────────────────────────────┘    │  - Phone               │
│          │                                     │  - Email               │
│          │  ┌─────────────────────────────┐    │                        │
│          │  │ Chat history                │    │  Loan Info             │
│          │  │ (AI + Customer messages)    │    │  - Loan ID             │
│          │  │                             │    │  - Product             │
│          │  └─────────────────────────────┘    │  - Status              │
│          │                                     │                        │
│          │  [Take Over Conversation]          │  Case Info             │
│          │         OR (after takeover)        │  - Case ID             │
│          │  ┌─────────────────────────────┐    │  - Category            │
│          │  │ Type message...      [Send] │    │  - SLA Due             │
│          │  └─────────────────────────────┘    │  - Sentiment           │
└──────────┴─────────────────────────────────────┴────────────────────────┘
```

### Left Panel - Case List:
- List of assigned cases
- Customer name (masked)
- Category, Status badge
- SLA indicator (Green/Yellow/Red)
- Last message preview

### Middle Panel - Conversation View:
- Handover Summary Card (at top)
- Chat history with timestamps
- Date separators
- Customer messages (one style)
- AI/Agent messages (another style)
- Sentiment indicator
- Input box (appears after takeover)

### Right Panel - Info Sidebar:
| Section | Fields |
|---------|--------|
| Contact Info | Name, Phone, Email |
| Loan Info | Loan ID, Product, Branch, Status, EMI details |
| Case Info | Case ID, Category, Subcategory, Created date, SLA due, Priority |
| Conversation Info | Sentiment, Topic |

---

## 5. Handover Summary Card

When Support Staff opens a handoff case, they see this card at the top (as per BRD FR-022):

```
┌─────────────────────────────────────────────────────────────┐
│ 🔄 HANDOVER SUMMARY                                         │
├─────────────────────────────────────────────────────────────┤
│ Customer: Rahul K**** (Verified ✓)                         │
│ Intent: Complaint about duplicate EMI debit                 │
│ Reason: Customer requested human assistance                 │
│                                                             │
│ What AI Did:                                                │
│ ✓ Verified customer via OTP                                │
│ ✓ Fetched loan details (Loan ****1234)                     │
│ ✓ Retrieved last 3 EMI transactions                        │
│ ✗ Could not confirm duplicate (needs manual check)         │
│                                                             │
│ AI Suggestion: Check payment gateway records for 15-Nov    │
└─────────────────────────────────────────────────────────────┘
```

**Fields (from BRD FR-022):**
| Field | Description |
|-------|-------------|
| Transcript | Full chat history (shown below) |
| Summary | AI-generated summary |
| Intent | What customer wants |
| Authentication State | Verified Yes/No |
| Data Fetched | Loan info, EMI details already retrieved |
| Actions Attempted | What AI tried to do |
| Evidence | Attachments from customer |
| Reason for Transfer | Why AI handed over |
| AI Suggestion | Recommended next steps |

---

## 6. Human Handoff - Take Over Flow

### Before Takeover:
- Support Staff sees conversation (read-only)
- No input box
- Button: "Take Over Conversation"

### After Takeover:
- Input box appears (like WhatsApp)
- Support Staff types message
- Message goes directly to customer
- AI stops responding, human takes over

### Flow:
```
LLM cannot resolve / Customer asks for human
    │
    ▼
Case appears in Support Staff queue
Status: "Handoff Requested"
    │
    ▼
Support Staff opens conversation
Sees: Chat history + Handover Summary + "Take Over" button
(No input box yet - read only)
    │
    ▼
Support Staff clicks "Take Over Conversation"
    │
    ▼
System:
  - Marks conversation as "Human Active"
  - AI stops responding
  - Input box appears for Support Staff
    │
    ▼
Support Staff types and sends message
    │
    ▼
Message goes to customer (WhatsApp/Web) in real-time
```

### UI States:

| State | What Support Staff Sees |
|-------|-------------------------|
| Before Takeover | Chat history (read-only) + "Take Over" button |
| After Takeover | Chat history + Input box + Send button |

---

## 7. Support Staff Actions

### Available Actions:

| Action | Description |
|--------|-------------|
| Take Over Conversation | Accept handoff from AI, start responding |
| Reply to Customer | Send message via WhatsApp/Web (after takeover) |
| Add Internal Note | Notes visible only to internal team |
| Update Status | Change case status |
| Escalate to GRO | Send case to GRO with reason |
| View Attachments | See files customer sent |
| Resolve Case | Mark as resolved with details |

### Status Options Support Staff Can Set:

| Status | When to Use |
|--------|-------------|
| In Progress | Working on it |
| Awaiting Customer | Need info from customer |
| Awaiting Internal Team | Need input from other BNF department |
| Resolved | Issue fixed, pending communication |

### Status Support Staff CANNOT Set:

| Status | Who Can Set |
|--------|-------------|
| Closed | System (after customer confirmation) or GRO |
| Escalated | System (when escalating to GRO) |
| Withdrawn | GRO (after approval) |

---

## 8. Internal Notes (MVP - Basic)

Support Staff can add notes visible only to internal team:

```
Support Staff clicks "Add Note"
    │
    ▼
Note popup:
  - Text area for notes
    │
    ▼
Note saved with:
  - Timestamp
  - Author name
  - Note text
```

**Visibility:**
| Type | Who Sees |
|------|----------|
| Internal Note | Support Staff, GRO only |
| Customer Message | Customer sees it |

---

## 9. Escalation to GRO

### When to Escalate:

| Situation | Example |
|-----------|---------|
| Can't resolve the issue | Needs senior authority |
| Customer very angry | Threatening legal action |
| Sensitive complaint | Harassment, fraud allegations |
| SLA about to breach | Need faster action |
| Needs approval | Resolution requires GRO sign-off |
| Customer asks for senior | "I want to speak to your manager" |

### Escalation Flow:

```
Support Staff clicks "Escalate to GRO"
    │
    ▼
Popup: "Please provide reason for escalation"
  - Dropdown: Reason category
  - Text: Additional details
    │
    ▼
Support Staff submits
    │
    ▼
System:
  - Case moves to GRO queue
  - Status: Escalated
  - GRO gets notification
  - Support Staff can still view (read-only)
```

---

## 10. Resolving a Case

### Resolution Flow:

```
Support Staff finishes investigation
    │
    ▼
Clicks "Resolve Case"
    │
    ▼
Resolution Form:
┌─────────────────────────────────────────┐
│ Resolution Details                      │
│                                         │
│ Root Cause: [Dropdown]                  │
│   - System Error                        │
│   - Bank Processing Delay               │
│   - Customer Misunderstanding           │
│                                         │
│ Action Taken: [Text area]               │
│   "Duplicate EMI reversed. ₹12,500      │
│    credited to customer account."       │
│                                         │
│ Customer Message: [Text area]           │
│   (What to tell customer)               │
│                                         │
│ [ ] Needs GRO Approval                  │
│                                         │
│        [Cancel]  [Submit Resolution]    │
└─────────────────────────────────────────┘
    │
    ▼
Needs GRO Approval?
    │
    ├── NO → Status: Resolved
    │         Customer notified via WhatsApp/SMS/Email
    │         CSAT request sent
    │
    └── YES → Status: Pending Approval
              Goes to GRO queue for approval
```

### When GRO Approval Needed:

| Scenario | Needs Approval? |
|----------|-----------------|
| Simple query resolved | No |
| Refund/Reversal done | Yes (financial action) |
| Sensitive complaint | Yes |
| Regulatory case | Yes |

### After Resolution - Customer Gets:

| Channel | Message |
|---------|---------|
| WhatsApp/Web | Resolution message |
| SMS | "Your complaint BNF-2026-12345 has been resolved" |
| Email | Detailed resolution with case summary |

---

## 11. Access Control

### What Support Staff CAN Do:

| Action | Allowed |
|--------|---------|
| View assigned cases | Yes |
| Take over conversation | Yes |
| Reply to customer | Yes |
| Add internal notes | Yes |
| Update status | Yes |
| Escalate to GRO | Yes |
| Resolve case | Yes |
| View customer attachments | Yes |

### What Support Staff CANNOT Do:

| Action | Who Can |
|--------|---------|
| View other staff's cases | Supervisor, GRO |
| Close cases directly | GRO |
| Approve withdrawals | GRO |
| Reassign cases | GRO |
| Configure system | Admin |

---

## 12. Deferred to Release 2

| Feature | MVP | Release 2 |
|---------|-----|-----------|
| Search | Filter only | Full search by case ID, customer, date |
| Evidence | View only | Manual upload, categorize |
| Notes | Simple text | Tags, templates |
| Audit Trail | Not visible | View history of all changes |

---

## Summary - Support Staff Actions

| # | Action | MVP |
|---|--------|-----|
| 1 | View assigned cases | Yes |
| 2 | Filter cases by status/priority | Yes |
| 3 | Open case - see 3-column view | Yes |
| 4 | View Handover Summary | Yes |
| 5 | Take Over Conversation | Yes |
| 6 | Reply to customer (real-time) | Yes |
| 7 | Add internal notes (basic) | Yes |
| 8 | View customer attachments | Yes |
| 9 | Update case status | Yes |
| 10 | Escalate to GRO | Yes |
| 11 | Resolve case | Yes |
| 12 | Request GRO approval | Yes |

---

## 13. Visual Workflow Diagrams

### Diagram 1: Support Staff Overall Workflow

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                         SUPPORT STAFF - DAILY WORKFLOW                                   │
└─────────────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────┐
    │  Login          │
    │  (User+Pass+OTP)│
    └────────┬────────┘
             │
             ▼
    ┌─────────────────┐
    │   Dashboard     │
    │ ┌─────────────┐ │
    │ │ My Queue    │ │ ◄─── Cases assigned to me
    │ │ SLA Alerts  │ │ ◄─── Yellow/Red cases
    │ │ Today Stats │ │ ◄─── New, In Progress, Resolved
    │ └─────────────┘ │
    └────────┬────────┘
             │
             ▼
    ┌─────────────────┐
    │ Select Case     │
    │ from Queue      │
    └────────┬────────┘
             │
             ▼
┌────────────────────────────────────────────────────────────────┐
│                    3-COLUMN VIEW                                │
├──────────────┬─────────────────────────┬───────────────────────┤
│              │                         │                       │
│  Case List   │   Conversation View     │   Customer Info       │
│              │                         │                       │
│  [Case 1]    │  ┌──────────────────┐   │  Name: R**** K****    │
│  [Case 2] ◄──│  │Handover Summary  │   │  Phone: 98765***      │
│  [Case 3]    │  └──────────────────┘   │  Loan: ****1234       │
│              │                         │                       │
│              │  Chat History           │  Case Details         │
│              │  ─────────────          │  ─────────────        │
│              │  Customer: ...          │  ID: BNF-2026-123     │
│              │  AI: ...                │  Status: In Progress  │
│              │  Customer: ...          │  SLA: 🟡 4 hrs left   │
│              │                         │                       │
│              │  [Take Over]            │                       │
│              │       OR                │                       │
│              │  [Type message...]      │                       │
│              │                         │                       │
└──────────────┴─────────────────────────┴───────────────────────┘
             │
             ▼
    ┌─────────────────┐
    │ Handle Case     │
    │ (See Diagram 2) │
    └─────────────────┘
```

---

### Diagram 2: Case Handling Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    SUPPORT STAFF - CASE HANDLING                     │
└─────────────────────────────────────────────────────────────────────┘

                    ┌───────────────────┐
                    │  Open Case from   │
                    │  Queue            │
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │ Review Handover   │
                    │ Summary Card      │
                    │ - Intent          │
                    │ - What AI did     │
                    │ - AI suggestion   │
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │ Click "Take Over  │
                    │ Conversation"     │
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │ Input box appears │
                    │ AI stops responding│
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │ Investigate &     │
                    │ Respond           │
                    └─────────┬─────────┘
                              │
         ┌────────────────────┼────────────────────┐
         │                    │                    │
         ▼                    ▼                    ▼
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│  Can Resolve    │  │  Need More Info │  │  Cannot Handle  │
│  ✓              │  │  from Customer  │  │  (Too Complex)  │
└────────┬────────┘  └────────┬────────┘  └────────┬────────┘
         │                    │                    │
         ▼                    ▼                    ▼
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│ Submit          │  │ Status:         │  │ Escalate to     │
│ Resolution      │  │ "Awaiting       │  │ GRO             │
│ (Diagram 3)     │  │  Customer"      │  │ (Diagram 4)     │
└─────────────────┘  └─────────────────┘  └─────────────────┘
```

---

### Diagram 3: Resolution Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    SUPPORT STAFF - RESOLVE CASE                      │
└─────────────────────────────────────────────────────────────────────┘

                    ┌───────────────────┐
                    │ Click "Resolve    │
                    │ Case"             │
                    └─────────┬─────────┘
                              │
                              ▼
              ┌───────────────────────────────┐
              │      RESOLUTION FORM          │
              │                               │
              │  Root Cause: [Dropdown]       │
              │  ┌─────────────────────────┐  │
              │  │ - System Error          │  │
              │  │ - Bank Delay            │  │
              │  │ - Misunderstanding      │  │
              │  └─────────────────────────┘  │
              │                               │
              │  Action Taken:                │
              │  ┌─────────────────────────┐  │
              │  │ "Refund of ₹12,500      │  │
              │  │  processed..."          │  │
              │  └─────────────────────────┘  │
              │                               │
              │  Message to Customer:         │
              │  ┌─────────────────────────┐  │
              │  │ "Dear Customer..."      │  │
              │  └─────────────────────────┘  │
              │                               │
              │  ☐ Needs GRO Approval         │
              │                               │
              │       [Cancel] [Submit]       │
              └───────────────┬───────────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │ Needs GRO         │
                    │ Approval?         │
                    └─────────┬─────────┘
                              │
              ┌───────────────┴───────────────┐
              │ NO                            │ YES
              ▼                               ▼
    ┌─────────────────┐            ┌─────────────────┐
    │ Status:         │            │ Status:         │
    │ RESOLVED        │            │ PENDING         │
    │                 │            │ APPROVAL        │
    │ Customer gets:  │            │                 │
    │ - Resolution msg│            │ Goes to GRO     │
    │ - SMS/Email     │            │ Queue           │
    │ - CSAT request  │            └────────┬────────┘
    └─────────────────┘                     │
                                            ▼
                                  ┌─────────────────┐
                                  │ GRO Approves    │
                                  │ or Rejects      │
                                  └────────┬────────┘
                                           │
                              ┌────────────┴────────────┐
                              │ APPROVE                 │ REJECT
                              ▼                         ▼
                    ┌─────────────────┐      ┌─────────────────┐
                    │ Status:         │      │ Status:         │
                    │ RESOLVED        │      │ IN PROGRESS     │
                    │ Customer notified│     │ (Rework needed) │
                    └─────────────────┘      └─────────────────┘
```

---

### Diagram 4: Escalation Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    SUPPORT STAFF - ESCALATION                        │
└─────────────────────────────────────────────────────────────────────┘

                    ┌───────────────────┐
                    │ Cannot resolve    │
                    │ OR                │
                    │ Customer angry    │
                    │ OR                │
                    │ Sensitive case    │
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │ Click "Escalate   │
                    │ to GRO"           │
                    └─────────┬─────────┘
                              │
                              ▼
              ┌───────────────────────────────┐
              │      ESCALATION POPUP         │
              │                               │
              │  Reason: [Dropdown]           │
              │  ┌─────────────────────────┐  │
              │  │ - Cannot resolve        │  │
              │  │ - Customer unhappy      │  │
              │  │ - Needs senior approval │  │
              │  │ - Sensitive complaint   │  │
              │  │ - SLA at risk           │  │
              │  └─────────────────────────┘  │
              │                               │
              │  Additional Details:          │
              │  ┌─────────────────────────┐  │
              │  │ "Customer insisting..." │  │
              │  └─────────────────────────┘  │
              │                               │
              │       [Cancel] [Escalate]     │
              └───────────────┬───────────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │ System Actions:   │
                    │                   │
                    │ • Status:         │
                    │   ESCALATED       │
                    │                   │
                    │ • Case moves to   │
                    │   GRO queue       │
                    │                   │
                    │ • GRO gets        │
                    │   notification    │
                    │                   │
                    │ • Staff can view  │
                    │   (read-only)     │
                    └───────────────────┘
```

---

### Diagram 5: Withdrawal Handling (Support Staff)

```
┌─────────────────────────────────────────────────────────────────────┐
│                    WITHDRAWAL REQUEST HANDLING                       │
└─────────────────────────────────────────────────────────────────────┘

        Customer requests withdrawal (via AI)
                        │
                        ▼
              ┌─────────────────┐
              │ Case Status:    │
              │ "WITHDRAWAL     │
              │  REQUESTED"     │
              └────────┬────────┘
                       │
                       ▼
              ┌─────────────────┐
              │ Appears in      │
              │ Support Staff   │
              │ Queue           │
              └────────┬────────┘
                       │
                       ▼
              ┌─────────────────┐
              │ Staff Reviews:  │
              │ • Customer's    │
              │   reason        │
              │ • Is it         │
              │   sensitive?    │
              │ • Any red flags?│
              └────────┬────────┘
                       │
         ┌─────────────┴─────────────┐
         │ NORMAL                    │ SENSITIVE
         │ Complaint                 │ (Harassment/Fraud)
         ▼                           ▼
┌─────────────────┐        ┌─────────────────┐
│ Support Staff   │        │ Escalate to GRO │
│ can approve     │        │ for approval    │
└────────┬────────┘        └────────┬────────┘
         │                          │
         ▼                          ▼
┌─────────────────┐        ┌─────────────────┐
│ APPROVE?        │        │ GRO Reviews     │
└────────┬────────┘        └────────┬────────┘
         │                          │
    ┌────┴────┐                ┌────┴────┐
    │ YES     │ NO             │ YES     │ NO
    ▼         ▼                ▼         ▼
┌────────┐ ┌────────┐    ┌────────┐ ┌────────┐
│WITHDRAWN│ │Back to │    │WITHDRAWN│ │Contact │
│(Closed)│ │In      │    │(Closed)│ │Customer│
│        │ │Progress│    │        │ │        │
│Customer│ │        │    │Customer│ │Investigate│
│notified│ │Contact │    │notified│ │why    │
│via SMS │ │customer│    │via SMS │ │withdrew│
└────────┘ └────────┘    └────────┘ └────────┘
```

---

*Document Version: 1.0*
*Last Updated: 2026-11-20*
*Status: Complete - MVP*
