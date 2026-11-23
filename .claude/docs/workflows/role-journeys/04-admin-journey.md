# Admin Journey - MVP

## Overview
This document describes the journey of Admin (System Administrator) using the Admin Portal to configure the system.

---

## 1. Who is Admin?

| Attribute | Detail |
|-----------|--------|
| Who | System Administrator (IT/Business team) |
| Channel | Admin Portal (Web app) |
| Role | Configure system, manage users, knowledge base, SLA rules |
| Access | System configuration only (not case handling) |

---

## 2. What Admin Does NOT Do

| Does NOT Do | Who Does |
|-------------|----------|
| Handle cases | Support Staff, GRO |
| Respond to customers | Support Staff, GRO |
| Approve resolutions | GRO |
| View customer conversations | Support Staff, GRO |

---

## 3. Login & Authentication

| Step | Detail |
|------|--------|
| 1 | Enter Username + Password |
| 2 | Receive OTP on registered mobile/email |
| 3 | Enter OTP |
| 4 | Access granted to Admin Portal |

---

## 4. Admin Dashboard

Simple dashboard showing:

| Widget | What It Shows |
|--------|---------------|
| Users | Total active users by role |
| Knowledge Base | Documents count, last updated |
| System Health | Basic status (all good / issues) |

---

## 5. Admin Modules

### Module 1: User Management

**Purpose:** Manage employee accounts (Support Staff, GRO, Admin)

**Note:** "Users" = Internal employees, NOT customers. Customers authenticate via OTP - no account needed.

#### Actions:

| Action | Description |
|--------|-------------|
| View users | List all users with role, status |
| Add user | Create new employee account |
| Edit user | Update details, change role |
| Activate/Deactivate | Enable or disable user access |
| Reset password | Send password reset link |

#### User Form Fields:

| Field | Required | Description |
|-------|----------|-------------|
| Name | Yes | Employee name |
| Email | Yes | Official email |
| Phone | Yes | Mobile number for OTP |
| Role | Yes | Dropdown: Support Staff, GRO, Admin |
| Queue/Category | Yes (for Support Staff) | Which queue they handle |
| Status | Yes | Active / Inactive |

#### Example User List:

| Name | Email | Role | Queue | Status |
|------|-------|------|-------|--------|
| Rahul Sharma | rahul@bnf.com | Support Staff | EMI Queue | Active |
| Priya Patel | priya@bnf.com | Support Staff | Charges Queue | Active |
| Amit Kumar | amit@bnf.com | GRO | All | Active |
| Neha Singh | neha@bnf.com | Admin | - | Active |

---

### Module 2: Category Management

**Purpose:** Configure complaint taxonomy (how complaints are classified)

#### Structure:

```
Domain (Level 1)
  └── Category (Level 2)
        └── Subcategory (Level 3)
```

#### Example:

```
EMI/Payment (Domain)
  └── EMI Debit (Category)
        └── Duplicate Debit (Subcategory)
        └── Wrong Amount (Subcategory)
        └── Not Reflected (Subcategory)
  └── Payment Issues (Category)
        └── Payment Failed (Subcategory)
        └── Payment Not Updated (Subcategory)

Loan (Domain)
  └── Application Status (Category)
  └── Disbursement (Category)
  └── Foreclosure (Category)

Charges (Domain)
  └── Interest Rate (Category)
  └── Processing Fee (Category)
  └── Penalty (Category)
```

#### Actions:

| Action | Description |
|--------|-------------|
| View categories | Tree view of all categories |
| Add category | Add new at any level |
| Edit category | Rename category |
| Enable/Disable | Turn category on/off |

#### Why Needed:

- AI uses this to classify complaints
- Cases routed to correct queue based on category
- Reports grouped by category

---

### Module 3: SLA Configuration

**Purpose:** Set deadlines for handling complaints

**SLA = Service Level Agreement** (promise of response/resolution time)

#### SLA Types:

| SLA Type | Description |
|----------|-------------|
| Acknowledgement | Time to send case ID to customer |
| First Response | Time for staff to respond |
| Resolution | Time to resolve the case |

#### Actions:

| Action | Description |
|--------|-------------|
| View SLA rules | List by category |
| Add SLA rule | Create new rule |
| Edit SLA rule | Update times |

#### SLA Form Fields:

| Field | Description | Example |
|-------|-------------|---------|
| Category | Which category this applies to | Duplicate Debit |
| Severity | High / Medium / Low | High |
| Acknowledgement Time | When to acknowledge | 1 hour |
| First Response Time | When to respond | 4 hours |
| Resolution Time | When to resolve | 3 days |

#### Example SLA Rules:

| Category | Severity | Acknowledge | Response | Resolution |
|----------|----------|-------------|----------|------------|
| Duplicate EMI | High | 1 hour | 4 hours | 3 days |
| Harassment | Critical | 30 mins | 1 hour | 7 days |
| General Query | Low | 2 hours | 1 day | 5 days |
| Charges Dispute | Medium | 1 hour | 8 hours | 5 days |

---

### Module 4: Knowledge Base

**Purpose:** Manage FAQ documents for AI to use (RAG)

#### Actions:

| Action | Description |
|--------|-------------|
| View documents | List uploaded FAQs/docs |
| Upload document | Add new PDF/Word/text |
| Delete document | Remove from KB |
| Update document | Replace with new version |

#### Supported File Types:

| Type | Extension |
|------|-----------|
| PDF | .pdf |
| Word | .docx, .doc |
| Text | .txt |

#### Example Document List:

| Name | Type | Uploaded | Size | Actions |
|------|------|----------|------|---------|
| EMI_FAQ.pdf | PDF | 15-Nov-2026 | 245 KB | [Delete] |
| Loan_Process.docx | Word | 10-Nov-2026 | 120 KB | [Delete] |
| Charges_Info.pdf | PDF | 08-Nov-2026 | 89 KB | [Delete] |

#### Flow:

```
Admin uploads document
    │
    ▼
System processes document:
  - Extracts text
  - Chunks into sections
  - Creates embeddings
  - Stores in vector database
    │
    ▼
AI can now search and use this document
```

---

### Module 5: Queue Management (Basic)

**Purpose:** Configure queues and assign categories/staff

#### What is a Queue?

Queue = Group of cases of similar type, handled by specific team

#### Example Queues:

| Queue Name | Categories | Staff Assigned |
|------------|------------|----------------|
| EMI Queue | EMI Debit, Payment Issues | Rahul, Priya |
| Charges Queue | Interest, Fees, Penalty | Amit, Neha |
| Loan Queue | Application, Disbursement | Vijay |

#### Actions:

| Action | Description |
|--------|-------------|
| View queues | List all queues |
| Create queue | Name, assign categories |
| Edit queue | Change categories |
| Assign staff | Which Support Staff in which queue |

---

### Module 6: Templates (Basic)

**Purpose:** Pre-written response messages for common scenarios

#### Template Types:

| Type | Used For |
|------|----------|
| Acknowledgement | When complaint is registered |
| Resolution | When complaint is resolved |
| Common Responses | Frequently used replies |

#### Example Templates:

**Acknowledgement Template:**
```
Dear Customer,

Your complaint has been registered.
Case ID: {{case_id}}
Date: {{date}}

Our team will review and respond within {{sla_time}}.

Thank you,
BNF Support
```

**Resolution Template:**
```
Dear Customer,

Your complaint {{case_id}} has been resolved.

Resolution: {{resolution_details}}

If you have any further questions, please contact us.

Thank you,
BNF Support
```

#### Actions:

| Action | Description |
|--------|-------------|
| View templates | List all templates |
| Add template | Create new template |
| Edit template | Update text |
| Variables | Use placeholders like {{case_id}} |

---

## 6. Access Control

### What Admin CAN Do:

| Action | Allowed |
|--------|---------|
| Manage users | Yes |
| Configure categories | Yes |
| Set SLA rules | Yes |
| Manage knowledge base | Yes |
| Configure queues | Yes |
| Manage templates | Yes |

### What Admin CANNOT Do:

| Action | Who Can |
|--------|---------|
| Handle cases | Support Staff, GRO |
| View customer conversations | Support Staff, GRO |
| Approve resolutions | GRO |
| Respond to customers | Support Staff, GRO |

---

## 7. Deferred to Release 2

| Feature | Deferred |
|---------|----------|
| Advanced user roles/permissions | R2 |
| Workflow configuration | R2 |
| Integration settings | R2 |
| Model selection (AI) | R2 |
| Advanced analytics config | R2 |
| Audit log viewer | R2 |

---

## Summary - Admin MVP

| # | Module | MVP |
|---|--------|-----|
| 1 | User Management | Yes |
| 2 | Category Management | Yes (simple) |
| 3 | SLA Configuration | Yes (simple) |
| 4 | Knowledge Base | Yes (upload/delete) |
| 5 | Queue Management | Basic |
| 6 | Templates | Basic |

---

## 8. Visual Workflow Diagrams

### Diagram 1: Admin Portal Overview

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                              ADMIN PORTAL - MODULES                                      │
└─────────────────────────────────────────────────────────────────────────────────────────┘

                           ┌─────────────────┐
                           │  Admin Login    │
                           │ (User+Pass+OTP) │
                           └────────┬────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                              ADMIN DASHBOARD                                             │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐                       │
│  │ Users: 25 active │  │ KB Docs: 15      │  │ System: ✓ OK     │                       │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘                       │
└───────────────────────────────────┬─────────────────────────────────────────────────────┘
                                    │
        ┌───────────┬───────────┬───┴───┬───────────┬───────────┐
        │           │           │       │           │           │
        ▼           ▼           ▼       ▼           ▼           ▼
   ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐
   │  USER   │ │CATEGORY │ │   SLA   │ │KNOWLEDGE│ │  QUEUE  │ │TEMPLATES│
   │ MGMT    │ │  MGMT   │ │ CONFIG  │ │  BASE   │ │  MGMT   │ │         │
   │         │ │         │ │         │ │         │ │         │ │         │
   │• View   │ │• View   │ │• View   │ │• View   │ │• View   │ │• View   │
   │• Add    │ │• Add    │ │• Add    │ │• Upload │ │• Create │ │• Add    │
   │• Edit   │ │• Edit   │ │• Edit   │ │• Delete │ │• Edit   │ │• Edit   │
   │• Disable│ │• Disable│ │         │ │• Update │ │• Assign │ │         │
   └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘
```

---

### Diagram 2: User Management Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ADMIN - USER MANAGEMENT                           │
└─────────────────────────────────────────────────────────────────────┘

                    ┌───────────────────┐
                    │ User Management   │
                    │ Module            │
                    └─────────┬─────────┘
                              │
                              ▼
              ┌───────────────────────────┐
              │       USER LIST           │
              ├───────────────────────────┤
              │ Name  │ Role │ Queue │ ✓  │
              ├───────┼──────┼───────┼────┤
              │ Rahul │Staff │ EMI   │ ✓  │
              │ Priya │Staff │Charges│ ✓  │
              │ Amit  │ GRO  │ All   │ ✓  │
              │ Neha  │Admin │  -    │ ✓  │
              └───────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│   ADD USER    │    │   EDIT USER   │    │ ACTIVATE/     │
│               │    │               │    │ DEACTIVATE    │
└───────┬───────┘    └───────┬───────┘    └───────┬───────┘
        │                    │                    │
        ▼                    ▼                    ▼
┌───────────────────────────────────────────────────────────┐
│                    USER FORM                               │
│                                                            │
│  Name*:        [________________]                          │
│  Email*:       [________________]                          │
│  Phone*:       [________________]  (for OTP)               │
│                                                            │
│  Role*:        [▼ Support Staff    ]                       │
│                   - Support Staff                          │
│                   - GRO                                    │
│                   - Admin                                  │
│                                                            │
│  Queue/Category*: [▼ EMI Queue     ] (for Staff only)     │
│                                                            │
│  Status:       ○ Active  ○ Inactive                        │
│                                                            │
│                [Cancel]  [Save]                            │
└───────────────────────────────────────────────────────────┘
```

---

### Diagram 3: Category (Taxonomy) Structure

```
┌─────────────────────────────────────────────────────────────────────┐
│                    COMPLAINT TAXONOMY STRUCTURE                      │
└─────────────────────────────────────────────────────────────────────┘

                         DOMAIN (Level 1)
                              │
              ┌───────────────┼───────────────┐
              │               │               │
              ▼               ▼               ▼
       ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
       │ EMI/Payment │ │    Loan     │ │   Charges   │
       └──────┬──────┘ └──────┬──────┘ └──────┬──────┘
              │               │               │
              │         CATEGORY (Level 2)    │
              │               │               │
    ┌─────────┼─────────┐     │     ┌─────────┼─────────┐
    │         │         │     │     │         │         │
    ▼         ▼         ▼     ▼     ▼         ▼         ▼
┌───────┐ ┌───────┐ ┌───────┐│┌───────┐ ┌───────┐ ┌───────┐
│ EMI   │ │Payment│ │Auto   │││ App   │ │Interest│ │Penalty│
│ Debit │ │Issues │ │Debit  │││Status │ │ Rate   │ │       │
└───┬───┘ └───┬───┘ └───────┘│└───────┘ └────────┘ └───────┘
    │         │               │
    │   SUBCATEGORY (Level 3) │
    │         │               │
┌───┴───┐ ┌───┴───┐           │
│       │ │       │           │
▼       ▼ ▼       ▼           ▼
┌──────┐┌──────┐┌──────┐┌──────┐┌──────┐
│Dupli-││Wrong ││Failed││Not   ││Disbu-│
│cate  ││Amount││      ││Updated│rse  │
│Debit ││      ││      ││      ││ment  │
└──────┘└──────┘└──────┘└──────┘└──────┘


                    ADMIN TREE VIEW:
              ┌─────────────────────────────┐
              │ [+] EMI/Payment             │
              │     [+] EMI Debit           │
              │         [-] Duplicate Debit │
              │         [-] Wrong Amount    │
              │     [+] Payment Issues      │
              │ [+] Loan                    │
              │ [+] Charges                 │
              └─────────────────────────────┘
```

---

### Diagram 4: SLA Configuration Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ADMIN - SLA CONFIGURATION                         │
└─────────────────────────────────────────────────────────────────────┘

                    ┌───────────────────┐
                    │ SLA Configuration │
                    │ Module            │
                    └─────────┬─────────┘
                              │
                              ▼
              ┌───────────────────────────────────────────┐
              │              SLA RULES LIST               │
              ├─────────────┬──────────┬────────┬─────────┤
              │ Category    │ Severity │ Ack    │ Resolve │
              ├─────────────┼──────────┼────────┼─────────┤
              │ Duplicate   │ High     │ 1 hr   │ 3 days  │
              │ Harassment  │ Critical │ 30 min │ 7 days  │
              │ General     │ Low      │ 2 hr   │ 5 days  │
              └───────────────────────────────────────────┘
                              │
                              ▼
              ┌───────────────────────────────────────────┐
              │              SLA RULE FORM                │
              │                                           │
              │  Category*:    [▼ Duplicate EMI Debit   ] │
              │                                           │
              │  Severity*:    [▼ High                  ] │
              │                   - Critical              │
              │                   - High                  │
              │                   - Medium                │
              │                   - Low                   │
              │                                           │
              │  ┌─────────────────────────────────────┐  │
              │  │ SLA TIMERS                         │  │
              │  ├─────────────────────────────────────┤  │
              │  │ Acknowledgement:  [1  ] [▼ hours ] │  │
              │  │ First Response:   [4  ] [▼ hours ] │  │
              │  │ Resolution:       [3  ] [▼ days  ] │  │
              │  └─────────────────────────────────────┘  │
              │                                           │
              │               [Cancel]  [Save]            │
              └───────────────────────────────────────────┘


                    HOW SLA WORKS:
              ┌─────────────────────────────────────────┐
              │                                         │
              │  Case Created ──► ACK Timer Starts      │
              │       │                 │               │
              │       │                 ▼               │
              │       │          1 hour deadline        │
              │       │                 │               │
              │       │                 ▼               │
              │       │          [Send Ack to Customer] │
              │       │                                 │
              │       ▼                                 │
              │  Case Assigned ──► Response Timer       │
              │       │                 │               │
              │       │                 ▼               │
              │       │          4 hour deadline        │
              │       │                 │               │
              │       │                 ▼               │
              │       │          [Staff must respond]   │
              │       │                                 │
              │       ▼                                 │
              │  Case Open ──► Resolution Timer         │
              │                     │                   │
              │                     ▼                   │
              │              3 day deadline             │
              │                     │                   │
              │                     ▼                   │
              │              [Must be resolved]         │
              │                                         │
              └─────────────────────────────────────────┘
```

---

### Diagram 5: Knowledge Base Upload Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ADMIN - KNOWLEDGE BASE                            │
└─────────────────────────────────────────────────────────────────────┘

                    ┌───────────────────┐
                    │ Knowledge Base    │
                    │ Module            │
                    └─────────┬─────────┘
                              │
                              ▼
              ┌───────────────────────────────────────────┐
              │           DOCUMENT LIST                   │
              ├───────────┬──────┬────────────┬──────────┤
              │ Name      │ Type │ Uploaded   │ Actions  │
              ├───────────┼──────┼────────────┼──────────┤
              │ EMI_FAQ   │ PDF  │ 15-Nov-26  │ [Delete] │
              │ Loan_Info │ DOCX │ 10-Nov-26  │ [Delete] │
              │ Charges   │ PDF  │ 08-Nov-26  │ [Delete] │
              └───────────────────────────────────────────┘
                              │
                              ▼
              ┌───────────────────────────────────────────┐
              │           UPLOAD DOCUMENT                 │
              │                                           │
              │  ┌─────────────────────────────────────┐  │
              │  │                                     │  │
              │  │      📄 Drag & Drop file here       │  │
              │  │         or click to browse          │  │
              │  │                                     │  │
              │  │   Supported: PDF, DOCX, TXT         │  │
              │  │                                     │  │
              │  └─────────────────────────────────────┘  │
              │                                           │
              │               [Cancel]  [Upload]          │
              └───────────────────────────────────────────┘
                              │
                              ▼
              ┌───────────────────────────────────────────┐
              │         SYSTEM PROCESSING                 │
              │                                           │
              │  ┌─────────────────────────────────────┐  │
              │  │ Step 1: Extract text from document  │  │
              │  │              ↓                      │  │
              │  │ Step 2: Split into chunks           │  │
              │  │              ↓                      │  │
              │  │ Step 3: Create embeddings           │  │
              │  │              ↓                      │  │
              │  │ Step 4: Store in Vector DB          │  │
              │  │              ↓                      │  │
              │  │ Step 5: Ready for AI search ✓       │  │
              │  └─────────────────────────────────────┘  │
              │                                           │
              └───────────────────────────────────────────┘
```

---

### Diagram 6: Queue Management

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ADMIN - QUEUE MANAGEMENT                          │
└─────────────────────────────────────────────────────────────────────┘

                    ┌───────────────────┐
                    │ Queue Management  │
                    │ Module            │
                    └─────────┬─────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         QUEUE LIST                                   │
├─────────────────┬──────────────────────────┬────────────────────────┤
│ Queue Name      │ Categories               │ Staff Assigned         │
├─────────────────┼──────────────────────────┼────────────────────────┤
│ EMI Queue       │ EMI Debit, Payment       │ Rahul, Priya           │
│ Charges Queue   │ Interest, Fees, Penalty  │ Amit                   │
│ Loan Queue      │ Application, Disburse    │ Vijay                  │
└─────────────────┴──────────────────────────┴────────────────────────┘


              HOW QUEUES WORK:
              ┌─────────────────────────────────────────────────────┐
              │                                                     │
              │     New Case Created                                │
              │          │                                          │
              │          ▼                                          │
              │     Category: "Duplicate EMI Debit"                 │
              │          │                                          │
              │          ▼                                          │
              │     System checks: Which queue handles this?        │
              │          │                                          │
              │          ▼                                          │
              │     Match: EMI Queue (handles EMI Debit)            │
              │          │                                          │
              │          ▼                                          │
              │     Who is in EMI Queue? Rahul, Priya               │
              │          │                                          │
              │          ▼                                          │
              │     Auto-assign to: Priya (less workload)           │
              │                                                     │
              └─────────────────────────────────────────────────────┘
```

---

### Diagram 7: Admin Access Control Summary

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ADMIN ACCESS CONTROL                              │
└─────────────────────────────────────────────────────────────────────┘

              ┌─────────────────────────────────────────┐
              │            ADMIN CAN DO                 │
              ├─────────────────────────────────────────┤
              │ ✓ Manage users (create/edit/disable)   │
              │ ✓ Configure categories (taxonomy)       │
              │ ✓ Set SLA rules                         │
              │ ✓ Upload/delete knowledge base docs     │
              │ ✓ Configure queues                      │
              │ ✓ Manage templates                      │
              └─────────────────────────────────────────┘

              ┌─────────────────────────────────────────┐
              │           ADMIN CANNOT DO               │
              ├─────────────────────────────────────────┤
              │ ✗ Handle customer cases                 │
              │ ✗ View customer conversations           │
              │ ✗ Approve resolutions                   │
              │ ✗ Respond to customers                  │
              └─────────────────────────────────────────┘


              ROLE COMPARISON:
              ┌─────────────────────────────────────────────────────────────┐
              │                                                             │
              │        ADMIN              SUPPORT STAFF           GRO       │
              │          │                     │                   │        │
              │          ▼                     ▼                   ▼        │
              │   ┌───────────┐         ┌───────────┐       ┌───────────┐   │
              │   │ SYSTEM    │         │ CASES     │       │ CASES +   │   │
              │   │ CONFIG    │         │ HANDLING  │       │ OVERSIGHT │   │
              │   │           │         │           │       │           │   │
              │   │• Users    │         │• Own queue│       │• All cases│   │
              │   │• Categories│        │• Respond  │       │• Approve  │   │
              │   │• SLA rules│         │• Resolve  │       │• Reassign │   │
              │   │• KB docs  │         │• Escalate │       │• Escalate │   │
              │   │• Queues   │         │           │       │           │   │
              │   └───────────┘         └───────────┘       └───────────┘   │
              │                                                             │
              └─────────────────────────────────────────────────────────────┘
```

---

*Document Version: 1.0*
*Last Updated: 2026-11-20*
*Status: Complete - MVP*
