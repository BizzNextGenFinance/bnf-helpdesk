# System Workflow 4: Assignment Rules

## Overview
This document defines how cases are assigned to queues and staff members.

**BRD Reference:** FR-011, FR-012

---

## 1. Assignment Approach (MVP)

**Queue-based (Agent Picks)** - Simple approach for MVP.

```
Case Created
     │
     ▼
System determines Category
     │
     ▼
Route to appropriate Queue
     │
     ▼
Case visible to all agents in that Queue
     │
     ▼
Agent picks case from queue
     │
     ▼
Case assigned to that agent
```

**Why this approach:**
- Simple to implement
- Agents self-manage workload
- GRO can reassign if needed
- No complex workload algorithms

**Deferred to Release 2:**
- Workload-based auto-assignment
- Skill-based routing
- Geography-based routing

---

## 2. Queues (MVP)

| Queue | Purpose | Members |
|-------|---------|---------|
| **EMI Queue** | EMI and payment related issues | Support Staff (EMI team) |
| **Loan Queue** | Loan application, disbursement, NOC | Support Staff (Loan team) |
| **Charges Queue** | Interest, fees, penalties | Support Staff (Charges team) |
| **General Queue** | General queries, uncategorized | Support Staff (General) |
| **GRO Queue** | Sensitive cases, escalations | GRO only |

---

## 3. Category to Queue Mapping

| Domain | Category | Subcategory | Routes To |
|--------|----------|-------------|-----------|
| EMI/Payment | EMI Debit | Duplicate Debit | EMI Queue |
| EMI/Payment | EMI Debit | Wrong Amount | EMI Queue |
| EMI/Payment | EMI Debit | Not Reflected | EMI Queue |
| EMI/Payment | Payment Issues | Payment Failed | EMI Queue |
| EMI/Payment | Payment Issues | Payment Not Updated | EMI Queue |
| Loan | Application Status | - | Loan Queue |
| Loan | Disbursement | - | Loan Queue |
| Loan | Foreclosure | - | Loan Queue |
| Loan | NOC Request | - | Loan Queue |
| Charges | Interest Rate | - | Charges Queue |
| Charges | Processing Fee | - | Charges Queue |
| Charges | Penalty | - | Charges Queue |
| General | Other | - | General Queue |
| **Sensitive** | Harassment | - | **GRO Queue** |
| **Sensitive** | Fraud | - | **GRO Queue** |
| **Sensitive** | Legal/RBI | - | **GRO Queue** |

---

## 4. Assignment Flow

### 4.1 Normal Case Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         NORMAL CASE ASSIGNMENT                               │
└─────────────────────────────────────────────────────────────────────────────┘

    Case Created (by AI or manually)
                │
                ▼
    ┌───────────────────┐
    │ System reads      │
    │ Category from case│
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Lookup: Category  │
    │ → Queue mapping   │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Case added to     │
    │ Queue             │
    │ Status: ASSIGNED  │
    │ (to queue, not    │
    │  individual yet)  │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ All agents in     │
    │ queue can see case│
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Agent clicks      │
    │ "Pick Case"       │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Case assigned to  │
    │ that agent        │
    │ Status: ASSIGNED  │
    │ (to individual)   │
    └───────────────────┘
```

### 4.2 Sensitive Case Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       SENSITIVE CASE ASSIGNMENT                              │
└─────────────────────────────────────────────────────────────────────────────┘

    Case Created with Sensitive flag
    (Harassment, Fraud, Legal, RBI)
                │
                ▼
    ┌───────────────────┐
    │ System detects    │
    │ SENSITIVE category│
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Bypass normal     │
    │ queue routing     │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Route directly to │
    │ GRO Queue         │
    │ Priority: HIGH    │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ GRO notified      │
    │ immediately       │
    └───────────────────┘
```

### 4.3 Escalation Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         ESCALATION ASSIGNMENT                                │
└─────────────────────────────────────────────────────────────────────────────┘

    Support Staff escalates case
                │
                ▼
    ┌───────────────────┐
    │ Case removed from │
    │ current queue     │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Case added to     │
    │ GRO Queue         │
    │ Status: ESCALATED │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ GRO notified      │
    │ Escalation reason │
    │ attached          │
    └───────────────────┘
```

---

## 5. Queue Visibility Rules

| Role | Can See |
|------|---------|
| Support Staff | Only their assigned queue(s) |
| GRO | All queues + GRO Queue |
| Admin | None (Admin doesn't handle cases) |

**Example:**

| Staff | Assigned To | Sees Cases In |
|-------|-------------|---------------|
| Rahul | EMI Queue | EMI Queue only |
| Priya | EMI Queue, Charges Queue | EMI + Charges |
| Amit (GRO) | GRO Queue | All Queues |

---

## 6. Pick Case Rules

### 6.1 Who Can Pick

| Queue | Who Can Pick |
|-------|--------------|
| EMI Queue | Staff assigned to EMI Queue |
| Loan Queue | Staff assigned to Loan Queue |
| Charges Queue | Staff assigned to Charges Queue |
| General Queue | Staff assigned to General Queue |
| GRO Queue | GRO only |

### 6.2 Pick Case Action

When agent clicks "Pick Case":

| Step | Action |
|------|--------|
| 1 | Check if agent is in that queue |
| 2 | Check if case is not already picked |
| 3 | Assign case to agent |
| 4 | Update status: ASSIGNED (to individual) |
| 5 | Record: assigned_to, assigned_at |
| 6 | Remove from queue view for others |

---

## 7. Reassignment (FR-012)

GRO can reassign cases with mandatory reason.

### 7.1 When to Reassign

| Scenario | Action |
|----------|--------|
| Agent overloaded | Reassign to less busy agent |
| Agent on leave | Reassign to available agent |
| Wrong assignment | Reassign to correct queue/agent |
| Needs specialist | Reassign to skilled agent |

### 7.2 Reassignment Flow

```
GRO opens case
       │
       ▼
Clicks "Reassign"
       │
       ▼
┌───────────────────────────┐
│     REASSIGN POPUP        │
│                           │
│ New Assignee: [Dropdown]  │
│   • Rahul (EMI Queue)     │
│   • Priya (EMI Queue)     │
│   • Move to Loan Queue    │
│                           │
│ Reason*: [Required]       │
│ ┌───────────────────────┐ │
│ │ Agent on leave        │ │
│ └───────────────────────┘ │
│                           │
│      [Cancel] [Submit]    │
└───────────────────────────┘
       │
       ▼
System:
  • Updates assigned_to
  • Logs reassignment with reason
  • Notifies new assignee
  • Notifies old assignee (if any)
```

### 7.3 Reassignment Audit

| Field | Description |
|-------|-------------|
| case_id | Which case |
| from_assignee | Previous owner (null if from queue) |
| to_assignee | New owner |
| from_queue | Previous queue |
| to_queue | New queue (if changed) |
| reason | Why reassigned (mandatory) |
| reassigned_by | Who did it (GRO) |
| reassigned_at | When |

---

## 8. Assignment Data Model

### 8.1 Queue Table

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| name | String | "EMI Queue" |
| code | String | "EMI_QUEUE" |
| description | String | What this queue handles |
| is_active | Boolean | Active or not |
| created_at | Timestamp | When created |

### 8.2 Queue Members Table

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| queue_id | UUID | Reference to queue |
| user_id | UUID | Reference to staff |
| added_at | Timestamp | When added to queue |
| added_by | UUID | Who added them |
| is_active | Boolean | Currently in queue |

### 8.3 Category-Queue Mapping Table

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| category_id | UUID | Reference to category |
| queue_id | UUID | Reference to queue |
| is_sensitive | Boolean | Direct to GRO? |
| priority | ENUM | HIGH, MEDIUM, LOW |

### 8.4 Case Assignment Fields

| Field | Type | Description |
|-------|------|-------------|
| assigned_queue_id | UUID | Which queue |
| assigned_to | UUID | Which agent (null if unpicked) |
| assigned_at | Timestamp | When assigned |
| picked_at | Timestamp | When agent picked (null if unpicked) |
| picked_by | UUID | Who picked (same as assigned_to usually) |

---

## 9. Queue Dashboard

### 9.1 Agent View

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         MY QUEUE: EMI Queue                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Unassigned Cases (5)                              [Refresh]                │
│  ─────────────────────────────────────────────────────────────              │
│  │ Case ID        │ Category       │ Created    │ SLA      │ Action │      │
│  │────────────────│────────────────│────────────│──────────│────────│      │
│  │ BNF-2026-12345 │ Duplicate EMI  │ 2 hrs ago  │ 🟢 6 hrs │ [Pick] │      │
│  │ BNF-2026-12346 │ Payment Failed │ 1 hr ago   │ 🟢 7 hrs │ [Pick] │      │
│  │ BNF-2026-12347 │ Wrong Amount   │ 4 hrs ago  │ 🟡 4 hrs │ [Pick] │      │
│  │ BNF-2026-12348 │ Duplicate EMI  │ 6 hrs ago  │ 🔴 BREACH│ [Pick] │      │
│  │ BNF-2026-12349 │ Not Reflected  │ 30 min ago │ 🟢 7.5hrs│ [Pick] │      │
│  └────────────────────────────────────────────────────────────────────      │
│                                                                              │
│  My Cases (3)                                                               │
│  ─────────────────────────────────────────────────────────────              │
│  │ Case ID        │ Category       │ Status      │ SLA      │              │
│  │────────────────│────────────────│─────────────│──────────│              │
│  │ BNF-2026-12340 │ Duplicate EMI  │ In Progress │ 🟢 5 hrs │              │
│  │ BNF-2026-12341 │ Payment Failed │ Await Cust  │ 🟡 2 hrs │              │
│  │ BNF-2026-12342 │ Wrong Amount   │ In Progress │ 🟢 6 hrs │              │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 9.2 GRO View

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         ALL QUEUES OVERVIEW                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  │ Queue         │ Unassigned │ In Progress │ Breached │ Total │           │
│  │───────────────│────────────│─────────────│──────────│───────│           │
│  │ EMI Queue     │     5      │      8      │    1     │  14   │           │
│  │ Loan Queue    │     3      │      5      │    0     │   8   │           │
│  │ Charges Queue │     2      │      3      │    0     │   5   │           │
│  │ General Queue │     1      │      2      │    0     │   3   │           │
│  │ GRO Queue     │     2      │      1      │    0     │   3   │           │
│  └───────────────────────────────────────────────────────────────           │
│                                                                              │
│  Sensitive/Escalated (GRO Queue)                                            │
│  ─────────────────────────────────────────────────────────────              │
│  │ Case ID        │ Type          │ Created    │ SLA      │ Action │       │
│  │────────────────│───────────────│────────────│──────────│────────│       │
│  │ BNF-2026-12350 │ Harassment    │ 1 hr ago   │ 🟢 23 hrs│ [Pick] │       │
│  │ BNF-2026-12351 │ Escalated     │ 2 hrs ago  │ 🟡 6 hrs │ [Pick] │       │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 10. Events

| Event | Triggered When | Used For |
|-------|----------------|----------|
| `case.queued` | Case added to queue | Update queue counts |
| `case.picked` | Agent picks case | Notify, update assignment |
| `case.reassigned` | GRO reassigns | Notify both agents, audit log |
| `queue.threshold` | Queue has too many unassigned | Alert GRO |

---

## 11. Business Rules

### Rule 1: One Queue per Case
- Case can only be in one queue at a time
- Reassignment moves to new queue

### Rule 2: One Owner per Case
- Case can only have one assigned agent
- Reassignment changes owner

### Rule 3: Sensitive = GRO Queue
- Harassment, Fraud, Legal → Always GRO Queue
- Cannot be assigned to regular staff

### Rule 4: Pick Requires Queue Membership
- Agent can only pick from queues they're assigned to

### Rule 5: Reassignment Audit
- Every reassignment must have reason
- All reassignments logged

---

## Summary

| Aspect | MVP Approach |
|--------|--------------|
| Assignment Method | Queue-based (Agent Picks) |
| Number of Queues | 5 (EMI, Loan, Charges, General, GRO) |
| Routing Logic | Category → Queue mapping |
| Sensitive Cases | Direct to GRO Queue |
| Workload Balancing | Manual (GRO reassigns if needed) |
| Reassignment | GRO only, with mandatory reason |

**Deferred to Release 2:**
- Auto workload balancing
- Skill-based routing
- Geography-based routing
- Round-robin assignment

**BRD Verified:** FR-011 (assignment rules - simplified for MVP), FR-012 (manual reassignment)

---

*Document Version: 1.0*
*Last Updated: 2026-11-20*
*Status: Complete*
