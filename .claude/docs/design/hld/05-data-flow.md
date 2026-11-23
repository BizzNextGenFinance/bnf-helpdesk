# Data Flow

## Overview

This document explains where data lives and how it flows between systems.

---

## Data Ownership

```
┌───────────────────────────────────────────────────────────────────────────────┐
│                                                                               │
│   SYNORIQ (External)              │    OUR SYSTEM (AWS)                      │
│   ══════════════════              │    ════════════════                      │
│                                   │                                          │
│   READ ONLY via APIs              │    READ + WRITE                          │
│                                   │                                          │
│   • Customer Data                 │    • Cases                               │
│   • Loan Details                  │    • Conversations                       │
│   • EMI Schedule                  │    • Messages                            │
│   • Payment History               │    • Users                               │
│   • Account Status                │    • Queues                              │
│                                   │    • SLA Records                         │
│   We NEVER store this.            │    • Audit Logs                          │
│   Fetch when needed.              │    • Templates                           │
│                                   │                                          │
│   Single source of                │    Complaint-specific                    │
│   truth for business              │    data only                             │
│                                   │                                          │
└───────────────────────────────────────────────────────────────────────────────┘

                NO DATA DUPLICATION = No sync issues, no stale data
```

---

## AWS RDS (PostgreSQL)

Primary database for complaint data.

| Table | Description |
|-------|-------------|
| cases | Case records |
| conversations | Chat sessions |
| messages | Individual messages |
| users | Staff users |
| queues | Queue definitions |
| queue_members | User-queue mapping |
| sla_records | SLA tracking |
| escalations | Escalation history |
| audit_logs | All actions logged |
| templates | Notification templates |
| categories | Complaint categories |

---

## AWS ElastiCache (Redis)

Short-lived cache data.

| Key Pattern | Data | TTL |
|-------------|------|-----|
| `sessions:{session_id}` | User session | 24 hours |
| `otp:{mobile}` | OTP for verification | 5 minutes |
| `rate_limit:{ip}` | Request counts | 1 minute |
| `ai_context:{session_id}` | Conversation context | 30 minutes |
| `synoriq_cache:{key}` | Cached API responses | 5 minutes |

---

## AWS S3

File storage.

| Bucket/Path | Content |
|-------------|---------|
| `/attachments/{case_id}/` | Customer uploaded files |
| `/documents/{case_id}/` | Resolution documents |
| `/exports/` | Report exports |
| `/knowledge/` | RAG documents |

---

## Data Flow Diagram

```
                              CUSTOMER
                                 │
                                 │ Message
                                 ▼
                          ┌─────────────┐
                          │  Chat API   │
                          └──────┬──────┘
                                 │
                    ┌────────────┼────────────┐
                    │            │            │
                    ▼            ▼            ▼
             ┌──────────┐ ┌──────────┐ ┌──────────┐
             │   Redis  │ │    AI    │ │ Postgres │
             │ (Session)│ │ Service  │ │  (Case)  │
             └──────────┘ └────┬─────┘ └──────────┘
                               │
                               │ Tool Call
                               ▼
                    ┌──────────────────────┐
                    │       Synoriq        │
                    │    (Loan/Customer)   │
                    └──────────────────────┘
                               │
                               │ Data
                               ▼
                          ┌─────────────┐
                          │ AI Response │
                          └─────────────┘
                               │
                               ▼
                            CUSTOMER
```

---

## Why This Split?

| Aspect | Synoriq | Our System |
|--------|---------|------------|
| **Data Type** | Business data | Complaint data |
| **Updates** | By banking operations | By helpdesk |
| **Source of Truth** | Yes (for loans) | Yes (for complaints) |
| **Sync Required** | No | No |

**Benefits:**
- No data duplication
- No sync issues
- Always fresh data from Synoriq
- Clear ownership boundaries
