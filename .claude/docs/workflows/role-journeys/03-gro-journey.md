# GRO Journey - MVP

## Overview
This document describes the journey of GRO (Grievance Redressal Officer) using the Employee Portal. In MVP, GRO also handles Supervisor duties (merged role).

---

## 1. Who is GRO?

| Attribute | Detail |
|-----------|--------|
| Who | Grievance Redressal Officer (Senior person, RBI mandated) |
| Channel | Employee Portal (Web app) |
| Role | Handle escalations, approve resolutions, monitor team, regulatory cases |
| Access | Full oversight of all cases |

**Note:** In MVP, GRO also handles Supervisor duties (team monitoring, approvals).

---

## 2. Login & Authentication

Same as Support Staff:
| Step | Detail |
|------|--------|
| 1 | Enter Username + Password |
| 2 | Receive OTP on registered mobile/email |
| 3 | Enter OTP |
| 4 | Access granted to Employee Portal |

---

## 3. GRO Dashboard

| Widget | What It Shows |
|--------|---------------|
| **Escalated Cases** | Cases escalated by Support Staff |
| **Pending Approvals** | Resolutions waiting for GRO approval |
| **Withdrawal Requests** | Complaints pending withdrawal approval |
| **Team Overview** | All Support Staff - case count, SLA status |
| **SLA Alerts** | All cases at risk (Yellow/Red) across team |
| **Today's Stats** | Escalations handled, Approvals done, Closures |

---

## 4. GRO Actions

| Action | Description |
|--------|-------------|
| **View all cases** | See any case in the system |
| **Handle escalations** | Take over and resolve escalated cases |
| **Approve resolutions** | Approve/Reject pending resolutions |
| **Approve withdrawals** | Approve/Reject withdrawal requests |
| **Reassign cases** | Move case from one Staff to another |
| **Add notes** | Internal notes on any case |
| **Resolve cases** | Directly resolve (no approval needed) |
| **Close cases** | Final closure authority |
| **Monitor SLA** | View SLA status for whole team |

---

## 5. GRO Flows

### Flow 1: Handle Escalation

```
Support Staff escalates case to GRO
    │
    ▼
GRO gets notification
Case appears in "Escalated Cases" widget
    │
    ▼
GRO opens case - sees:
  - Full chat history
  - Support Staff's notes
  - Escalation reason
  - Customer & loan details
    │
    ▼
GRO decides:
    │
    ├── Handle myself → GRO responds to customer, resolves
    │
    ├── Send back with guidance → Adds notes, returns to Staff
    │
    └── Escalate further → (Future: Send to PNO/Legal)
```

---

### Flow 2: Approve Resolution

```
Support Staff submits resolution (needs approval)
    │
    ▼
Case appears in GRO's "Pending Approvals"
    │
    ▼
GRO reviews:
  - Chat history
  - Investigation notes
  - Proposed resolution
  - Root cause
    │
    ▼
GRO decides:
    │
    ├── APPROVE → Status: Resolved
    │              Customer notified
    │              CSAT request sent
    │
    └── REJECT → Adds feedback/reason
                 Returns to Support Staff for rework
                 Status: In Progress
```

---

### Flow 3: Approve Withdrawal

```
Customer requests withdrawal
Support Staff submits for approval
    │
    ▼
Case appears in GRO's "Withdrawal Requests"
    │
    ▼
GRO reviews:
  - Why customer wants to withdraw?
  - Is this a sensitive case?
  - Any red flags? (e.g., pressured to withdraw?)
    │
    ▼
GRO decides:
    │
    ├── APPROVE → Status: Withdrawn
    │              Customer notified via SMS
    │              History preserved
    │
    └── REJECT → Status back to "In Progress"
                 Contact customer to clarify
                 (e.g., suspected pressure to withdraw)
```

---

### Flow 4: Reassign Case

```
GRO sees:
  - Staff is overloaded, OR
  - Wrong assignment, OR
  - Staff on leave
    │
    ▼
GRO opens case
Clicks "Reassign"
    │
    ▼
Popup:
  - Select new assignee (dropdown of Support Staff)
  - Reason for reassignment (mandatory)
    │
    ▼
GRO submits
    │
    ▼
System:
  - Case moves to new Staff's queue
  - Old Staff loses access
  - New Staff gets notification
  - Audit trail records reassignment with reason
```

---

## 6. Access Control

### What GRO CAN Do:

| Action | Allowed |
|--------|---------|
| View all cases | Yes |
| Handle escalations | Yes |
| Approve/Reject resolutions | Yes |
| Approve/Reject withdrawals | Yes |
| Reassign cases | Yes |
| Resolve cases directly | Yes |
| Close cases | Yes |
| Add notes to any case | Yes |
| View team SLA dashboard | Yes |

### What GRO CANNOT Do:

| Action | Who Can |
|--------|---------|
| Configure system settings | Admin |
| Manage users | Admin |
| Manage knowledge base | Admin |
| Configure SLA rules | Admin |

---

## 7. Case Assignment (As Per BRD)

GRO does NOT manually assign every case. System auto-assigns.

### Automatic Assignment Flow:

```
Customer raises complaint OR AI requests handoff
    │
    ▼
System creates case
    │
    ▼
System AUTO-ASSIGNS based on rules:
  - Category → Which queue?
  - Product → Which team?
  - Branch/Geography → Which region?
  - Skill → Who can handle?
  - Workload → Who is least busy?
    │
    ▼
Case assigned to specific Support Staff
```

### GRO's Role in Assignment:

| Scenario | GRO Action |
|----------|------------|
| Normal assignment | System handles automatically |
| Wrong assignment | GRO reassigns to correct person |
| Staff overloaded | GRO rebalances workload |
| Sensitive case | System routes directly to GRO |
| Escalation | Comes to GRO automatically |

---

## 8. Sensitive Cases - Direct to GRO

Some cases bypass Support Staff and go directly to GRO:

| Case Type | Routed To |
|-----------|-----------|
| Harassment allegation | GRO directly |
| Fraud complaint | GRO directly |
| Legal threat | GRO directly |
| RBI/Ombudsman complaint | GRO directly |
| Regulatory matter | GRO directly |

---

## 9. Deferred to Release 2

| Feature | Deferred |
|---------|----------|
| Ageing buckets dashboard | R2 |
| Regulatory due dates tracking | R2 |
| Repeat complaints view | R2 (needs duplicate detection) |
| Quality review workflow | R2 |
| Advanced analytics | R2 |

---

## Summary - GRO MVP

| # | Feature | MVP |
|---|---------|-----|
| 1 | Dashboard with escalations, approvals, withdrawals | Yes |
| 2 | View all cases | Yes |
| 3 | Handle escalations | Yes |
| 4 | Approve/Reject resolutions | Yes |
| 5 | Approve/Reject withdrawals | Yes |
| 6 | Reassign cases | Yes |
| 7 | Resolve cases directly | Yes |
| 8 | Team overview (basic) | Yes |
| 9 | SLA alerts | Yes |

---

## 10. Visual Workflow Diagrams

### Diagram 1: GRO Dashboard Overview

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                              GRO DASHBOARD                                               │
└─────────────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                          │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐ │
│  │ ESCALATED CASES  │  │ PENDING          │  │ WITHDRAWAL       │  │ SLA ALERTS       │ │
│  │                  │  │ APPROVALS        │  │ REQUESTS         │  │                  │ │
│  │    🔴 5          │  │    🟡 3          │  │    🟠 2          │  │  🔴 Red: 4       │ │
│  │                  │  │                  │  │                  │  │  🟡 Yellow: 7    │ │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘  └──────────────────┘ │
│                                                                                          │
│  ┌─────────────────────────────────────────────────────────────────────────────────────┐ │
│  │                          TEAM OVERVIEW                                              │ │
│  ├──────────────────┬────────────┬────────────┬────────────┬───────────────────────────┤ │
│  │ Staff Name       │ Active     │ Resolved   │ SLA Status │ Workload                  │ │
│  │                  │ Cases      │ Today      │            │                           │ │
│  ├──────────────────┼────────────┼────────────┼────────────┼───────────────────────────┤ │
│  │ Rahul Sharma     │ 12         │ 5          │ 🟢 Good    │ ████████░░ 80%            │ │
│  │ Priya Patel      │ 8          │ 7          │ 🟡 At Risk │ ██████░░░░ 60%            │ │
│  │ Amit Kumar       │ 15         │ 3          │ 🔴 Breach  │ ██████████ 100%           │ │
│  └──────────────────┴────────────┴────────────┴────────────┴───────────────────────────┘ │
│                                                                                          │
│  ┌─────────────────────────────────────────────────────────────────────────────────────┐ │
│  │                          TODAY'S STATS                                              │ │
│  │  Escalations Handled: 8    │    Approvals Done: 12    │    Cases Closed: 15        │ │
│  └─────────────────────────────────────────────────────────────────────────────────────┘ │
│                                                                                          │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### Diagram 2: GRO Overall Workflow

```
┌─────────────────────────────────────────────────────────────────────┐
│                         GRO DAILY WORKFLOW                           │
└─────────────────────────────────────────────────────────────────────┘

                    ┌───────────────────┐
                    │  Login            │
                    │  (User+Pass+OTP)  │
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │   View Dashboard  │
                    └─────────┬─────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│  ESCALATIONS  │    │   APPROVALS   │    │  WITHDRAWALS  │
│  (Priority 1) │    │  (Priority 2) │    │  (Priority 3) │
└───────┬───────┘    └───────┬───────┘    └───────┬───────┘
        │                    │                    │
        ▼                    ▼                    ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│ Handle        │    │ Review &      │    │ Review &      │
│ Escalated     │    │ Approve/Reject│    │ Approve/Reject│
│ Cases         │    │ Resolutions   │    │ Withdrawals   │
└───────────────┘    └───────────────┘    └───────────────┘
        │                    │                    │
        └────────────────────┼────────────────────┘
                             │
                             ▼
                    ┌───────────────────┐
                    │  Monitor Team     │
                    │  • SLA Alerts     │
                    │  • Workload       │
                    │  • Reassign if    │
                    │    needed         │
                    └───────────────────┘
```

---

### Diagram 3: Handle Escalation Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    GRO - HANDLE ESCALATION                           │
└─────────────────────────────────────────────────────────────────────┘

              Support Staff escalates case
                          │
                          ▼
              ┌───────────────────┐
              │ GRO Notification  │
              │ Case appears in   │
              │ "Escalated Cases" │
              └─────────┬─────────┘
                        │
                        ▼
              ┌───────────────────┐
              │ GRO Opens Case    │
              │                   │
              │ Views:            │
              │ • Chat history    │
              │ • Staff notes     │
              │ • Escalation      │
              │   reason          │
              │ • Customer &      │
              │   loan details    │
              └─────────┬─────────┘
                        │
                        ▼
              ┌───────────────────┐
              │ GRO DECIDES       │
              └─────────┬─────────┘
                        │
        ┌───────────────┼───────────────┐
        │               │               │
        ▼               ▼               ▼
┌───────────────┐ ┌───────────────┐ ┌───────────────┐
│ HANDLE        │ │ SEND BACK     │ │ ESCALATE      │
│ MYSELF        │ │ WITH GUIDANCE │ │ FURTHER       │
│               │ │               │ │ (Future)      │
│ GRO responds  │ │ Add notes,    │ │               │
│ to customer   │ │ return to     │ │ To PNO/Legal  │
│ directly      │ │ Support Staff │ │               │
└───────┬───────┘ └───────┬───────┘ └───────────────┘
        │                 │
        ▼                 ▼
┌───────────────┐ ┌───────────────┐
│ RESOLVED      │ │ Back to Staff │
│ by GRO        │ │ In Progress   │
└───────────────┘ └───────────────┘
```

---

### Diagram 4: Approve Resolution Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    GRO - APPROVE RESOLUTION                          │
└─────────────────────────────────────────────────────────────────────┘

        Support Staff submits resolution
        (with "Needs GRO Approval" checked)
                        │
                        ▼
              ┌───────────────────┐
              │ Case appears in   │
              │ "Pending          │
              │  Approvals"       │
              └─────────┬─────────┘
                        │
                        ▼
              ┌───────────────────────────┐
              │ GRO Reviews:              │
              │                           │
              │ • Full chat history       │
              │ • Investigation notes     │
              │ • Proposed resolution     │
              │ • Root cause              │
              │ • Customer message draft  │
              └─────────────┬─────────────┘
                            │
                            ▼
              ┌───────────────────────────┐
              │       GRO DECISION        │
              └─────────────┬─────────────┘
                            │
              ┌─────────────┴─────────────┐
              │ APPROVE                   │ REJECT
              ▼                           ▼
    ┌─────────────────────┐    ┌─────────────────────┐
    │ Status: RESOLVED    │    │ Status: IN PROGRESS │
    │                     │    │                     │
    │ • Customer notified │    │ • Add feedback      │
    │ • SMS/Email sent    │    │   for Staff         │
    │ • CSAT request sent │    │ • Returns to Staff  │
    │                     │    │   for rework        │
    └─────────────────────┘    └─────────────────────┘
```

---

### Diagram 5: Approve Withdrawal Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    GRO - APPROVE WITHDRAWAL                          │
└─────────────────────────────────────────────────────────────────────┘

        Customer requests withdrawal
        (Sensitive case - needs GRO approval)
                        │
                        ▼
              ┌───────────────────┐
              │ Case appears in   │
              │ "Withdrawal       │
              │  Requests"        │
              └─────────┬─────────┘
                        │
                        ▼
              ┌───────────────────────────┐
              │ GRO Reviews:              │
              │                           │
              │ • Why withdraw?           │
              │ • Is this sensitive?      │
              │ • Any red flags?          │
              │   (Pressured to           │
              │    withdraw?)             │
              └─────────────┬─────────────┘
                            │
                            ▼
              ┌───────────────────────────┐
              │       GRO DECISION        │
              └─────────────┬─────────────┘
                            │
              ┌─────────────┴─────────────┐
              │ APPROVE                   │ REJECT
              ▼                           ▼
    ┌─────────────────────┐    ┌─────────────────────┐
    │ Status: WITHDRAWN   │    │ Status: IN PROGRESS │
    │                     │    │                     │
    │ • Customer notified │    │ • Contact customer  │
    │   via SMS           │    │   to clarify        │
    │ • History preserved │    │ • Investigate why   │
    │                     │    │   they wanted to    │
    │                     │    │   withdraw          │
    └─────────────────────┘    └─────────────────────┘
```

---

### Diagram 6: Reassign Case Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    GRO - REASSIGN CASE                               │
└─────────────────────────────────────────────────────────────────────┘

              GRO identifies need:
              • Staff overloaded
              • Wrong assignment
              • Staff on leave
                        │
                        ▼
              ┌───────────────────┐
              │ Open Case         │
              │ Click "Reassign"  │
              └─────────┬─────────┘
                        │
                        ▼
              ┌───────────────────────────┐
              │      REASSIGN POPUP       │
              │                           │
              │  New Assignee: [Dropdown] │
              │  ┌──────────────────────┐ │
              │  │ • Rahul (6 cases)    │ │
              │  │ • Priya (4 cases)    │ │
              │  │ • Amit (8 cases)     │ │
              │  └──────────────────────┘ │
              │                           │
              │  Reason: [Required]       │
              │  ┌──────────────────────┐ │
              │  │ "Staff on leave..."  │ │
              │  └──────────────────────┘ │
              │                           │
              │       [Cancel] [Submit]   │
              └─────────────┬─────────────┘
                            │
                            ▼
              ┌───────────────────────────┐
              │ SYSTEM ACTIONS:           │
              │                           │
              │ • Case moves to new       │
              │   Staff's queue           │
              │                           │
              │ • Old Staff loses access  │
              │                           │
              │ • New Staff gets          │
              │   notification            │
              │                           │
              │ • Audit trail records     │
              │   reassignment + reason   │
              └───────────────────────────┘
```

---

### Diagram 7: Case Routing - Who Gets What

```
┌─────────────────────────────────────────────────────────────────────┐
│                    CASE ROUTING DECISION TREE                        │
└─────────────────────────────────────────────────────────────────────┘

                    New Case Created
                          │
                          ▼
                ┌─────────────────┐
                │ Is it SENSITIVE?│
                │ (Harassment,    │
                │  Fraud, Legal,  │
                │  RBI complaint) │
                └────────┬────────┘
                         │
         ┌───────────────┴───────────────┐
         │ YES                           │ NO
         ▼                               ▼
┌─────────────────┐            ┌─────────────────┐
│ DIRECT TO GRO   │            │ AUTO-ASSIGN     │
│                 │            │ to Support Staff│
│ Bypasses        │            │                 │
│ Support Staff   │            │ Based on:       │
└─────────────────┘            │ • Category      │
                               │ • Product       │
                               │ • Queue rules   │
                               │ • Workload      │
                               └────────┬────────┘
                                        │
                                        ▼
                               ┌─────────────────┐
                               │ Staff Handles   │
                               └────────┬────────┘
                                        │
                           ┌────────────┴────────────┐
                           │ Can Resolve?            │ Cannot
                           ▼                         ▼
                 ┌─────────────────┐      ┌─────────────────┐
                 │ RESOLVED        │      │ ESCALATE TO GRO │
                 │ (with/without   │      │                 │
                 │  GRO approval)  │      │ GRO handles     │
                 └─────────────────┘      └─────────────────┘
```

---

*Document Version: 1.0*
*Last Updated: 2026-11-20*
*Status: Complete - MVP*
