# Low-Level Design: Database Schema

## Overview

This document defines the database schema for BNF Helpdesk, covering all tables, relationships, indexes, and constraints.

**Database:** PostgreSQL (AWS RDS)  
**ORM:** Sequelize  
**Design Pattern:** Repository Pattern (no direct ORM calls in services)

---

## Design Principles

1. **UUID Primary Keys** - Use UUIDs for all primary keys (distributed-friendly)
2. **Soft Deletes** - Use `deleted_at` for audit trail, never hard delete
3. **Timestamps** - All tables have `created_at`, `updated_at`
4. **Audit Trail** - Critical tables have history/audit tracking
5. **Indexing Strategy** - Index foreign keys, status fields, and frequently queried columns
6. **Normalization** - 3NF with strategic denormalization for read performance
7. **Enums** - Use PostgreSQL ENUMs for fixed value sets

---

## Entity Relationship Diagram (Conceptual)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           CORE ENTITIES                                          │
└─────────────────────────────────────────────────────────────────────────────────┘

    ┌──────────┐         ┌──────────┐         ┌──────────────┐
    │  users   │◄────────│  cases   │────────►│conversations │
    └────┬─────┘         └────┬─────┘         └──────┬───────┘
         │                    │                      │
         │              ┌─────┴─────┐               │
         │              │           │               │
         │              ▼           ▼               ▼
         │     ┌────────────┐ ┌──────────┐   ┌──────────┐
         │     │case_status │ │case_sla  │   │ messages │
         │     │  _history  │ │_records  │   └──────────┘
         │     └────────────┘ └──────────┘
         │
    ┌────┴─────┐
    │  queues  │◄──────┐
    └────┬─────┘       │
         │             │
         ▼             │
┌──────────────┐  ┌────┴───────┐
│queue_members │  │ categories │
└──────────────┘  └────────────┘


┌─────────────────────────────────────────────────────────────────────────────────┐
│                           SUPPORTING ENTITIES                                    │
└─────────────────────────────────────────────────────────────────────────────────┘

    ┌────────────────┐    ┌─────────────────┐    ┌────────────────┐
    │  notifications │    │ notification    │    │  in_app        │
    │  (external)    │    │ _templates      │    │ _notifications │
    └────────────────┘    └─────────────────┘    └────────────────┘

    ┌────────────────┐    ┌─────────────────┐    ┌────────────────┐
    │  audit_logs    │    │   holidays      │    │system_settings │
    └────────────────┘    └─────────────────┘    └────────────────┘

    ┌────────────────┐    ┌─────────────────┐
    │  attachments   │    │  sla_configs    │
    └────────────────┘    └─────────────────┘
```

---

## Enum Types

```sql
-- User roles
CREATE TYPE user_role AS ENUM ('ADMIN', 'GRO', 'SUPERVISOR', 'AGENT');

-- User status
CREATE TYPE user_status AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');

-- Case statuses (from Case Lifecycle workflow)
CREATE TYPE case_status AS ENUM (
    'NEW',
    'ACKNOWLEDGED',
    'ASSIGNED',
    'IN_PROGRESS',
    'AWAIT_CUSTOMER',
    'AWAIT_INTERNAL',
    'AWAIT_EXTERNAL',
    'PENDING_APPROVAL',
    'ESCALATED',
    'RESOLVED',
    'CLOSED',
    'REOPENED',
    'WITHDRAW_REQUESTED',
    'WITHDRAWN'
);

-- Case priority
CREATE TYPE case_priority AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW');

-- Case source channel
CREATE TYPE channel_type AS ENUM ('WHATSAPP', 'WEB_CHAT', 'EMPLOYEE_PORTAL');

-- Message sender type
CREATE TYPE sender_type AS ENUM ('CUSTOMER', 'AGENT', 'SYSTEM', 'AI');

-- Message type (AUDIO deferred to Release 3 with Voice AI/IVR)
CREATE TYPE message_type AS ENUM ('TEXT', 'IMAGE', 'DOCUMENT', 'TEMPLATE');

-- SLA types
CREATE TYPE sla_type AS ENUM ('ACKNOWLEDGEMENT', 'FIRST_RESPONSE', 'RESOLUTION', 'REGULATORY');

-- SLA status
CREATE TYPE sla_status AS ENUM ('PENDING', 'MET', 'BREACHED');

-- SLA state (traffic light)
CREATE TYPE sla_state AS ENUM ('GREEN', 'YELLOW', 'RED');

-- Notification channel
CREATE TYPE notification_channel AS ENUM ('EMAIL', 'WHATSAPP', 'SMS', 'IN_APP');

-- Notification status
CREATE TYPE notification_status AS ENUM ('PENDING', 'SENT', 'FAILED', 'DELIVERED');

-- Escalation type
CREATE TYPE escalation_type AS ENUM ('ESCALATION', 'DE_ESCALATION');

-- Escalation trigger
CREATE TYPE escalation_trigger AS ENUM ('MANUAL', 'SLA_BREACH', 'SENSITIVE_CASE', 'REPEATED_REOPEN');

-- Audit action type
CREATE TYPE audit_action AS ENUM (
    'CREATE', 'UPDATE', 'DELETE',
    'STATUS_CHANGE', 'ASSIGNMENT', 'ESCALATION', 'DE_ESCALATION',
    'RESOLVE', 'CLOSE', 'REOPEN', 'WITHDRAW',
    'LOGIN', 'LOGOUT', 'PICK_CASE', 'MESSAGE_SENT'
);
```

---

## Table Definitions

### 1. Users Table

Staff users who interact with the system.

```sql
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id     VARCHAR(50) UNIQUE NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    mobile          VARCHAR(15),
    role            user_role NOT NULL,
    status          user_status NOT NULL DEFAULT 'ACTIVE',
    
    -- Profile
    avatar_url      VARCHAR(500),
    
    -- Timestamps
    last_login_at   TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMP WITH TIME ZONE,
    
    -- Constraints
    CONSTRAINT chk_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Indexes
CREATE INDEX idx_users_role ON users(role) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status ON users(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_employee_id ON users(employee_id) WHERE deleted_at IS NULL;
```

**Notes:**
- `employee_id` is BNF's internal employee identifier
- Passwords hashed using bcrypt
- Soft delete via `deleted_at`

---

### 2. Queues Table

Work queues for case routing.

```sql
CREATE TABLE queues (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(50) UNIQUE NOT NULL,
    name            VARCHAR(100) NOT NULL,
    description     TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    is_gro_queue    BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Thresholds for alerts
    warning_threshold   INTEGER DEFAULT 10,  -- Cases count
    critical_threshold  INTEGER DEFAULT 20,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_by      UUID REFERENCES users(id)
);

-- Indexes
CREATE INDEX idx_queues_code ON queues(code);
CREATE INDEX idx_queues_is_active ON queues(is_active);
```

**Default Queues (MVP):**
- EMI_QUEUE
- LOAN_QUEUE
- CHARGES_QUEUE
- GENERAL_QUEUE
- GRO_QUEUE (is_gro_queue = true)

---

### 3. Queue Members Table

Maps users to queues they can access.

```sql
CREATE TABLE queue_members (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    queue_id        UUID NOT NULL REFERENCES queues(id),
    user_id         UUID NOT NULL REFERENCES users(id),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Timestamps
    added_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    added_by        UUID REFERENCES users(id),
    removed_at      TIMESTAMP WITH TIME ZONE,
    removed_by      UUID REFERENCES users(id),
    
    -- Constraints
    CONSTRAINT uq_queue_user UNIQUE (queue_id, user_id)
);

-- Indexes
CREATE INDEX idx_queue_members_queue ON queue_members(queue_id) WHERE is_active = TRUE;
CREATE INDEX idx_queue_members_user ON queue_members(user_id) WHERE is_active = TRUE;
```

---

### 4. Categories Table

Complaint categories (hierarchical - supports parent/child).

```sql
CREATE TABLE categories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id       UUID REFERENCES categories(id),
    code            VARCHAR(50) UNIQUE NOT NULL,
    name            VARCHAR(100) NOT NULL,
    description     TEXT,
    
    -- Routing
    default_queue_id    UUID REFERENCES queues(id),
    is_sensitive        BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- SLA (can be overridden by sla_configs)
    default_priority    case_priority NOT NULL DEFAULT 'MEDIUM',
    
    -- Display
    display_order       INTEGER DEFAULT 0,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_by      UUID REFERENCES users(id)
);

-- Indexes
CREATE INDEX idx_categories_parent ON categories(parent_id);
CREATE INDEX idx_categories_code ON categories(code);
CREATE INDEX idx_categories_is_active ON categories(is_active);
CREATE INDEX idx_categories_is_sensitive ON categories(is_sensitive) WHERE is_sensitive = TRUE;
```

**Notes:**
- `parent_id` NULL = top-level category (Domain)
- `parent_id` NOT NULL = subcategory
- `is_sensitive` = TRUE routes directly to GRO Queue

---

### 5. SLA Configs Table

SLA configuration per category and priority.

```sql
CREATE TABLE sla_configs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id         UUID NOT NULL REFERENCES categories(id),
    priority            case_priority NOT NULL,
    
    -- SLA times in minutes
    ack_sla_minutes         INTEGER NOT NULL,
    response_sla_minutes    INTEGER NOT NULL,
    resolution_sla_minutes  INTEGER NOT NULL,
    regulatory_sla_minutes  INTEGER,  -- NULL if not applicable
    
    -- Calendar settings
    use_business_hours      BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Status
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_by      UUID REFERENCES users(id),
    
    -- Constraints
    CONSTRAINT uq_sla_category_priority UNIQUE (category_id, priority)
);

-- Indexes
CREATE INDEX idx_sla_configs_category ON sla_configs(category_id) WHERE is_active = TRUE;
```

---

### 6. Cases Table

Core complaint/ticket records.

```sql
CREATE TABLE cases (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_number         VARCHAR(20) UNIQUE NOT NULL,  -- BNF-2026-00001
    
    -- Customer info (from Synoriq, stored for reference)
    customer_id         VARCHAR(50) NOT NULL,  -- Synoriq customer ID
    customer_name       VARCHAR(200) NOT NULL,
    customer_mobile     VARCHAR(15) NOT NULL,
    customer_email      VARCHAR(255),
    loan_account_number VARCHAR(50),
    
    -- Classification
    category_id         UUID NOT NULL REFERENCES categories(id),
    priority            case_priority NOT NULL DEFAULT 'MEDIUM',
    
    -- Source
    channel             channel_type NOT NULL,
    conversation_id     UUID,  -- Set after conversation created
    
    -- Status
    status              case_status NOT NULL DEFAULT 'NEW',
    
    -- Assignment
    assigned_queue_id   UUID REFERENCES queues(id),
    assigned_to         UUID REFERENCES users(id),
    assigned_at         TIMESTAMP WITH TIME ZONE,
    picked_at           TIMESTAMP WITH TIME ZONE,
    
    -- Escalation
    is_escalated        BOOLEAN NOT NULL DEFAULT FALSE,
    is_sensitive        BOOLEAN NOT NULL DEFAULT FALSE,
    escalation_count    INTEGER NOT NULL DEFAULT 0,
    escalated_at        TIMESTAMP WITH TIME ZONE,
    escalated_by        UUID REFERENCES users(id),
    escalation_reason   VARCHAR(50),
    
    -- Resolution
    resolution_summary  TEXT,
    resolution_action   TEXT,
    resolved_at         TIMESTAMP WITH TIME ZONE,
    resolved_by         UUID REFERENCES users(id),
    
    -- Closure
    closed_at           TIMESTAMP WITH TIME ZONE,
    closed_by           UUID REFERENCES users(id),
    closure_reason      VARCHAR(100),
    
    -- Reopen tracking
    reopen_count        INTEGER NOT NULL DEFAULT 0,
    last_reopened_at    TIMESTAMP WITH TIME ZONE,
    
    -- Withdrawal
    withdrawal_requested_at TIMESTAMP WITH TIME ZONE,
    withdrawal_reason       TEXT,
    withdrawn_at            TIMESTAMP WITH TIME ZONE,
    withdrawn_by            UUID REFERENCES users(id),
    
    -- Customer satisfaction
    csat_score          INTEGER,  -- 1-5
    csat_feedback       TEXT,
    csat_submitted_at   TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMP WITH TIME ZONE,
    
    -- Constraints
    CONSTRAINT chk_csat_range CHECK (csat_score IS NULL OR (csat_score >= 1 AND csat_score <= 5))
);

-- Indexes for common queries
CREATE INDEX idx_cases_case_number ON cases(case_number);
CREATE INDEX idx_cases_customer_id ON cases(customer_id);
CREATE INDEX idx_cases_customer_mobile ON cases(customer_mobile);
CREATE INDEX idx_cases_status ON cases(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_cases_assigned_queue ON cases(assigned_queue_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_cases_assigned_to ON cases(assigned_to) WHERE deleted_at IS NULL;
CREATE INDEX idx_cases_category ON cases(category_id);
CREATE INDEX idx_cases_priority ON cases(priority) WHERE deleted_at IS NULL;
CREATE INDEX idx_cases_created_at ON cases(created_at DESC);
CREATE INDEX idx_cases_is_escalated ON cases(is_escalated) WHERE is_escalated = TRUE AND deleted_at IS NULL;
CREATE INDEX idx_cases_is_sensitive ON cases(is_sensitive) WHERE is_sensitive = TRUE AND deleted_at IS NULL;

-- Composite index for queue view (unassigned cases)
CREATE INDEX idx_cases_queue_unassigned ON cases(assigned_queue_id, created_at) 
    WHERE assigned_to IS NULL AND deleted_at IS NULL;

-- Composite index for agent's cases
CREATE INDEX idx_cases_agent_status ON cases(assigned_to, status) WHERE deleted_at IS NULL;
```

**Case Number Format:** `BNF-YYYY-NNNNN` (e.g., BNF-2026-00001)

---

### 7. Conversations Table

Chat sessions between customer and system/agent.

```sql
CREATE TABLE conversations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id             UUID REFERENCES cases(id),  -- NULL until case created
    
    -- Customer session
    session_id          VARCHAR(100) UNIQUE NOT NULL,  -- WhatsApp/Web session
    channel             channel_type NOT NULL,
    
    -- Customer info
    customer_id         VARCHAR(50),
    customer_mobile     VARCHAR(15) NOT NULL,
    customer_name       VARCHAR(200),
    
    -- State
    is_authenticated    BOOLEAN NOT NULL DEFAULT FALSE,
    authenticated_at    TIMESTAMP WITH TIME ZONE,
    
    -- AI handling
    is_ai_handling      BOOLEAN NOT NULL DEFAULT TRUE,
    ai_handover_at      TIMESTAMP WITH TIME ZONE,
    handover_reason     VARCHAR(200),
    
    -- Agent handling
    handled_by          UUID REFERENCES users(id),
    
    -- Status
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    ended_at            TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    last_message_at     TIMESTAMP WITH TIME ZONE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_conversations_case ON conversations(case_id);
CREATE INDEX idx_conversations_session ON conversations(session_id);
CREATE INDEX idx_conversations_customer_mobile ON conversations(customer_mobile);
CREATE INDEX idx_conversations_is_active ON conversations(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_conversations_handled_by ON conversations(handled_by) WHERE handled_by IS NOT NULL;
```

---

### 8. Messages Table

Individual messages in a conversation.

```sql
CREATE TABLE messages (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id     UUID NOT NULL REFERENCES conversations(id),
    
    -- Sender
    sender_type         sender_type NOT NULL,
    sender_id           UUID,  -- User ID if agent, NULL if customer/AI
    
    -- Content
    message_type        message_type NOT NULL DEFAULT 'TEXT',
    content             TEXT NOT NULL,
    
    -- Media (if applicable)
    media_url           VARCHAR(500),
    media_mime_type     VARCHAR(100),
    media_size_bytes    INTEGER,
    
    -- Template (if using WhatsApp template)
    template_id         UUID REFERENCES notification_templates(id),
    template_data       JSONB,
    
    -- Internal note flag
    is_internal_note    BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Delivery status (for outbound)
    is_delivered        BOOLEAN,
    delivered_at        TIMESTAMP WITH TIME ZONE,
    is_read             BOOLEAN,
    read_at             TIMESTAMP WITH TIME ZONE,
    
    -- External IDs (WhatsApp message ID, etc.)
    external_id         VARCHAR(100),
    
    -- Timestamps
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_messages_created_at ON messages(conversation_id, created_at);
CREATE INDEX idx_messages_sender_type ON messages(sender_type);
CREATE INDEX idx_messages_is_internal ON messages(conversation_id, is_internal_note) WHERE is_internal_note = TRUE;
```

---

### 9. Case SLA Records Table

Track SLA for each case.

```sql
CREATE TABLE case_sla_records (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id                 UUID NOT NULL REFERENCES cases(id),
    sla_type                sla_type NOT NULL,
    
    -- Times
    start_time              TIMESTAMP WITH TIME ZONE NOT NULL,
    original_due_time       TIMESTAMP WITH TIME ZONE NOT NULL,
    adjusted_due_time       TIMESTAMP WITH TIME ZONE NOT NULL,  -- After pauses
    completed_time          TIMESTAMP WITH TIME ZONE,
    
    -- Status
    status                  sla_status NOT NULL DEFAULT 'PENDING',
    state                   sla_state NOT NULL DEFAULT 'GREEN',
    breach_time             TIMESTAMP WITH TIME ZONE,
    
    -- Pause tracking
    total_paused_minutes    INTEGER NOT NULL DEFAULT 0,
    is_paused               BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Config snapshot (in case config changes)
    sla_minutes             INTEGER NOT NULL,
    used_business_hours     BOOLEAN NOT NULL,
    
    -- Timestamps
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT uq_case_sla_type UNIQUE (case_id, sla_type)
);

-- Indexes
CREATE INDEX idx_case_sla_case ON case_sla_records(case_id);
CREATE INDEX idx_case_sla_status ON case_sla_records(status) WHERE status = 'PENDING';
CREATE INDEX idx_case_sla_state ON case_sla_records(state) WHERE state IN ('YELLOW', 'RED');
CREATE INDEX idx_case_sla_due_time ON case_sla_records(adjusted_due_time) WHERE status = 'PENDING';
```

---

### 10. SLA Pause History Table

Track when SLA timers were paused.

```sql
CREATE TABLE sla_pause_history (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_sla_id         UUID NOT NULL REFERENCES case_sla_records(id),
    
    -- Pause details
    pause_reason        VARCHAR(50) NOT NULL,  -- AWAIT_CUSTOMER, AWAIT_EXTERNAL
    pause_start         TIMESTAMP WITH TIME ZONE NOT NULL,
    pause_end           TIMESTAMP WITH TIME ZONE,
    paused_minutes      INTEGER,  -- Calculated when resumed
    
    -- Who triggered
    paused_by           UUID REFERENCES users(id),
    resumed_by          UUID REFERENCES users(id),
    
    -- Timestamps
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_sla_pause_case_sla ON sla_pause_history(case_sla_id);
CREATE INDEX idx_sla_pause_active ON sla_pause_history(case_sla_id) WHERE pause_end IS NULL;
```

---

### 11. Case Status History Table

Track all status changes.

```sql
CREATE TABLE case_status_history (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id         UUID NOT NULL REFERENCES cases(id),
    
    -- Status change
    from_status     case_status,  -- NULL for initial creation
    to_status       case_status NOT NULL,
    
    -- Who changed
    changed_by      UUID REFERENCES users(id),  -- NULL if system
    changed_by_name VARCHAR(200),  -- Denormalized for audit display
    is_system       BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Context
    reason          TEXT,
    notes           TEXT,
    
    -- Timestamps
    changed_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_case_status_history_case ON case_status_history(case_id);
CREATE INDEX idx_case_status_history_time ON case_status_history(case_id, changed_at DESC);
```

---

### 12. Case Assignment History Table

Track all assignments and reassignments.

```sql
CREATE TABLE case_assignment_history (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id         UUID NOT NULL REFERENCES cases(id),
    
    -- Assignment change
    from_queue_id   UUID REFERENCES queues(id),
    to_queue_id     UUID REFERENCES queues(id),
    from_user_id    UUID REFERENCES users(id),
    to_user_id      UUID REFERENCES users(id),
    
    -- Context
    assignment_type VARCHAR(50) NOT NULL,  -- INITIAL, PICK, REASSIGN, ESCALATE, DE_ESCALATE
    reason          TEXT,
    
    -- Who did it
    assigned_by     UUID REFERENCES users(id),  -- NULL if system
    is_system       BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Timestamps
    assigned_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_case_assignment_history_case ON case_assignment_history(case_id);
CREATE INDEX idx_case_assignment_history_time ON case_assignment_history(case_id, assigned_at DESC);
CREATE INDEX idx_case_assignment_history_user ON case_assignment_history(to_user_id);
```

---

### 13. Escalation History Table

Track escalations and de-escalations.

```sql
CREATE TABLE escalation_history (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id         UUID NOT NULL REFERENCES cases(id),
    
    -- Escalation details
    type            escalation_type NOT NULL,
    trigger         escalation_trigger NOT NULL,
    reason_code     VARCHAR(50),
    reason_text     TEXT,
    
    -- From/To
    from_user_id    UUID REFERENCES users(id),
    to_user_id      UUID REFERENCES users(id),
    
    -- GRO guidance (for de-escalation)
    guidance        TEXT,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    acknowledged_at TIMESTAMP WITH TIME ZONE
);

-- Indexes
CREATE INDEX idx_escalation_history_case ON escalation_history(case_id);
CREATE INDEX idx_escalation_history_time ON escalation_history(case_id, created_at DESC);
CREATE INDEX idx_escalation_history_to_user ON escalation_history(to_user_id) WHERE type = 'ESCALATION';
```

---

### 14. Notification Templates Table

Pre-approved templates for customer communications.

```sql
CREATE TABLE notification_templates (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(50) UNIQUE NOT NULL,
    name            VARCHAR(100) NOT NULL,
    description     TEXT,
    
    -- Template type
    channel         notification_channel NOT NULL,
    
    -- Content
    subject         VARCHAR(500),  -- For email
    body            TEXT NOT NULL,
    
    -- Variables (JSON array of variable names)
    variables       JSONB NOT NULL DEFAULT '[]',
    
    -- WhatsApp specific
    whatsapp_template_id    VARCHAR(100),  -- Meta template ID
    
    -- Status
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_by      UUID REFERENCES users(id)
);

-- Indexes
CREATE INDEX idx_notification_templates_code ON notification_templates(code);
CREATE INDEX idx_notification_templates_channel ON notification_templates(channel) WHERE is_active = TRUE;
```

---

### 15. Notifications Table

External notifications (Email, WhatsApp, SMS).

```sql
CREATE TABLE notifications (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Type
    channel             notification_channel NOT NULL,
    recipient_type      VARCHAR(20) NOT NULL,  -- CUSTOMER, STAFF
    
    -- Recipient
    recipient_id        VARCHAR(100),  -- Customer ID or User ID
    recipient_email     VARCHAR(255),
    recipient_mobile    VARCHAR(15),
    
    -- Template
    template_id         UUID REFERENCES notification_templates(id),
    template_code       VARCHAR(50),
    template_data       JSONB NOT NULL DEFAULT '{}',
    
    -- Rendered content (for audit)
    rendered_subject    VARCHAR(500),
    rendered_body       TEXT,
    
    -- Related case
    case_id             UUID REFERENCES cases(id),
    
    -- Status
    status              notification_status NOT NULL DEFAULT 'PENDING',
    attempts            INTEGER NOT NULL DEFAULT 0,
    max_attempts        INTEGER NOT NULL DEFAULT 4,
    
    -- Error tracking
    last_error          TEXT,
    last_attempt_at     TIMESTAMP WITH TIME ZONE,
    
    -- Delivery
    sent_at             TIMESTAMP WITH TIME ZONE,
    delivered_at        TIMESTAMP WITH TIME ZONE,
    external_id         VARCHAR(100),  -- Provider message ID
    
    -- Timestamps
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_notifications_status ON notifications(status) WHERE status IN ('PENDING', 'FAILED');
CREATE INDEX idx_notifications_case ON notifications(case_id);
CREATE INDEX idx_notifications_recipient ON notifications(recipient_id);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
```

---

### 16. In-App Notifications Table

Real-time notifications for staff portal.

```sql
CREATE TABLE in_app_notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id),
    
    -- Content
    type            VARCHAR(50) NOT NULL,  -- ASSIGNMENT, SLA_WARNING, SLA_BREACH, ESCALATION, etc.
    title           VARCHAR(200) NOT NULL,
    message         TEXT NOT NULL,
    priority        VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',  -- CRITICAL, HIGH, MEDIUM, LOW
    
    -- Link
    case_id         UUID REFERENCES cases(id),
    link_url        VARCHAR(500),
    
    -- Status
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    read_at         TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_in_app_notifications_user ON in_app_notifications(user_id);
CREATE INDEX idx_in_app_notifications_unread ON in_app_notifications(user_id, is_read, created_at DESC) 
    WHERE is_read = FALSE;
CREATE INDEX idx_in_app_notifications_case ON in_app_notifications(case_id);
```

---

### 17. Attachments Table

File attachments for cases.

```sql
CREATE TABLE attachments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id         UUID NOT NULL REFERENCES cases(id),
    message_id      UUID REFERENCES messages(id),
    
    -- File info
    file_name       VARCHAR(255) NOT NULL,
    file_type       VARCHAR(100) NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    
    -- Storage
    s3_bucket       VARCHAR(100) NOT NULL,
    s3_key          VARCHAR(500) NOT NULL,
    
    -- Metadata
    uploaded_by     UUID REFERENCES users(id),  -- NULL if customer
    uploaded_by_type VARCHAR(20) NOT NULL,  -- CUSTOMER, STAFF
    description     TEXT,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMP WITH TIME ZONE
);

-- Indexes
CREATE INDEX idx_attachments_case ON attachments(case_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_attachments_message ON attachments(message_id);
```

---

### 18. Audit Logs Table

Comprehensive audit trail.

```sql
CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Actor
    user_id         UUID REFERENCES users(id),
    user_name       VARCHAR(200),
    user_role       user_role,
    ip_address      VARCHAR(45),
    user_agent      TEXT,
    
    -- Action
    action          audit_action NOT NULL,
    entity_type     VARCHAR(50) NOT NULL,  -- CASE, USER, QUEUE, etc.
    entity_id       UUID NOT NULL,
    
    -- Details
    description     TEXT NOT NULL,
    old_values      JSONB,
    new_values      JSONB,
    metadata        JSONB,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- Partition by month for performance (optional, implement if volume is high)
-- CREATE TABLE audit_logs_y2026m11 PARTITION OF audit_logs
--     FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
```

---

### 19. Holidays Table

Business calendar for SLA calculations.

```sql
CREATE TABLE holidays (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date            DATE NOT NULL,
    name            VARCHAR(100) NOT NULL,
    description     TEXT,
    
    -- Type
    is_full_day     BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Scope
    applies_to_all  BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_by      UUID REFERENCES users(id),
    
    -- Constraints
    CONSTRAINT uq_holiday_date UNIQUE (date)
);

-- Indexes
CREATE INDEX idx_holidays_date ON holidays(date);
CREATE INDEX idx_holidays_year ON holidays(EXTRACT(YEAR FROM date));
```

---

### 20. System Settings Table

Key-value configuration store.

```sql
CREATE TABLE system_settings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key             VARCHAR(100) UNIQUE NOT NULL,
    value           TEXT NOT NULL,
    value_type      VARCHAR(20) NOT NULL DEFAULT 'STRING',  -- STRING, NUMBER, BOOLEAN, JSON
    description     TEXT,
    
    -- Categorization
    category        VARCHAR(50) NOT NULL,  -- GENERAL, SLA, NOTIFICATION, BUSINESS_HOURS
    
    -- Access
    is_editable     BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_by      UUID REFERENCES users(id)
);

-- Indexes
CREATE INDEX idx_system_settings_key ON system_settings(key);
CREATE INDEX idx_system_settings_category ON system_settings(category);
```

**Default Settings:**
```sql
INSERT INTO system_settings (key, value, value_type, category, description) VALUES
('BUSINESS_HOURS_START', '09:00', 'STRING', 'BUSINESS_HOURS', 'Business hours start time'),
('BUSINESS_HOURS_END', '18:00', 'STRING', 'BUSINESS_HOURS', 'Business hours end time'),
('WORKING_DAYS', '["MON","TUE","WED","THU","FRI","SAT"]', 'JSON', 'BUSINESS_HOURS', 'Working days'),
('TIMEZONE', 'Asia/Kolkata', 'STRING', 'GENERAL', 'System timezone'),
('CASE_REOPEN_WINDOW_DAYS', '30', 'NUMBER', 'GENERAL', 'Days within which case can be reopened'),
('SLA_WARNING_THRESHOLD_PERCENT', '75', 'NUMBER', 'SLA', 'Percentage at which SLA warning triggers'),
('MAX_REOPEN_COUNT_BEFORE_ESCALATE', '2', 'NUMBER', 'ESCALATION', 'Reopens before auto-escalation');
```

---

### 21. Customer Sessions Table

Track customer authentication sessions and OTP attempts for audit trail.

```sql
CREATE TABLE customer_sessions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Customer identification
    customer_mobile     VARCHAR(15) NOT NULL,
    customer_id         VARCHAR(50),  -- Synoriq customer ID (set after auth)
    
    -- Session
    session_id          VARCHAR(100) UNIQUE NOT NULL,
    channel             channel_type NOT NULL,
    
    -- Authentication state
    is_authenticated    BOOLEAN NOT NULL DEFAULT FALSE,
    authenticated_at    TIMESTAMP WITH TIME ZONE,
    
    -- OTP tracking (for audit, actual OTP in Redis)
    otp_requested_at    TIMESTAMP WITH TIME ZONE,
    otp_attempts        INTEGER NOT NULL DEFAULT 0,
    otp_verified_at     TIMESTAMP WITH TIME ZONE,
    last_otp_attempt_at TIMESTAMP WITH TIME ZONE,
    
    -- Rate limiting audit
    is_blocked          BOOLEAN NOT NULL DEFAULT FALSE,
    blocked_at          TIMESTAMP WITH TIME ZONE,
    blocked_until       TIMESTAMP WITH TIME ZONE,
    block_reason        VARCHAR(100),
    
    -- Session lifecycle
    expires_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    last_activity_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    ended_at            TIMESTAMP WITH TIME ZONE,
    
    -- Device info (for security audit)
    ip_address          VARCHAR(45),
    user_agent          TEXT,
    
    -- Timestamps
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_customer_sessions_mobile ON customer_sessions(customer_mobile);
CREATE INDEX idx_customer_sessions_session ON customer_sessions(session_id);
CREATE INDEX idx_customer_sessions_customer ON customer_sessions(customer_id) WHERE customer_id IS NOT NULL;
CREATE INDEX idx_customer_sessions_active ON customer_sessions(customer_mobile, is_authenticated) 
    WHERE ended_at IS NULL;
CREATE INDEX idx_customer_sessions_blocked ON customer_sessions(customer_mobile, is_blocked) 
    WHERE is_blocked = TRUE;
```

**Notes:**
- Actual OTP values stored in Redis (5 min TTL) for security
- This table maintains audit trail of all OTP attempts
- Rate limiting history preserved for security analysis
- Device fingerprinting fields for fraud detection

---

### 22. Case Number Counter Table

Year-wise case number tracking for yearly reset.

```sql
CREATE TABLE case_number_counters (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    year            INTEGER NOT NULL,
    last_number     INTEGER NOT NULL DEFAULT 0,
    
    -- Timestamps
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT uq_case_counter_year UNIQUE (year)
);

-- Index
CREATE INDEX idx_case_number_counters_year ON case_number_counters(year);
```

---

## Relationships Summary

| Parent | Child | Relationship | FK Column |
|--------|-------|--------------|-----------|
| users | cases | 1:N | assigned_to |
| users | queue_members | 1:N | user_id |
| users | audit_logs | 1:N | user_id |
| users | in_app_notifications | 1:N | user_id |
| queues | queue_members | 1:N | queue_id |
| queues | cases | 1:N | assigned_queue_id |
| queues | categories | 1:N | default_queue_id |
| categories | cases | 1:N | category_id |
| categories | sla_configs | 1:N | category_id |
| categories | categories | 1:N (self) | parent_id |
| cases | conversations | 1:1 | case_id |
| cases | case_sla_records | 1:N | case_id |
| cases | case_status_history | 1:N | case_id |
| cases | case_assignment_history | 1:N | case_id |
| cases | escalation_history | 1:N | case_id |
| cases | attachments | 1:N | case_id |
| cases | notifications | 1:N | case_id |
| conversations | messages | 1:N | conversation_id |
| case_sla_records | sla_pause_history | 1:N | case_sla_id |
| notification_templates | notifications | 1:N | template_id |

---

## Indexes Summary

### High-Priority Indexes (Critical for Performance)

| Table | Index | Purpose |
|-------|-------|---------|
| cases | idx_cases_status | Filter by status (most common query) |
| cases | idx_cases_assigned_to | Agent's case list |
| cases | idx_cases_queue_unassigned | Queue view for unassigned cases |
| case_sla_records | idx_case_sla_due_time | SLA monitoring queries |
| in_app_notifications | idx_in_app_notifications_unread | Notification bell badge |
| messages | idx_messages_conversation | Conversation history |

---

## Data Retention

| Table | Retention | Notes |
|-------|-----------|-------|
| cases | 7 years | Regulatory requirement |
| audit_logs | 7 years | Compliance requirement |
| messages | 7 years | Part of case record |
| notifications | 2 years | For delivery tracking |
| in_app_notifications | 90 days | Read notifications can be archived |
| customer_sessions | 1 year | Security audit trail |

---

## Migration Notes

### Migration Order

Execute in this order to respect foreign key dependencies:

1. Enum types (all CREATE TYPE statements)
2. `users` (no FK dependencies)
3. `queues` (FK to users for created_by)
4. `queue_members` (FK to queues, users)
5. `categories` (FK to queues, users, self-reference)
6. `sla_configs` (FK to categories, users)
7. `notification_templates` (FK to users) - **before messages table**
8. `cases` (FK to categories, queues, users)
9. `conversations` (FK to cases, users)
10. `messages` (FK to conversations, users, notification_templates)
11. All other tables...

### Case Number Generation (Yearly Reset)

```sql
-- Function to generate case numbers with yearly reset
CREATE OR REPLACE FUNCTION generate_case_number()
RETURNS VARCHAR(20) AS $$
DECLARE
    current_year INTEGER;
    next_number INTEGER;
BEGIN
    current_year := EXTRACT(YEAR FROM NOW())::INTEGER;
    
    -- Insert or update counter for current year (atomic operation)
    INSERT INTO case_number_counters (year, last_number)
    VALUES (current_year, 1)
    ON CONFLICT (year) 
    DO UPDATE SET 
        last_number = case_number_counters.last_number + 1,
        updated_at = NOW()
    RETURNING last_number INTO next_number;
    
    RETURN 'BNF-' || current_year || '-' || LPAD(next_number::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;
```

**Example output:**
- 2026: BNF-2026-00001, BNF-2026-00002, ...
- 2027: BNF-2027-00001 (resets to 1)

3. **Updated_at Trigger:**
   ```sql
   CREATE OR REPLACE FUNCTION update_updated_at()
   RETURNS TRIGGER AS $$
   BEGIN
       NEW.updated_at = NOW();
       RETURN NEW;
   END;
   $$ LANGUAGE plpgsql;
   
   -- Apply to all tables with updated_at
   CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
       FOR EACH ROW EXECUTE FUNCTION update_updated_at();
   -- ... repeat for other tables
   ```

---

## Summary

| Aspect | Count |
|--------|-------|
| Tables | 22 |
| Enum Types | 17 |
| Foreign Keys | ~40 |
| Indexes | ~55 |

**Key Design Decisions:**
1. UUID primary keys for distributed compatibility
2. Soft deletes for audit trail
3. Denormalized `changed_by_name` in history tables for audit display
4. Separate tables for SLA, status, and assignment history (vs. single history table)
5. JSONB for flexible template variables and metadata
6. Year-wise case number counters for yearly reset
7. Customer sessions table for OTP audit trail (actual OTP in Redis)

---

*Document Version: 1.1*  
*Last Updated: 2026-11-20*  
*Status: Complete*
