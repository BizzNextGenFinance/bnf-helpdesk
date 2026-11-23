# BNF Helpdesk - Implementation Context Document

> **Purpose:** This document provides complete context for implementing BNF Helpdesk. Reference this when starting any new conversation thread to maintain continuity.

---

## 1. Project Overview

**What we're building:** AI-first customer service and complaint management system for Business NextGen Finance (BNF), an NBFC focused on MSME lending in India.

**Design Principle:** AI-first, human-accountable, omnichannel, API-led, audit-ready

**Current Phase:** MVP (Release 1)

---

## 2. MVP Scope

### User Roles (5)
| Role | Description |
|------|-------------|
| Customer | BNF loan customers interacting via WhatsApp/Web |
| Agent | Customer service team handling cases |
| Supervisor | Team leads monitoring SLA and approving resolutions |
| GRO | Grievance Redressal Officer (RBI mandated) for escalations |
| Admin | System configuration and user management |

### Channels (3)
1. WhatsApp Business
2. Web Chat (BNF website)
3. Employee Portal (internal)

### Core Features (MVP)
- FAQ/Knowledge base (RAG)
- Customer authentication (OTP)
- Loan/EMI status inquiry (via Synoriq API)
- Complaint registration
- Case management with auto case numbers (BNF-2526-000001)
- SLA tracking (response + resolution time)
- Human handover from AI
- SMS/Email acknowledgements
- Basic dashboards

### Out of Scope (MVP)
- Mobile App (Release 2)
- Email ingestion (Release 2)
- Voice AI/IVR (Release 3)
- Duplicate detection (Release 2)
- Proactive notifications (Release 3)
- AUDIO message type (Release 3)

---

## 3. Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React + Vite + TypeScript + Tailwind CSS |
| Backend API | Node.js + Express.js + TypeScript |
| ORM | Sequelize |
| Database | PostgreSQL (with pgvector for embeddings) |
| AI Engine | Python + FastAPI + LangChain + AWS Bedrock (Claude) |
| Real-time | Socket.io |
| Cache | Redis |
| Queue | BullMQ (Redis-based) |
| File Storage | AWS S3 |
| Email | AWS SES |
| SMS | MSG91 or Twilio |
| Cloud | AWS (ECS, RDS, ElastiCache, S3, Bedrock) |

---

## 4. Architecture Decisions

### 4.1 Separate Services
- **Backend API** (Node.js) - Business logic, REST APIs, WebSocket
- **AI Engine** (Python) - LLM integration, RAG, intent classification
- **Reason:** Independent scaling, Python ecosystem better for AI/ML

### 4.2 Synoriq Integration
- Synoriq = BNF's core Loan Management System
- **Decision:** Fetch customer/loan data via API, don't duplicate in our DB
- Store only: `synoriq_customer_id` reference
- Real-time fetch for: loan details, EMI status, payment history

### 4.3 Human Handover
- **Implementation:** System Prompt + Tool approach
- System prompt tells LLM WHEN to handover (frustration, complexity, explicit request)
- Tool `request_human_handover` provides HOW (with reason, priority, summary)

### 4.4 Event-Driven Architecture
- Use Redis Pub/Sub for MVP (upgrade to AWS EventBridge post-MVP)
- Events for: SLA tracking, notifications, audit logging, assignment

### 4.5 Repository Pattern
- No direct ORM calls in services
- All database access through repository interfaces
- Enables testing with mocks, future DB changes

---

## 5. Development Philosophy

> **"Build systems properly, not just to finish."** Every implementation should be done such that when a senior developer reviews this codebase later, they should appreciate the architecture.

### Mandatory Principles
| Principle | What it means |
|-----------|---------------|
| SOLID | Single responsibility, Open-closed, Liskov, Interface segregation, Dependency inversion |
| Clean Architecture | Controller → Service → Repository (no shortcuts) |
| Repository Pattern | Abstract database layer, depend on interfaces |
| Interface-based DI | Depend on abstractions, not concrete classes |
| Event-Driven | Cross-cutting concerns via events (SLA, notifications) |
| Proper Error Handling | Custom exceptions, error codes, structured responses |
| Comprehensive Testing | Unit tests + Integration tests |
| API Documentation | Swagger/OpenAPI for all endpoints |

### Anti-Patterns to Avoid
- Copy-pasting code just to make it work
- Skipping architecture for speed
- Direct database calls in controllers/services
- Hardcoding values that should be configurable
- Building without considering scalability

### The Test
> "Can a new developer onboard in 1 week and contribute confidently?"

---

## 6. Design Documents (Completed)

All designs are complete and stored in `.claude/docs/`:

### High-Level Design (HLD)
Location: `.claude/docs/design/hld/`
| Document | Description |
|----------|-------------|
| 00-index.md | HLD overview and navigation |
| 01-system-context.md | External systems, actors, boundaries |
| 02-container-diagram.md | Services, databases, message flows |
| 03-component-design.md | Internal structure of each service |
| 04-data-architecture.md | Data flow, storage strategy |
| 05-integration-architecture.md | External integrations (Synoriq, WhatsApp, etc.) |
| 06-deployment-architecture.md | AWS infrastructure, environments |
| 07-cross-cutting-concerns.md | Logging, monitoring, security |
| 08-technology-decisions.md | Tech stack rationale |

### Low-Level Design (LLD)
Location: `.claude/docs/design/lld/`
| Document | Description |
|----------|-------------|
| 00-index.md | LLD overview and navigation |
| 01-database-schema.md | 22 tables, 17 enums, ~55 indexes, all relationships |
| 02-api-contracts.md | 56 REST endpoints + 14 WebSocket events |
| 03-service-interfaces.md | 30 interfaces (15 repositories + 10 services + 5 external) |
| 04-event-definitions.md | 34 domain events with subscription matrix |
| 05-error-codes.md | 98 error codes across 7 categories |
| 06-security-design.md | Auth flows, RBAC, encryption, rate limiting, compliance |

### Workflows
Location: `.claude/docs/workflows/`
- Role journeys: Customer, Support Staff, GRO, Admin
- System workflows: Case Lifecycle, SLA Engine, AI Decision Flow, Assignment Rules, Notification Flow, Escalation Logic

---

## 7. Implementation Modules (12 Total)

### Phase 1: Foundation (Week 1)

#### Module 1: Project Setup & Infrastructure
**Duration:** 2-3 days | **Dependencies:** None

**Deliverables:**
- Monorepo structure (backend, ai-engine, frontend)
- Backend: Express.js + TypeScript + Clean Architecture folders
- AI Engine: FastAPI + Python setup
- Frontend: React + Vite + TypeScript + Tailwind
- Docker Compose (PostgreSQL + Redis)
- ESLint, Prettier, Husky, TypeScript configs
- Environment variables (.env.example)
- Logger setup (Winston/Pino)
- Health check endpoints

**Folder Structure:**
```
bnf-helpdesk/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment, database config
│   │   ├── controllers/     # HTTP request handlers
│   │   ├── services/        # Business logic (implements interfaces)
│   │   ├── repositories/    # Data access (implements interfaces)
│   │   ├── models/          # Sequelize models
│   │   ├── interfaces/      # TypeScript interfaces (contracts)
│   │   ├── middlewares/     # Auth, validation, error handling
│   │   ├── routes/          # API route definitions
│   │   ├── events/          # Event emitters and handlers
│   │   ├── utils/           # Helpers, constants
│   │   ├── errors/          # Custom error classes
│   │   └── app.ts
│   ├── tests/
│   └── package.json
├── ai-engine/
│   ├── app/
│   │   ├── api/             # FastAPI routes
│   │   ├── services/        # AI logic, RAG
│   │   ├── prompts/         # System prompts
│   │   └── main.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/        # API clients
│   │   ├── store/
│   │   └── App.tsx
│   └── package.json
├── docker-compose.yml
└── .env.example
```

---

#### Module 2: Database Layer
**Duration:** 3-4 days | **Dependencies:** Module 1

**Deliverables:**
- Sequelize configuration
- All 22 models with associations
- Migration files
- Seed files (categories, SLA rules, admin user)
- Base repository with CRUD
- All 15 repositories from LLD
- Unit tests

**Key Tables:** User, Customer, Case, Conversation, Message, Category, Queue, SlaRule, CaseSlaTracker, KnowledgeArticle, AuditLog, etc.

**Reference:** `.claude/docs/design/lld/01-database-schema.md`

---

### Phase 2: Core Backend (Week 2-3)

#### Module 3: Authentication
**Duration:** 3-4 days | **Dependencies:** Module 2

**Deliverables:**
- JWT RS256 (staff auth)
- Login/logout/refresh endpoints
- OTP service (customer auth)
- Auth middleware
- Rate limiting for auth endpoints

**Key Endpoints:**
```
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/refresh
POST /api/v1/auth/otp/request
POST /api/v1/auth/otp/verify
```

---

#### Module 4: User & Role Management
**Duration:** 2-3 days | **Dependencies:** Module 3

**Deliverables:**
- User CRUD
- RBAC middleware
- Permission checking
- Password reset
- Queue assignment

---

#### Module 5: Queue & Category Management
**Duration:** 2 days | **Dependencies:** Module 4

**Deliverables:**
- Queue CRUD
- Category CRUD with hierarchy
- SLA rule configuration
- Category-Queue mapping

---

#### Module 6: Case Management
**Duration:** 4-5 days | **Dependencies:** Module 5

**Deliverables:**
- Case creation with auto case number (BNF-2526-000001)
- Case CRUD with state machine
- Case assignment (manual + auto)
- Case history logging
- SLA tracker initialization
- Search with filters + pagination
- Escalation flows

**Reference:** `.claude/docs/design/lld/02-api-contracts.md`

---

### Phase 3: Advanced Features (Week 4-5)

#### Module 7: AI Integration
**Duration:** 5-6 days | **Dependencies:** Module 6

**Deliverables:**
- AI Engine FastAPI setup
- AWS Bedrock integration (Claude)
- LangChain + RAG pipeline
- Vector store (pgvector)
- Intent classification
- Human handover tool
- Confidence scoring

---

#### Module 8: Real-time (WebSocket)
**Duration:** 3-4 days | **Dependencies:** Module 7

**Deliverables:**
- Socket.io setup
- WebSocket authentication
- Real-time messaging
- Typing indicators
- Agent presence
- SLA breach alerts

**Events:** message:send, message:new, case:assigned, sla:warning, etc.

---

#### Module 9: Notifications
**Duration:** 2-3 days | **Dependencies:** Module 6

**Deliverables:**
- SMS integration (MSG91)
- Email integration (AWS SES)
- Template management
- BullMQ async queue
- Event-triggered notifications

---

### Phase 4: Frontend (Week 6-8)

#### Module 10: Admin Portal
**Duration:** 5-6 days | **Dependencies:** Module 5, 9

**Pages:** Dashboard, Users, Queues, Categories, Settings, Audit Logs

---

#### Module 11: Agent Dashboard
**Duration:** 6-7 days | **Dependencies:** Module 8, 10

**Pages:** Inbox, Case Detail, Chat Interface, Supervisor View, GRO View

---

### Phase 5: Integration (Week 9-10)

#### Module 12: E2E Testing & Deployment
**Duration:** 5-6 days | **Dependencies:** All

**Deliverables:**
- E2E tests (Playwright)
- Load testing (k6)
- Dockerfiles
- AWS infrastructure
- CI/CD pipeline

---

## 8. Key Database Entities

| Entity | Purpose | Key Fields |
|--------|---------|------------|
| User | Staff members | email, role (ADMIN/GRO/SUPERVISOR/AGENT), status |
| Customer | BNF loan customers | phone, synoriq_customer_id, is_verified |
| Case | Complaints/queries | case_number, status, priority, category_id, assigned_to |
| Conversation | Chat session | case_id, channel, status |
| Message | Individual message | conversation_id, sender_type, content, ai_confidence |
| Category | Case categories | name, parent_id (hierarchy), is_active |
| Queue | Agent groups | name, assignment_strategy |
| SlaRule | SLA configuration | category_id, priority, response_time_mins, resolution_time_mins |
| KnowledgeArticle | FAQ content | title, content, embedding (vector) |

---

## 9. Key Enums

```typescript
// Case status flow
CaseStatus: OPEN → IN_PROGRESS → PENDING_CUSTOMER → RESOLVED → CLOSED
                 ↘ ESCALATED_L1 → ESCALATED_L2 → ESCALATED_GRO

// User roles
UserRole: ADMIN | GRO | SUPERVISOR | AGENT

// Case priority
Priority: LOW | MEDIUM | HIGH | CRITICAL

// Message sender
SenderType: CUSTOMER | AGENT | AI | SYSTEM

// Channel
Channel: WHATSAPP | WEB_CHAT | PORTAL | EMAIL | SMS

// Assignment strategy
AssignmentStrategy: ROUND_ROBIN | LEAST_LOADED | MANUAL
```

---

## 10. Rate Limiting Rules

| Endpoint | Limit | Window | Reason |
|----------|-------|--------|--------|
| Login | 5 | 15 min | Brute force prevention |
| OTP Request | 5 | 1 hour | SMS cost, abuse |
| OTP Verify | 3 | 5 min | OTP brute force |
| Chat Messages | 30 | 1 min | Message flood |
| File Upload | 10 | 1 min | Storage abuse |
| General API | 100 | 1 min | Overall protection |

---

## 11. Error Code Format

```
{CATEGORY}{SUBCATEGORY}{NUMBER}

Categories:
- AUTH (1xxx) - Authentication
- AUTHZ (2xxx) - Authorization  
- VAL (3xxx) - Validation
- BIZ (4xxx) - Business logic
- RES (5xxx) - Resource
- EXT (6xxx) - External service
- SYS (7xxx) - System

Example: AUTH1001 = Invalid credentials
```

**Reference:** `.claude/docs/design/lld/05-error-codes.md`

---

## 12. How to Use This Document

### Starting a new module thread:

1. **Reference this document** at the start of conversation
2. **Specify which module** you're implementing
3. **Reference specific LLD docs** for detailed specs

### Example prompt for Module 3 (Authentication):
```
I'm implementing BNF Helpdesk Module 3: Authentication.

Context document: .claude/docs/implementation/IMPLEMENTATION-CONTEXT.md
LLD Reference: .claude/docs/design/lld/02-api-contracts.md (Auth endpoints)
LLD Reference: .claude/docs/design/lld/06-security-design.md (Auth flows)

Module 2 (Database Layer) is complete. Please implement:
1. JWT RS256 setup
2. Staff login/logout/refresh endpoints
3. OTP service for customer auth
4. Auth middleware
5. Rate limiting

Follow the development philosophy in CLAUDE.md.
```

---

## 13. Quick Reference Links

| Document | Path |
|----------|------|
| Business Requirements | `Business Requirement Document.pdf` |
| Main CLAUDE.md | `CLAUDE.md` |
| Database Schema | `.claude/docs/design/lld/01-database-schema.md` |
| API Contracts | `.claude/docs/design/lld/02-api-contracts.md` |
| Service Interfaces | `.claude/docs/design/lld/03-service-interfaces.md` |
| Event Definitions | `.claude/docs/design/lld/04-event-definitions.md` |
| Error Codes | `.claude/docs/design/lld/05-error-codes.md` |
| Security Design | `.claude/docs/design/lld/06-security-design.md` |
| Implementation Roadmap | `.claude/docs/implementation/00-roadmap.md` |
