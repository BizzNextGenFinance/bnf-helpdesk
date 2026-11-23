# System Workflow 2: SLA Engine

## Overview
This document defines how the SLA (Service Level Agreement) engine calculates deadlines, tracks time, triggers alerts, and escalates cases.

**BRD Reference:** FR-017, FR-018, Section 11

---

## 1. What is SLA?

| Term | Meaning |
|------|---------|
| SLA | Service Level Agreement - promise of response/resolution time |
| Due Date | Deadline by which action must be completed |
| Breach | When deadline is missed |
| Escalation | Notifying senior person when SLA is at risk or breached |

---

## 2. SLA Types (from BRD)

| SLA Type | Description | Starts When | Ends When | BRD Ref |
|----------|-------------|-------------|-----------|---------|
| **Acknowledgement** | Time to send Case ID to customer | Case created | Ack sent to customer | FR-017 |
| **First Response** | Time to provide meaningful response | Case assigned | Staff sends first reply | FR-017 |
| **Resolution** | Time to resolve and communicate | Case created | Case resolved | FR-017 |
| **Internal Task** | Time for internal dept to respond | Task created | Task completed | FR-017 |

---

## 3. SLA Configuration

### 3.1 SLA Rules Table

Each category can have different SLA times:

| Category | Severity | Ack SLA | Response SLA | Resolution SLA |
|----------|----------|---------|--------------|----------------|
| Duplicate EMI | High | 1 hour | 4 hours | 3 days |
| Payment Not Updated | High | 1 hour | 4 hours | 5 days |
| Harassment | Critical | 30 mins | 1 hour | 7 days |
| General Query | Low | 2 hours | 1 day | 5 days |
| Charges Dispute | Medium | 1 hour | 8 hours | 5 days |
| NOC Request | Medium | 1 hour | 4 hours | 3 days |

**Note:** These are examples. Actual values configured by BNF Compliance team.

### 3.2 SLA Configuration Fields

| Field | Description | Example |
|-------|-------------|---------|
| category_id | Which category | CAT_DUPLICATE_EMI |
| severity | Critical / High / Medium / Low | High |
| ack_sla_minutes | Acknowledgement deadline | 60 |
| response_sla_minutes | First response deadline | 240 |
| resolution_sla_minutes | Resolution deadline | 4320 (3 days) |
| business_hours_only | Use business hours or 24x7 | true |
| calendar_id | Which holiday calendar | BNF_DEFAULT |

---

## 4. Business Hours & Calendars

### 4.1 Business Hours Configuration

| Setting | Value | Notes |
|---------|-------|-------|
| Working Days | Monday - Saturday | Sunday off |
| Working Hours | 9:00 AM - 6:00 PM | IST timezone |
| Holidays | As per BNF calendar | Configured by Admin |

### 4.2 SLA Calculation Modes

| Mode | Description | Used For |
|------|-------------|----------|
| **Business Hours** | Only count working hours | Normal complaints |
| **24x7** | Count all hours including holidays | Critical/Sensitive cases |

### 4.3 Example Calculation

**Scenario:** Case created Friday 5:00 PM, Resolution SLA = 8 business hours

```
Friday 5:00 PM    → 1 hour remaining (5 PM - 6 PM)
Saturday 9:00 AM  → 7 hours (9 AM - 6 PM = 9 hours, but only need 7)
                  → Due: Saturday 4:00 PM

Sunday            → Not counted (holiday)
```

---

## 5. SLA States (Traffic Light)

| State | Color | Condition | Action |
|-------|-------|-----------|--------|
| **On Track** | 🟢 Green | > 25% time remaining | Normal processing |
| **At Risk** | 🟡 Yellow | ≤ 25% time remaining | Warning alert |
| **Breached** | 🔴 Red | Past due date | Escalation triggered |

### 5.1 Visual Example

```
SLA: 8 hours total

0 hrs        2 hrs        6 hrs        8 hrs
|------------|------------|------------|
     🟢            🟢           🟡        🔴
   Green         Green       Yellow     Red
                          (≤2 hrs left)
```

### 5.2 State Calculation

```
remaining_time = due_date - current_time
total_time = due_date - start_time
percentage_remaining = (remaining_time / total_time) * 100

if remaining_time < 0:
    state = RED (Breached)
elif percentage_remaining <= 25:
    state = YELLOW (At Risk)
else:
    state = GREEN (On Track)
```

---

## 6. SLA Pause Rules

### 6.1 When SLA Timer Pauses

| Status | Internal SLA | Regulatory SLA | Notes |
|--------|--------------|----------------|-------|
| AWAIT_CUSTOMER | ⏸️ Paused | ⏳ Continues | Waiting for customer info |
| AWAIT_INTERNAL | ⏳ Continues | ⏳ Continues | Internal dependency |
| AWAIT_EXTERNAL | ⏸️ Paused | ⏳ Continues | Waiting for bank/vendor |
| ESCALATED | ⏳ Continues | ⏳ Continues | Still needs resolution |

**Critical Rule (from BRD):** 
> "The platform must not treat an internal SLA pause as resetting or extending a regulatory timeline."

### 6.2 Pause Tracking Fields

| Field | Description |
|-------|-------------|
| pause_reason | Why paused (AWAIT_CUSTOMER, etc.) |
| pause_start | When pause started |
| pause_end | When pause ended |
| total_paused_time | Cumulative paused duration |

### 6.3 Pause Calculation

```
Internal SLA Due = Original Due + Total Paused Time
Regulatory SLA Due = Original Due (NEVER changes)
```

---

## 7. Dual SLA Tracking (Internal vs Regulatory)

### 7.1 Why Two SLAs?

| Type | Purpose | Can Pause? | Shown To |
|------|---------|------------|----------|
| **Internal SLA** | BNF's internal target | Yes | Staff dashboard |
| **Regulatory SLA** | RBI/Legal deadline | Never | GRO dashboard, Reports |

### 7.2 Example

```
Case: Harassment Complaint
Created: Nov 20, 9:00 AM

Internal SLA: 7 days → Due: Nov 27, 9:00 AM
Regulatory SLA: 30 days → Due: Dec 20, 9:00 AM

Status changes to AWAIT_CUSTOMER on Nov 22 (paused 2 days)

Internal SLA: Nov 27 + 2 days = Nov 29, 9:00 AM (extended)
Regulatory SLA: Dec 20, 9:00 AM (unchanged!)
```

### 7.3 Display

```
┌─────────────────────────────────────────────────┐
│ Case: BNF-2026-12345                            │
│ Category: Harassment Complaint                  │
│                                                 │
│ Internal SLA:    Nov 29, 9:00 AM  🟢 On Track  │
│ Regulatory SLA:  Dec 20, 9:00 AM  🟢 On Track  │
│                                                 │
│ ⏸️ Paused: 2 days (Awaiting Customer)          │
└─────────────────────────────────────────────────┘
```

---

## 8. Escalation Matrix

### 8.1 Escalation Levels (from BRD)

| Trigger | Level 1 | Level 2 | Level 3 |
|---------|---------|---------|---------|
| Approaching internal SLA (75% elapsed) | Queue Owner | Supervisor | GRO alert |
| Internal SLA breached | Supervisor | Dept Head | GRO / Ops Head |
| High severity / sensitive | Designated handler | GRO / Compliance | Senior Mgmt / PNO |
| Customer dissatisfied | Supervisor | GRO | Independent review |
| Regulatory SLA at risk | GRO | PNO | Legal / Compliance |

### 8.2 Escalation Thresholds Configuration

| Threshold | Percentage | Action |
|-----------|------------|--------|
| Warning 1 | 50% elapsed | Email to owner |
| Warning 2 | 75% elapsed | Email to owner + supervisor |
| Breach | 100% elapsed | Escalate to next level |
| Breach + 1 day | 100% + 24 hrs | Escalate to L2 |
| Breach + 3 days | 100% + 72 hrs | Escalate to L3 |

### 8.3 Escalation Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         ESCALATION FLOW                                      │
└─────────────────────────────────────────────────────────────────────────────┘

    SLA Timer Running
           │
           ▼
    ┌──────────────┐
    │ 50% Elapsed  │───► Email: "Case approaching deadline"
    └──────┬───────┘     To: Owner
           │
           ▼
    ┌──────────────┐
    │ 75% Elapsed  │───► Email: "Case at risk - urgent action needed"
    └──────┬───────┘     To: Owner + Supervisor
           │             Dashboard: Yellow flag
           ▼
    ┌──────────────┐
    │ 100% Breached│───► Email: "SLA BREACHED"
    └──────┬───────┘     To: Owner + Supervisor + GRO
           │             Dashboard: Red flag
           │             Auto-escalate to Supervisor queue
           ▼
    ┌──────────────┐
    │Breach + 24hrs│───► Email: "Critical: Unresolved breach"
    └──────┬───────┘     To: Dept Head + GRO
           │             Flag on GRO dashboard
           ▼
    ┌──────────────┐
    │Breach + 72hrs│───► Email: "Urgent escalation required"
    └──────────────┘     To: Operations Head + Compliance
                         Management alert
```

---

## 9. SLA Events

| Event | Triggered When | Payload |
|-------|----------------|---------|
| `sla.warning.50` | 50% time elapsed | case_id, sla_type, due_date, owner |
| `sla.warning.75` | 75% time elapsed | case_id, sla_type, due_date, owner |
| `sla.breached` | SLA deadline passed | case_id, sla_type, breach_time, owner |
| `sla.paused` | Timer paused | case_id, pause_reason, pause_time |
| `sla.resumed` | Timer resumed | case_id, resume_time, total_paused |
| `sla.escalated` | Auto-escalation triggered | case_id, from_level, to_level, reason |

---

## 10. SLA Calculation Service

### 10.1 Calculate Due Date

```
Input:
  - case_created_at: timestamp
  - category_id: string
  - severity: string
  - sla_type: ACK | RESPONSE | RESOLUTION

Process:
  1. Get SLA config for category + severity
  2. Get SLA minutes for sla_type
  3. Get calendar (business hours or 24x7)
  4. Calculate due_date adding business/calendar hours

Output:
  - due_date: timestamp
  - sla_minutes: number
  - calendar_type: BUSINESS | 24X7
```

### 10.2 Check SLA Status

```
Input:
  - case_id: string
  - current_time: timestamp

Process:
  1. Get case SLA records
  2. For each SLA type:
     a. Calculate remaining time
     b. Account for paused time (internal only)
     c. Determine state (GREEN/YELLOW/RED)
  3. Check if escalation needed

Output:
  - ack_sla: { due_date, state, remaining_minutes }
  - response_sla: { due_date, state, remaining_minutes }
  - resolution_sla: { due_date, state, remaining_minutes }
  - regulatory_sla: { due_date, state, remaining_minutes }
  - escalation_needed: boolean
```

---

## 11. SLA Data Model

### 11.1 Case SLA Record

| Field | Type | Description |
|-------|------|-------------|
| case_id | UUID | Reference to case |
| sla_type | ENUM | ACK, RESPONSE, RESOLUTION, REGULATORY |
| start_time | Timestamp | When SLA started |
| due_time | Timestamp | Original deadline |
| adjusted_due_time | Timestamp | After pause adjustments |
| completed_time | Timestamp | When SLA was met (null if not) |
| status | ENUM | PENDING, MET, BREACHED |
| breach_time | Timestamp | When breach occurred (null if not) |
| total_paused_minutes | Integer | Total pause duration |

### 11.2 SLA Pause History

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| case_sla_id | UUID | Reference to case SLA |
| pause_reason | ENUM | AWAIT_CUSTOMER, AWAIT_EXTERNAL |
| pause_start | Timestamp | When paused |
| pause_end | Timestamp | When resumed (null if still paused) |
| paused_by | UUID | User who triggered pause |

### 11.3 SLA Escalation History

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| case_id | UUID | Reference to case |
| sla_type | ENUM | Which SLA triggered this |
| trigger | ENUM | WARNING_50, WARNING_75, BREACH, etc. |
| escalated_to | UUID | User/role escalated to |
| escalated_at | Timestamp | When escalation happened |
| acknowledged_at | Timestamp | When recipient acknowledged |
| notes | Text | Any notes |

---

## 12. Scheduled Jobs

| Job | Frequency | Purpose |
|-----|-----------|---------|
| `sla.check.warnings` | Every 15 minutes | Check cases approaching SLA |
| `sla.check.breaches` | Every 15 minutes | Check breached cases |
| `sla.escalate` | Every 15 minutes | Trigger escalations |
| `sla.report.daily` | Daily 8 AM | Generate SLA report |

---

## 13. Dashboard Widgets

### 13.1 Support Staff Dashboard

| Widget | Shows |
|--------|-------|
| My Cases by SLA | Green / Yellow / Red count |
| Approaching Deadline | Cases due in next 4 hours |
| Breached Cases | My cases past due |

### 13.2 GRO Dashboard

| Widget | Shows |
|--------|-------|
| Team SLA Overview | All cases by SLA state |
| Regulatory Due Dates | Cases with regulatory deadlines |
| Escalation Queue | Cases escalated to GRO |
| Ageing Buckets | 0-3 days, 3-7 days, 7-15 days, 15+ days |

---

## 14. Business Rules

### Rule 1: Acknowledgement is Mandatory
- Every formal complaint must be acknowledged
- Target: 100% acknowledgement (BRD)

### Rule 2: Regulatory SLA Never Pauses
- Internal SLA can pause for customer wait
- Regulatory deadline is immutable

### Rule 3: SLA Starts on Receipt
- Resolution SLA starts when case is created
- Not when assigned or picked up

### Rule 4: Breach Doesn't Stop Timer
- Even after breach, continue tracking
- Shows how long overdue (breach + X days)

### Rule 5: Escalation Cannot Be Suppressed
- System auto-escalates at thresholds
- Users cannot disable escalation (BRD requirement)

### Rule 6: SLA Config Changes Don't Affect Existing
- Changing SLA config applies to new cases only
- Existing cases keep their original SLA

---

## 15. Visual: SLA Lifecycle

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         SLA LIFECYCLE                                        │
└─────────────────────────────────────────────────────────────────────────────┘

    Case Created
         │
         ▼
    ┌──────────────┐
    │ ACK SLA      │──── 1 hour ────► Acknowledgement sent ✓
    │ Starts       │                  (SLA MET)
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │ RESPONSE SLA │──── 4 hours ───► Staff sends first reply ✓
    │ Starts       │                  (SLA MET)
    └──────┬───────┘
           │
           ▼
    ┌──────────────┐
    │ RESOLUTION   │
    │ SLA Running  │
    └──────┬───────┘
           │
           ├───► Status: AWAIT_CUSTOMER
           │         │
           │         ▼
           │     ⏸️ Internal SLA Paused
           │     ⏳ Regulatory SLA Continues
           │         │
           │         ▼
           │     Customer Responds
           │         │
           │         ▼
           │     ▶️ Internal SLA Resumes
           │
           ├───► 50% elapsed → Warning email
           │
           ├───► 75% elapsed → At Risk alert 🟡
           │
           ├───► 100% elapsed → BREACHED 🔴
           │         │
           │         ▼
           │     Auto-escalate to Supervisor
           │
           ▼
    ┌──────────────┐
    │ Case Resolved│
    │ SLA Stopped  │
    └──────────────┘
           │
           ▼
    Record: SLA MET or BREACHED
    (with actual resolution time)
```

---

## Summary

| Aspect | Details |
|--------|---------|
| SLA Types | 4 (Ack, Response, Resolution, Internal Task) |
| SLA States | 3 (Green, Yellow, Red) |
| Dual Tracking | Internal SLA + Regulatory SLA |
| Pause Support | Yes (internal only, regulatory never pauses) |
| Escalation Levels | 3 levels |
| Scheduled Jobs | 4 jobs |
| Events | 6 event types |

**BRD Verified:** FR-017 (SLA engine), FR-018 (Escalation), Section 11 (SLA Design)

---

*Document Version: 1.0*
*Last Updated: 2026-11-20*
*Status: Complete*
