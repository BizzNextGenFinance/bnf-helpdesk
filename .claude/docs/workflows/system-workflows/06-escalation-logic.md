# System Workflow 6: Escalation Logic

## Overview
This document defines when, how, and to whom cases are escalated, and what happens after escalation.

**BRD Reference:** FR-018 (Escalation Matrix), Section 11

---

## 1. What is Escalation?

| Term | Meaning |
|------|---------|
| Escalation | Moving a case to a senior person (GRO) who has more authority |
| De-escalation | GRO sending case back to Staff with guidance |
| Escalation Reason | Why the case was escalated |

---

## 2. Escalation Levels (MVP)

| Level | Role | Handles |
|-------|------|---------|
| **L1** | Support Staff | Normal cases |
| **L2** | GRO | Escalated cases, sensitive cases |

**Note:** Supervisor level deferred to Release 2. For MVP, escalation goes directly to GRO.

---

## 3. Escalation Triggers

### 3.1 Trigger Types

| Trigger | Type | Initiated By | Goes To |
|---------|------|--------------|---------|
| Staff cannot resolve | Manual | Support Staff | GRO |
| SLA Breached | Automatic | System | GRO |
| Sensitive case detected | Automatic | System | GRO |
| Case reopened (2nd time) | Automatic | System | GRO |

### 3.2 What is NOT an Escalation Trigger

| Scenario | What Happens | Why |
|----------|--------------|-----|
| Customer says "talk to senior" | Staff handles, may escalate if needed | Prevents abuse |
| Customer is angry | Staff tries to resolve first | Not auto-escalate |
| SLA at 75% warning | Alert only, no escalation | Still time to resolve |

**Customer Escalation:** If customer wants to escalate beyond system, they should visit the nearest branch physically.

---

## 4. Escalation Flow

### 4.1 Manual Escalation (Staff → GRO)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       MANUAL ESCALATION FLOW                                 │
└─────────────────────────────────────────────────────────────────────────────┘

    Staff working on case
           │
           │ Cannot resolve / Needs GRO
           ▼
    ┌───────────────────┐
    │ Click "Escalate"  │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────────────────┐
    │      ESCALATION POPUP         │
    │                               │
    │ Reason*: [Required]           │
    │ ┌───────────────────────────┐ │
    │ │ ▼ Select reason           │ │
    │ │ • Customer not satisfied  │ │
    │ │ • Need higher authority   │ │
    │ │ • Complex/Technical issue │ │
    │ │ • Policy exception needed │ │
    │ │ • Other                   │ │
    │ └───────────────────────────┘ │
    │                               │
    │ Notes: [________________]     │
    │                               │
    │      [Cancel] [Escalate]      │
    └───────────────────────────────┘
              │
              ▼
    ┌───────────────────┐
    │ System:           │
    │ • Status → ESCALATED
    │ • Move to GRO Queue
    │ • Notify GRO (In-app + Email)
    │ • Log escalation with reason
    └───────────────────┘
```

### 4.2 Automatic Escalation (SLA Breach)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     AUTO ESCALATION - SLA BREACH                             │
└─────────────────────────────────────────────────────────────────────────────┘

    SLA Timer Running
           │
           ▼
    ┌───────────────────┐
    │ SLA Breached      │
    │ (100% elapsed)    │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ System auto:      │
    │ • Status → ESCALATED
    │ • Move to GRO Queue
    │ • Notify GRO (In-app + Email)
    │ • Notify Staff (case escalated)
    │ • Log: "Auto-escalated: SLA Breach"
    └───────────────────┘
```

### 4.3 Automatic Escalation (Sensitive Case)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                   AUTO ESCALATION - SENSITIVE CASE                           │
└─────────────────────────────────────────────────────────────────────────────┘

    Case Created
           │
           ▼
    ┌───────────────────┐
    │ System detects    │
    │ sensitive keywords│
    │ • Harassment      │
    │ • Fraud           │
    │ • Legal/RBI       │
    │ • Threat          │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ BYPASS normal     │
    │ queue routing     │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Direct to GRO:    │
    │ • Status → ESCALATED
    │ • Route to GRO Queue
    │ • Mark: SENSITIVE
    │ • Priority: HIGH
    │ • Notify GRO immediately
    └───────────────────┘
```

### 4.4 Automatic Escalation (Repeated Reopen)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                   AUTO ESCALATION - REPEATED REOPEN                          │
└─────────────────────────────────────────────────────────────────────────────┘

    Case Reopened (2nd time)
           │
           ▼
    ┌───────────────────┐
    │ System checks:    │
    │ reopen_count >= 2 │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Auto-escalate:    │
    │ • Status → ESCALATED
    │ • Route to GRO Queue
    │ • Flag: REPEATED_ISSUE
    │ • Log: "Customer reopened 2+ times"
    └───────────────────┘
```

---

## 5. Escalation Reasons

### 5.1 Manual Escalation Reasons

| Code | Reason | Description |
|------|--------|-------------|
| CUSTOMER_DISSATISFIED | Customer not satisfied | Customer unhappy with proposed resolution |
| NEED_AUTHORITY | Need higher authority | Staff doesn't have approval power |
| COMPLEX_ISSUE | Complex/Technical issue | Beyond staff's expertise |
| POLICY_EXCEPTION | Policy exception needed | Requires GRO approval |
| FINANCIAL_ACTION | Financial action required | Refund/waiver needs approval |
| OTHER | Other | Free text reason |

### 5.2 Automatic Escalation Reasons

| Code | Reason | Trigger |
|------|--------|---------|
| SLA_BREACH | SLA Breached | Resolution SLA exceeded |
| SENSITIVE_CASE | Sensitive complaint | Harassment/Fraud/Legal detected |
| REPEATED_REOPEN | Customer reopened multiple times | Reopen count >= 2 |

---

## 6. De-escalation (GRO → Staff)

GRO can send case back to Staff with guidance.

### 6.1 De-escalation Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        DE-ESCALATION FLOW                                    │
└─────────────────────────────────────────────────────────────────────────────┘

    GRO reviewing escalated case
           │
           │ Decides Staff can handle with guidance
           ▼
    ┌───────────────────┐
    │ Click "Send Back" │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────────────────┐
    │      SEND BACK POPUP          │
    │                               │
    │ Assign To*: [Dropdown]        │
    │   • Original handler (Rahul) │
    │   • Select other staff       │
    │                               │
    │ Guidance*: [Required]         │
    │ ┌───────────────────────────┐ │
    │ │ Approve waiver of Rs 500. │ │
    │ │ Communicate to customer   │ │
    │ │ and close.                │ │
    │ └───────────────────────────┘ │
    │                               │
    │      [Cancel] [Send Back]     │
    └───────────────────────────────┘
              │
              ▼
    ┌───────────────────┐
    │ System:           │
    │ • Status → IN_PROGRESS
    │ • Assign to selected staff
    │ • Add GRO guidance to case
    │ • Notify Staff (In-app)
    │ • Log de-escalation
    └───────────────────┘
```

### 6.2 When GRO Should Send Back

| Scenario | Action |
|----------|--------|
| Staff needed approval → approved | Send back with "Approved, proceed" |
| Staff needed guidance → provided | Send back with instructions |
| Simple issue, staff can handle | Send back to original handler |

### 6.3 When GRO Should NOT Send Back

| Scenario | Action |
|----------|--------|
| Sensitive case (harassment, fraud) | GRO handles directly |
| Customer specifically unhappy with staff | GRO handles directly |
| Regulatory/RBI related | GRO handles directly |
| Complex financial decision | GRO handles directly |

---

## 7. GRO Actions on Escalated Case

| Action | Description | Result |
|--------|-------------|--------|
| **Resolve** | GRO resolves directly | Status → RESOLVED |
| **Send Back** | De-escalate with guidance | Status → IN_PROGRESS, assign to Staff |
| **Add Internal Note** | Add guidance without sending back | Case stays with GRO |
| **Request Info** | Need more info from customer | Status → AWAIT_CUSTOMER |
| **Close** | Direct closure (rare) | Status → CLOSED |

---

## 8. Escalation UI

### 8.1 Staff View - Escalate Button

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Case: BNF-2026-12345                                      Status: IN_PROGRESS│
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Customer: Ramesh Kumar                                                      │
│  Category: EMI > Duplicate Debit                                            │
│  ...                                                                         │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Actions:  [Reply] [Add Note] [Request Info] [Resolve] [⬆ Escalate] │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 8.2 GRO View - Escalated Case

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Case: BNF-2026-12345                                      Status: ESCALATED  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ⚠️ ESCALATED CASE                                                          │
│  ────────────────────────────────────────────────────────────               │
│  Escalated By: Rahul (Support Staff)                                        │
│  Escalated At: 20-Nov-2026, 2:30 PM                                         │
│  Reason: Need higher authority - Customer requesting full waiver            │
│                                                                              │
│  Previous Handler Notes:                                                     │
│  "Customer paid EMI twice due to bank glitch. Verified from LMS.            │
│   Customer wants full refund + compensation. I can approve refund           │
│   but compensation needs GRO approval."                                      │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Actions:  [Reply] [Add Note] [Resolve] [Send Back ↩]               │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 8.3 GRO Dashboard - Escalated Cases Widget

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         ESCALATED CASES (8)                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  │ Case ID        │ Category       │ Reason           │ SLA      │ Age    │ │
│  │────────────────│────────────────│──────────────────│──────────│────────│ │
│  │ BNF-2026-12345 │ Duplicate EMI  │ Need Authority   │ 🟢 5 days│ 2 hrs  │ │
│  │ BNF-2026-12346 │ Harassment     │ Sensitive        │ 🟢 6 days│ 1 hr   │ │
│  │ BNF-2026-12347 │ Payment Issue  │ SLA Breach       │ 🔴 -1 day│ 3 days │ │
│  │ BNF-2026-12348 │ Charges        │ Customer Unhappy │ 🟡 1 day │ 4 hrs  │ │
│  │ ...                                                                      │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 9. Escalation Notifications

| Event | To | Channel |
|-------|-----|---------|
| Case escalated (manual) | GRO | In-app + Email |
| Case escalated (auto) | GRO + Original Staff | In-app + Email |
| Case de-escalated | Assigned Staff | In-app |
| Sensitive case received | GRO | In-app + Email (immediate) |

---

## 10. Escalation Data Model

### 10.1 Escalation History Table

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| case_id | UUID | Reference to case |
| type | ENUM | ESCALATION, DE_ESCALATION |
| trigger | ENUM | MANUAL, SLA_BREACH, SENSITIVE, REOPEN |
| reason_code | String | Reason code |
| reason_text | Text | Additional notes |
| from_user_id | UUID | Who escalated (or system) |
| to_user_id | UUID | GRO who received |
| guidance | Text | GRO guidance (for de-escalation) |
| created_at | Timestamp | When |

### 10.2 Case Fields for Escalation

| Field | Type | Description |
|-------|------|-------------|
| is_escalated | Boolean | Currently escalated? |
| escalation_count | Integer | How many times escalated |
| escalated_at | Timestamp | When escalated |
| escalated_by | UUID | Who escalated |
| escalation_reason | String | Reason code |
| is_sensitive | Boolean | Sensitive case flag |
| reopen_count | Integer | How many times reopened |

---

## 11. Escalation Metrics

| Metric | Description | Used For |
|--------|-------------|----------|
| Escalation Rate | % of cases escalated | Staff performance |
| Avg Time to Escalate | How long before escalation | Process improvement |
| De-escalation Rate | % sent back by GRO | Training needs |
| Escalation by Reason | Breakdown by reason | Root cause analysis |
| Repeat Escalation | Same case escalated twice | Quality issues |

---

## 12. Business Rules

### Rule 1: Escalation Reason is Mandatory
- Manual escalation requires reason selection
- Cannot escalate without reason

### Rule 2: Sensitive = Always GRO
- Harassment, Fraud, Legal cases always go to GRO
- Cannot be handled by regular staff

### Rule 3: SLA Breach = Auto Escalate
- System automatically escalates when SLA breaches
- No manual intervention needed

### Rule 4: De-escalation Requires Guidance
- GRO cannot send back without providing guidance
- Guidance is visible to staff

### Rule 5: Escalation History Preserved
- All escalations and de-escalations logged
- Full audit trail maintained

### Rule 6: No Customer-Initiated Escalation
- Customers cannot escalate via system
- Must visit branch for physical escalation

### Rule 7: Repeated Reopen = Auto Escalate
- If customer reopens case 2+ times
- System auto-escalates to GRO

---

## 13. Escalation vs Other Workflows

| Workflow | How Escalation Interacts |
|----------|-------------------------|
| **Case Lifecycle** | Escalation changes status to ESCALATED |
| **SLA Engine** | SLA breach triggers auto-escalation |
| **Assignment** | Escalated cases go to GRO Queue |
| **Notification** | GRO notified via In-app + Email |

---

## 14. Visual: Complete Escalation Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      COMPLETE ESCALATION FLOW                                │
└─────────────────────────────────────────────────────────────────────────────┘

                              Case in Progress
                                    │
            ┌───────────────────────┼───────────────────────┐
            │                       │                       │
            ▼                       ▼                       ▼
    ┌───────────────┐      ┌───────────────┐      ┌───────────────┐
    │ Staff clicks  │      │ SLA Breaches  │      │ Sensitive     │
    │ "Escalate"    │      │ (Auto)        │      │ Detected      │
    └───────┬───────┘      └───────┬───────┘      └───────┬───────┘
            │                      │                      │
            │    ┌─────────────────┴──────────────────────┘
            │    │
            ▼    ▼
    ┌─────────────────────┐
    │ Case → ESCALATED    │
    │ Route → GRO Queue   │
    │ Notify → GRO        │
    └──────────┬──────────┘
               │
               ▼
    ┌─────────────────────┐
    │ GRO Reviews Case    │
    └──────────┬──────────┘
               │
       ┌───────┴───────┐
       │               │
       ▼               ▼
┌─────────────┐  ┌─────────────┐
│ Resolve     │  │ Send Back   │
│ Directly    │  │ to Staff    │
└──────┬──────┘  └──────┬──────┘
       │                │
       ▼                ▼
┌─────────────┐  ┌─────────────┐
│ Status:     │  │ Status:     │
│ RESOLVED    │  │ IN_PROGRESS │
│             │  │ + Guidance  │
└─────────────┘  └──────┬──────┘
                        │
                        ▼
                ┌─────────────┐
                │ Staff works │
                │ with GRO    │
                │ guidance    │
                └──────┬──────┘
                       │
                       ▼
                ┌─────────────┐
                │ RESOLVED    │
                └─────────────┘
```

---

## Summary

| Aspect | Details |
|--------|---------|
| Levels | 2 (Staff → GRO) |
| Manual Trigger | Staff clicks Escalate with reason |
| Auto Triggers | SLA Breach, Sensitive Case, Repeated Reopen |
| Customer Escalation | Not allowed (visit branch) |
| De-escalation | GRO can send back with guidance |
| Notifications | In-app + Email to GRO |

**BRD Verified:** FR-018 (Escalation Matrix), Sensitive case handling, SLA breach escalation

---

*Document Version: 1.0*
*Last Updated: 2026-11-20*
*Status: Complete*
