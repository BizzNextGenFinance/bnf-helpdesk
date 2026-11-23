# System Workflow 5: Notification Flow

## Overview
This document defines when, how, and to whom the system sends notifications across different channels.

**BRD Reference:** FR-010 (Acknowledgement), FR-016 (Customer Updates)

---

## 1. Notification Categories

| Category | Recipients | Channels |
|----------|------------|----------|
| **Customer Notifications** | BNF Customers | Email, WhatsApp |
| **Staff Notifications** | Support Staff | In-App, Email |
| **Management Notifications** | GRO, Supervisors | In-App, Email |

---

## 2. Customer Notification Rules

### 2.1 Channel Selection Logic

| Customer Came Via | Primary Channel | Secondary Channel |
|-------------------|-----------------|-------------------|
| WhatsApp | WhatsApp | Email (for formal) |
| Web Chat | Email | - |
| Employee Portal | Email | - |

**Rule:** Notify on the channel customer came from. Email is always used for formal/important communications.

### 2.2 What is "Formal/Important"?

| Type | Formal? | Reason |
|------|---------|--------|
| Case Acknowledged | Yes | Official record with Case ID |
| Info Requested | No | Quick update |
| Case Resolved | Yes | Resolution details, proof |
| Case Closed | Yes | Closure confirmation |
| Withdrawal Approved | Yes | Official record |

### 2.3 Customer Notification Matrix

| Trigger | WhatsApp Customer | Web/Portal Customer |
|---------|-------------------|---------------------|
| **Case Acknowledged** | WhatsApp + Email | Email |
| **Info Requested** | WhatsApp only | Email |
| **Case Resolved** | WhatsApp + Email | Email |
| **Case Closed** | WhatsApp + Email | Email |
| **Withdrawal Approved** | WhatsApp + Email | Email |

---

## 3. Customer Notification Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    CUSTOMER NOTIFICATION FLOW                                │
└─────────────────────────────────────────────────────────────────────────────┘

    Event Triggered (e.g., Case Created)
                │
                ▼
    ┌───────────────────┐
    │ Determine         │
    │ notification type │
    │ (Ack/Resolve/etc) │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Check customer's  │
    │ original channel  │
    └─────────┬─────────┘
              │
       ┌──────┴──────┐
       │             │
       ▼             ▼
   WhatsApp       Web/Portal
       │             │
       ▼             ▼
┌─────────────┐  ┌─────────────┐
│ Is Formal?  │  │ Send Email  │
└──────┬──────┘  └─────────────┘
       │
  ┌────┴────┐
  │         │
  ▼         ▼
 Yes        No
  │         │
  ▼         ▼
┌─────────┐ ┌─────────────┐
│ Send WA │ │ Send WA     │
│ + Email │ │ only        │
└─────────┘ └─────────────┘
```

---

## 4. Staff Notification Rules

### 4.1 Notification Channels

| Channel | When Used |
|---------|-----------|
| **In-App** | All notifications (real-time, while logged in) |
| **Email** | Critical alerts only (SLA 75%, Breach, Escalation) |

### 4.2 Staff Notification Matrix

| Trigger | Recipients | In-App | Email |
|---------|------------|--------|-------|
| New Case Assigned | Assigned Staff | ✅ | ❌ |
| Customer Replied | Case Owner | ✅ | ❌ |
| Case Picked from Queue | - | - | - |
| Reassigned to You | New Assignee | ✅ | ❌ |
| SLA Warning (50%) | Case Owner | ✅ | ❌ |
| **SLA Warning (75%)** | Owner + Supervisor | ✅ | ✅ |
| **SLA Breached** | Owner + Supervisor + GRO | ✅ | ✅ |
| **Case Escalated** | GRO | ✅ | ✅ |
| Pending Approval | GRO | ✅ | ❌ |
| Withdrawal Requested | Approver | ✅ | ❌ |

**Rule:** Email only when things are serious (75% SLA, breach, escalation).

---

## 5. Staff Notification Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      STAFF NOTIFICATION FLOW                                 │
└─────────────────────────────────────────────────────────────────────────────┘

    Event Triggered (e.g., SLA Warning)
                │
                ▼
    ┌───────────────────┐
    │ Determine         │
    │ notification type │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Identify          │
    │ recipients        │
    └─────────┬─────────┘
              │
              ▼
    ┌───────────────────┐
    │ Is Critical?      │
    │ (75% SLA/Breach/  │
    │  Escalation)      │
    └─────────┬─────────┘
              │
       ┌──────┴──────┐
       │             │
       ▼             ▼
      Yes            No
       │             │
       ▼             ▼
┌─────────────┐  ┌─────────────┐
│ Send In-App │  │ Send In-App │
│ + Email     │  │ only        │
└─────────────┘  └─────────────┘
```

---

## 6. Notification Templates

### 6.1 Customer Templates

All customer notifications use **pre-approved templates** (BRD requirement).

#### Acknowledgement Template (Email)

```
Subject: Complaint Registered - {case_id}

Dear {customer_name},

Your complaint has been registered successfully.

Reference Number: {case_id}
Date: {created_date}
Channel: {channel}
Category: {category}

Our team will review your complaint and respond within {sla_days} working days.

You can track your complaint status using the reference number above.

For urgent queries, contact: {support_email}

Regards,
BNF Customer Support
```

#### Acknowledgement Template (WhatsApp)

```
Hi {customer_name},

Your complaint is registered.

Reference: {case_id}
Category: {category}

We'll respond within {sla_days} working days. Reply here for updates.

- BNF Support
```

#### Resolution Template (Email)

```
Subject: Complaint Resolved - {case_id}

Dear {customer_name},

Your complaint {case_id} has been resolved.

Issue: {category} - {subcategory}
Resolution: {resolution_summary}
Action Taken: {action_taken}

If you're satisfied with the resolution, no action is needed.
If you have concerns, please reply to this email within 7 days.

Regards,
BNF Customer Support
```

#### Info Request Template (WhatsApp)

```
Hi {customer_name},

Regarding your complaint {case_id}:

We need: {info_requested}

Please reply with the details to help us resolve your issue faster.

- BNF Support
```

### 6.2 Staff Templates

#### SLA Warning 75% (Email)

```
Subject: [URGENT] SLA At Risk - {case_id}

Case {case_id} is at 75% SLA.

Customer: {customer_name}
Category: {category}
Due: {due_date} ({hours_remaining} hours remaining)

Please take immediate action.

View Case: {case_link}
```

#### SLA Breached (Email)

```
Subject: [BREACH] SLA Breached - {case_id}

Case {case_id} has BREACHED SLA.

Customer: {customer_name}
Category: {category}
Due: {due_date}
Breached By: {breach_duration}

Immediate action required. This case has been escalated.

View Case: {case_link}
```

#### Escalation (Email)

```
Subject: [ESCALATED] Case Requires Attention - {case_id}

Case {case_id} has been escalated to you.

Customer: {customer_name}
Category: {category}
Escalation Reason: {escalation_reason}
Previous Handler: {previous_handler}

View Case: {case_link}
```

---

## 7. In-App Notifications

### 7.1 Notification Bell

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  BNF Helpdesk                                         🔔 (5)  Rahul ▼      │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌──────────────────────────────────────────┐                              │
│   │ 🔔 Notifications                    [x]  │                              │
│   ├──────────────────────────────────────────┤                              │
│   │ 🔴 SLA BREACH - BNF-2026-12345          │                              │
│   │    2 minutes ago                         │                              │
│   ├──────────────────────────────────────────┤                              │
│   │ 🟡 SLA Warning - BNF-2026-12346         │                              │
│   │    15 minutes ago                        │                              │
│   ├──────────────────────────────────────────┤                              │
│   │ 💬 Customer replied - BNF-2026-12340    │                              │
│   │    1 hour ago                            │                              │
│   ├──────────────────────────────────────────┤                              │
│   │ 📥 New case assigned - BNF-2026-12350   │                              │
│   │    2 hours ago                           │                              │
│   ├──────────────────────────────────────────┤                              │
│   │ 📥 New case assigned - BNF-2026-12351   │                              │
│   │    3 hours ago                           │                              │
│   └──────────────────────────────────────────┘                              │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 7.2 In-App Notification Types

| Icon | Type | Priority |
|------|------|----------|
| 🔴 | SLA Breach | Critical |
| 🟡 | SLA Warning | High |
| ⬆️ | Escalation | High |
| 💬 | Customer Reply | Medium |
| 📥 | New Assignment | Medium |
| 🔄 | Reassignment | Medium |
| ✅ | Approval Request | Medium |

### 7.3 Notification Actions

| Notification | Click Action |
|--------------|--------------|
| Any case notification | Open case detail page |
| Approval request | Open approval popup |

---

## 8. Notification Failure Handling

### 8.1 Retry Strategy (MVP)

```
Send Notification
       │
       ▼
    Success? ───Yes───► Done ✓
       │
      No
       │
       ▼
    Wait 1 min
       │
       ▼
    Retry #1
       │
       ▼
    Success? ───Yes───► Done ✓
       │
      No
       │
       ▼
    Wait 5 min
       │
       ▼
    Retry #2
       │
       ▼
    Success? ───Yes───► Done ✓
       │
      No
       │
       ▼
    Wait 15 min
       │
       ▼
    Retry #3
       │
       ▼
    Success? ───Yes───► Done ✓
       │
      No
       │
       ▼
    Log Failure
    Mark as FAILED
```

### 8.2 Retry Configuration

| Attempt | Delay | Total Elapsed |
|---------|-------|---------------|
| 1st Retry | 1 minute | 1 min |
| 2nd Retry | 5 minutes | 6 min |
| 3rd Retry | 15 minutes | 21 min |
| Final Failure | - | Log & Alert |

### 8.3 Failure Logging

| Field | Description |
|-------|-------------|
| notification_id | Unique ID |
| type | EMAIL, WHATSAPP |
| recipient | Customer/Staff ID |
| template | Which template |
| attempts | Number of retries |
| last_error | Error message |
| failed_at | When finally failed |
| case_id | Related case |

---

## 9. Notification Events

| Event | Triggered When | Action |
|-------|----------------|--------|
| `notification.queued` | Notification created | Start sending |
| `notification.sent` | Successfully delivered | Update status |
| `notification.failed` | All retries exhausted | Log, alert staff |
| `notification.retrying` | Retry attempt | Update attempt count |

---

## 10. Data Model

### 10.1 Notification Table

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| type | ENUM | EMAIL, WHATSAPP, IN_APP |
| recipient_type | ENUM | CUSTOMER, STAFF |
| recipient_id | UUID | Customer or Staff ID |
| template_code | String | Template identifier |
| template_data | JSON | Variables for template |
| channel | String | Email address / Phone |
| status | ENUM | PENDING, SENT, FAILED |
| attempts | Integer | Retry count |
| last_error | Text | Last error message |
| sent_at | Timestamp | When sent |
| created_at | Timestamp | When created |
| case_id | UUID | Related case (if any) |

### 10.2 Notification Template Table

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| code | String | Unique code (e.g., ACK_EMAIL) |
| name | String | Display name |
| type | ENUM | EMAIL, WHATSAPP, SMS |
| subject | String | Email subject (with variables) |
| body | Text | Template body (with variables) |
| variables | JSON | List of required variables |
| is_active | Boolean | Active or not |
| created_by | UUID | Who created |
| updated_at | Timestamp | Last updated |

### 10.3 In-App Notification Table

| Field | Type | Description |
|-------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | Staff user ID |
| type | ENUM | ASSIGNMENT, SLA_WARNING, etc. |
| title | String | Notification title |
| message | String | Short message |
| priority | ENUM | CRITICAL, HIGH, MEDIUM, LOW |
| is_read | Boolean | Read or not |
| read_at | Timestamp | When read |
| case_id | UUID | Related case |
| link | String | Where to navigate |
| created_at | Timestamp | When created |

---

## 11. Business Rules

### Rule 1: Template-Controlled
- All customer notifications must use approved templates
- No free-text messages to customers
- Templates managed by Admin

### Rule 2: No Sensitive Data in Plain Text
- Mask loan numbers (show last 4 digits)
- No account balances in SMS/WhatsApp
- Detailed info only in Email (more secure)

### Rule 3: Formal = Email Always
- Acknowledgement, Resolution, Closure → Always Email
- Even if customer came via WhatsApp

### Rule 4: Staff Critical = Email
- SLA 75%, Breach, Escalation → Email (even if they're logged in)
- Ensures they don't miss critical alerts

### Rule 5: Delivery Evidence
- Log all notification attempts
- Store delivery status (for audit)
- Retain failure evidence

---

## 12. Deferred to Release 2

| Feature | Description |
|---------|-------------|
| SMS Fallback | If Email fails, try SMS |
| Queue-based Processing | Redis Streams for high volume |
| Delivery Webhooks | Real-time delivery status from providers |
| Customer Preferences | Let customer choose notification channel |
| Notification Batching | Combine multiple updates into one |

---

## Summary

| Aspect | Details |
|--------|---------|
| Customer Channels | Email (always), WhatsApp (if came via WA) |
| Staff Channels | In-App (always), Email (critical only) |
| Email for Critical | SLA 75%, Breach, Escalation |
| Retry Strategy | 3 retries (1min, 5min, 15min) |
| Templates | Pre-approved, variable-based |
| Failure Handling | Log + Alert (no SMS fallback in MVP) |

**BRD Verified:** FR-010 (Acknowledgement), FR-016 (Customer Updates), Template-controlled messaging, Delivery evidence retention

---

*Document Version: 1.0*
*Last Updated: 2026-11-20*
*Status: Complete*
