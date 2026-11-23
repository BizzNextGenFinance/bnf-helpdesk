# System Workflow 1: Case Lifecycle

## Overview
This document defines how a case (complaint/ticket) moves through different statuses from creation to closure.

---

## 1. What is a Case?

| Term | Meaning |
|------|---------|
| Case | A customer complaint or service request tracked in system |
| Ticket | Same as Case (used interchangeably) |
| Case ID | Unique identifier (e.g., BNF-2026-00001) |

---

## 2. Case Statuses (MVP)

| Status | Code | Description | BRD Reference |
|--------|------|-------------|---------------|
| **New** | NEW | Just received, not yet processed | FR-013 |
| **Acknowledged** | ACK | Reference number sent to customer | FR-013 |
| **Assigned** | ASSIGNED | Allocated to Support Staff | FR-013 |
| **In Progress** | IN_PROGRESS | Under investigation | FR-013 |
| **Awaiting Customer** | AWAIT_CUSTOMER | Need info from customer | FR-013 |
| **Awaiting Internal** | AWAIT_INTERNAL | Waiting for other BNF department | FR-013 |
| **Awaiting External** | AWAIT_EXTERNAL | Waiting for bank/payment partner/vendor | FR-013 |
| **Pending Approval** | PENDING_APPROVAL | Resolution needs GRO approval | FR-019 |
| **Escalated** | ESCALATED | Sent to GRO | FR-013 |
| **Resolved** | RESOLVED | Action taken, pending customer confirmation | FR-013 |
| **Closed** | CLOSED | Case completed | FR-013 |
| **Reopened** | REOPENED | Customer raised again after resolution | FR-013, FR-021 |
| **Withdrawal Requested** | WITHDRAW_REQ | Customer wants to withdraw | FR-034 |
| **Withdrawn** | WITHDRAWN | Withdrawal approved, case closed | FR-034 |

---

## 3. Status Flow Diagram

```
                              ┌──────────────────────────────────────────────┐
                              │                                              │
                              ▼                                              │
┌───────┐    ┌──────────────┐    ┌──────────┐    ┌─────────────┐            │
│  NEW  │───►│ ACKNOWLEDGED │───►│ ASSIGNED │───►│ IN_PROGRESS │            │
└───────┘    └──────────────┘    └──────────┘    └──────┬──────┘            │
   │                                                    │                   │
   │ (Sensitive)                    ┌──────────┬────────┼────────┬──────────┤
   │                                │          │        │        │          │
   │                                ▼          ▼        ▼        ▼          ▼
   │                    ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
   │                    │   AWAIT     │ │   AWAIT     │ │   AWAIT     │ │ WITHDRAW    │
   │                    │  CUSTOMER   │ │  INTERNAL   │ │  EXTERNAL   │ │   _REQ      │
   │                    └──────┬──────┘ └──────┬──────┘ └──────┬──────┘ └──────┬──────┘
   │                           │               │               │               │
   │                           └───────────────┴───────────────┘               │
   │                                           │                               │
   │                                           ▼                               ▼
   │                              ┌─────────────────┐                 ┌───────────────┐
   │                              │ PENDING_APPROVAL│                 │   WITHDRAWN   │
   │                              └────────┬────────┘                 └───────────────┘
   │                                       │
   │         ┌─────────────────────────────┼─────────────────────────────┐
   │         │                             │                             │
   │         ▼                             ▼                             │
   │    ┌──────────┐               ┌──────────────┐                      │
   └───►│ ESCALATED│               │   RESOLVED   │                      │
        └────┬─────┘               └───────┬──────┘                      │
             │                             │                             │
             │                             ▼                             │
             │                      ┌──────────────┐                     │
             │                      │   CLOSED     │◄────────────────────┘
             │                      └───────┬──────┘
             │                              │
             │                              │ (Customer unhappy)
             │                              ▼
             │                      ┌──────────────┐
             └─────────────────────►│   REOPENED   │
                                    └──────────────┘
```

**Note:** AWAIT_EXTERNAL is used when waiting for response from:
- Bank (payment verification, refund processing)
- Payment gateway/partner
- Third-party vendor

---

## 4. Status Transition Rules

### Who Can Change Status?

| From Status | To Status | Who Can Change | Trigger |
|-------------|-----------|----------------|---------|
| NEW | ACKNOWLEDGED | System | Auto (on case creation) |
| NEW | ESCALATED | System | Auto (if sensitive complaint) |
| ACKNOWLEDGED | ASSIGNED | System | Auto (assignment rules) |
| ASSIGNED | IN_PROGRESS | Support Staff | Manual (starts working) |
| IN_PROGRESS | AWAIT_CUSTOMER | Support Staff | Manual (needs info from customer) |
| IN_PROGRESS | AWAIT_INTERNAL | Support Staff | Manual (needs input from BNF dept) |
| IN_PROGRESS | AWAIT_EXTERNAL | Support Staff | Manual (needs input from bank/vendor) |
| IN_PROGRESS | PENDING_APPROVAL | Support Staff | Manual (resolution needs approval) |
| IN_PROGRESS | RESOLVED | Support Staff | Manual (no approval needed) |
| IN_PROGRESS | ESCALATED | Support Staff | Manual (escalate to GRO) |
| IN_PROGRESS | WITHDRAW_REQ | System | Customer requests withdrawal |
| AWAIT_CUSTOMER | IN_PROGRESS | System | Auto (customer responds) |
| AWAIT_INTERNAL | IN_PROGRESS | Support Staff | Manual (got internal response) |
| AWAIT_EXTERNAL | IN_PROGRESS | Support Staff | Manual (got bank/vendor response) |
| PENDING_APPROVAL | RESOLVED | GRO | Approve resolution |
| PENDING_APPROVAL | IN_PROGRESS | GRO | Reject resolution |
| ESCALATED | RESOLVED | GRO | GRO resolves directly |
| ESCALATED | IN_PROGRESS | GRO | GRO sends back to staff |
| RESOLVED | CLOSED | System | Auto (customer confirms) or GRO |
| RESOLVED | REOPENED | System | Customer not satisfied |
| WITHDRAW_REQ | WITHDRAWN | Support Staff/GRO | Approve withdrawal |
| WITHDRAW_REQ | IN_PROGRESS | Support Staff/GRO | Reject withdrawal |
| REOPENED | IN_PROGRESS | System | Auto (restarts investigation) |
| CLOSED | REOPENED | System | Customer reopens |

---

## 5. Allowed Transitions (Grouped by From Status)

### From: NEW
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| ACKNOWLEDGED     | ✅ Yes  | Auto - system generates Case ID |
| ESCALATED        | ✅ Yes  | Auto - if sensitive complaint   |
| All Others       | ❌ No   | Must go through ACK first       |

### From: ACKNOWLEDGED
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| ASSIGNED         | ✅ Yes  | Auto - assignment rules         |
| All Others       | ❌ No   | Must be assigned first          |

### From: ASSIGNED
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| IN_PROGRESS      | ✅ Yes  | Manual - staff starts working   |
| All Others       | ❌ No   | Must start investigation first  |

### From: IN_PROGRESS (Most transitions happen from here)
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| AWAIT_CUSTOMER   | ✅ Yes  | Need info from customer         |
| AWAIT_INTERNAL   | ✅ Yes  | Need input from BNF department  |
| AWAIT_EXTERNAL   | ✅ Yes  | Need input from bank/vendor     |
| PENDING_APPROVAL | ✅ Yes  | Resolution needs GRO approval   |
| RESOLVED         | ✅ Yes  | No approval needed              |
| ESCALATED        | ✅ Yes  | Escalate to GRO                 |
| WITHDRAW_REQ     | ✅ Yes  | Customer requests withdrawal    |

### From: AWAIT_CUSTOMER
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| IN_PROGRESS      | ✅ Yes  | Auto - customer responds        |
| ESCALATED        | ✅ Yes  | If issue needs escalation       |
| WITHDRAW_REQ     | ✅ Yes  | Customer wants to withdraw      |

### From: AWAIT_INTERNAL
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| IN_PROGRESS      | ✅ Yes  | Got internal response           |
| ESCALATED        | ✅ Yes  | If issue needs escalation       |

### From: AWAIT_EXTERNAL
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| IN_PROGRESS      | ✅ Yes  | Got bank/vendor response        |
| ESCALATED        | ✅ Yes  | If issue needs escalation       |

### From: PENDING_APPROVAL
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| RESOLVED         | ✅ Yes  | GRO approves resolution         |
| IN_PROGRESS      | ✅ Yes  | GRO rejects - needs rework      |

### From: ESCALATED
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| IN_PROGRESS      | ✅ Yes  | GRO sends back to staff         |
| RESOLVED         | ✅ Yes  | GRO resolves directly           |
| CLOSED           | ✅ Yes  | GRO closes directly             |

### From: RESOLVED
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| CLOSED           | ✅ Yes  | Customer confirms satisfied     |
| REOPENED         | ✅ Yes  | Customer not satisfied          |

### From: CLOSED
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| REOPENED         | ✅ Yes  | Within reopen window (30 days)  |

### From: REOPENED
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| ASSIGNED         | ✅ Yes  | System reassigns                |
| IN_PROGRESS      | ✅ Yes  | Direct to investigation         |
| ESCALATED        | ✅ Yes  | If needs GRO attention          |

### From: WITHDRAW_REQ
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| WITHDRAWN        | ✅ Yes  | Approval granted                |
| IN_PROGRESS      | ✅ Yes  | Rejection - investigate why     |

### From: WITHDRAWN
| To Status        | Allowed | Notes                          |
|------------------|---------|--------------------------------|
| (None)           | ❌ No   | Terminal state - case closed    |

---

## 6. Automatic Transitions

These happen without manual intervention:

| Trigger | From | To | Condition |
|---------|------|-----|-----------|
| Case Created | - | NEW | Always |
| Case Created | NEW | ACK | Immediate (system generates Case ID) |
| Case Created (Sensitive) | NEW | ESCALATED | Category = Harassment/Fraud/Legal |
| Assignment Complete | ACK | ASSIGNED | Assignment rules applied |
| Customer Responds | AWAIT_CUSTOMER | IN_PROGRESS | Message received from customer |
| Customer Confirms | RESOLVED | CLOSED | Customer says satisfied |
| Customer Unhappy | RESOLVED | REOPENED | Customer says not satisfied |
| Customer Requests Reopen | CLOSED | REOPENED | Within reopen window |
| Reopen Processed | REOPENED | ASSIGNED | System reassigns |

---

## 7. Status Change Events

When status changes, system should emit events for:

| Event | Triggered When | Used For |
|-------|----------------|----------|
| `case.created` | New case | Start SLA timers, send ack |
| `case.assigned` | Assigned to staff | Notify staff |
| `case.escalated` | Escalated to GRO | Notify GRO, pause SLA |
| `case.resolved` | Resolution submitted | Send to customer, request CSAT |
| `case.closed` | Case closed | Stop SLA, update reports |
| `case.reopened` | Case reopened | Restart SLA, notify team |
| `case.status_changed` | Any status change | Audit log, history tracking |
| `case.withdrawal_requested` | Withdrawal requested | Notify approver |
| `case.withdrawn` | Withdrawal approved | Stop SLA, close case |

---

## 8. Status History Tracking

Every status change must be recorded:

| Field | Description |
|-------|-------------|
| case_id | Which case |
| from_status | Previous status |
| to_status | New status |
| changed_by | User ID (or "SYSTEM") |
| changed_at | Timestamp |
| reason | Why changed (optional) |
| notes | Additional notes |

---

## 9. Business Rules

### Rule 1: No Skipping Statuses
- Cannot go from NEW directly to IN_PROGRESS
- Must follow: NEW → ACK → ASSIGNED → IN_PROGRESS

### Rule 2: Sensitive Cases Bypass
- Harassment, Fraud, Legal complaints skip normal queue
- NEW → ESCALATED (directly to GRO)

### Rule 3: Withdrawal Needs Approval
- Customer cannot directly close their complaint
- Must go through WITHDRAW_REQ → WITHDRAWN

### Rule 4: Closed Can Be Reopened
- Within a time window (e.g., 30 days)
- After 30 days, customer must raise new complaint

### Rule 5: Resolution Approval
- Financial actions (refund, waiver) need GRO approval
- Simple resolutions can be done by Support Staff

### Rule 6: Only Forward Movement
- Cannot go backwards (e.g., RESOLVED → IN_PROGRESS) except:
  - PENDING_APPROVAL → IN_PROGRESS (rejection)
  - RESOLVED → REOPENED (customer unhappy)

---

## 10. Visual: Happy Path

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         HAPPY PATH (Normal Complaint)                        │
└─────────────────────────────────────────────────────────────────────────────┘

Customer raises          System               Staff picks up        Staff
complaint                acknowledges         case                  investigates
    │                        │                    │                     │
    ▼                        ▼                    ▼                     ▼
┌───────┐  Auto      ┌──────────────┐  Auto  ┌──────────┐  Manual  ┌───────────┐
│  NEW  │ ─────────► │ ACKNOWLEDGED │ ─────► │ ASSIGNED │ ───────► │IN_PROGRESS│
└───────┘  (instant) └──────────────┘        └──────────┘          └─────┬─────┘
                                                                         │
                                                                         │
           Customer                    Staff submits                     │
           confirms                    resolution                        │
              │                            │                             │
              ▼                            ▼                             │
         ┌────────┐   Customer OK    ┌──────────┐    Resolve           │
         │ CLOSED │ ◄─────────────── │ RESOLVED │ ◄─────────────────────┘
         └────────┘                  └──────────┘

Timeline: ~3-5 days (depends on SLA)
```

---

## 11. Visual: Escalation Path

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         ESCALATION PATH                                      │
└─────────────────────────────────────────────────────────────────────────────┘

                    Staff cannot resolve
                    OR customer unhappy
                    OR sensitive case
                           │
                           ▼
┌───────────┐        ┌───────────┐        ┌──────────┐        ┌────────┐
│IN_PROGRESS│ ─────► │ ESCALATED │ ─────► │ RESOLVED │ ─────► │ CLOSED │
└───────────┘        └─────┬─────┘        └──────────┘        └────────┘
                           │
                           │ GRO sends back
                           │ with guidance
                           ▼
                    ┌───────────┐
                    │IN_PROGRESS│ (back to staff)
                    └───────────┘
```

---

## 12. Visual: Withdrawal Path

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         WITHDRAWAL PATH                                      │
└─────────────────────────────────────────────────────────────────────────────┘

Customer says                Staff/GRO              Case closed
"I want to withdraw"         reviews                (not resolved)
       │                        │                       │
       ▼                        ▼                       ▼
┌───────────┐  Request   ┌──────────────┐  Approve  ┌───────────┐
│IN_PROGRESS│ ─────────► │WITHDRAW_REQ  │ ────────► │ WITHDRAWN │
└───────────┘            └──────┬───────┘           └───────────┘
                                │
                                │ Reject (suspicious)
                                ▼
                         ┌───────────┐
                         │IN_PROGRESS│ (investigate why)
                         └───────────┘
```

---

## Summary

| Aspect | Count |
|--------|-------|
| Total Statuses | 14 |
| Auto Transitions | 8 |
| Manual Transitions | 17 |
| Events Emitted | 9 |
| Terminal Statuses | 2 (CLOSED, WITHDRAWN) |

**BRD Verified:** All statuses from FR-013 included, plus PENDING_APPROVAL (FR-019), WITHDRAWAL_REQUESTED & WITHDRAWN (FR-034).

---

*Document Version: 1.0*
*Last Updated: 2026-11-20*
*Status: Complete*
