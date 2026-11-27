# BNF Helpdesk - Implementation Roadmap

## Overview

This roadmap breaks down the implementation into **12 independent modules**. Each module can be completed in a separate conversation/thread and has clear dependencies.

**Estimated Timeline:** 8-10 weeks (1 developer)

---

## Module Dependency Graph

```
Phase 1 (Foundation)
├── Module 1: Project Setup ──────────────────┐
└── Module 2: Database Layer ─────────────────┤
                                              │
Phase 2 (Core Backend)                        ▼
├── Module 3: Authentication ─────────────────┤
├── Module 4: User & Role Management ─────────┤
├── Module 5: Queue & Category Setup ─────────┤
└── Module 6: Case Management ────────────────┤
                                              │
Phase 3 (Advanced Features)                   ▼
├── Module 7: AI Integration ─────────────────┤
├── Module 8: Real-time (WebSocket) ──────────┤
└── Module 9: Notifications (SMS/Email) ──────┤
                                              │
Phase 4 (Frontend)                            ▼
├── Module 10: Admin Portal ──────────────────┤
└── Module 11: Agent Dashboard ───────────────┤
                                              │
Phase 5 (Integration)                         ▼
└── Module 12: E2E Testing & Deployment ──────┘
```

---

## Phase 1: Foundation (Week 1)

### Module 1: Project Setup & Infrastructure
**Duration:** 2-3 days | **Dependencies:** None

**Deliverables:**
- [ ] Monorepo structure (backend, ai-engine, frontend)
- [ ] Backend: Express.js + TypeScript setup
- [ ] AI Engine: FastAPI + Python setup
- [ ] Frontend: React + Vite + TypeScript setup
- [ ] Docker Compose for local development
- [ ] PostgreSQL + Redis containers
- [ ] ESLint, Prettier, Husky configuration
- [ ] Environment variables structure (.env.example)
- [ ] Base folder structure (Clean Architecture)
- [ ] Logger setup (Winston/Pino)
- [ ] Health check endpoints

**Folder Structure:**
```
bnf-helpdesk/
├── backend/               # Node.js + Express + Sequelize
│   ├── src/
│   │   ├── config/        # Environment, database config
│   │   ├── controllers/   # HTTP request handlers
│   │   ├── services/      # Business logic
│   │   ├── repositories/  # Data access layer
│   │   ├── models/        # Sequelize models
│   │   ├── interfaces/    # TypeScript interfaces
│   │   ├── middlewares/   # Auth, validation, error handling
│   │   ├── routes/        # API route definitions
│   │   ├── events/        # Event emitters and handlers
│   │   ├── utils/         # Helpers, constants
│   │   └── app.ts         # Express app setup
│   ├── tests/
│   └── package.json
├── ai-engine/             # Python + FastAPI + LangChain
│   ├── app/
│   │   ├── api/           # FastAPI routes
│   │   ├── services/      # AI logic, RAG
│   │   ├── prompts/       # System prompts
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
├── frontend/              # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/      # API clients
│   │   ├── store/         # State management
│   │   └── App.tsx
│   └── package.json
├── docker-compose.yml
├── .env.example
└── README.md
```

---

### Module 2: Database Layer
**Duration:** 3-4 days | **Dependencies:** Module 1

**Deliverables:**
- [ ] Sequelize configuration (connection pooling, SSL)
- [ ] All 22 models with proper associations
- [ ] Migration files for all tables
- [ ] Seed files (categories, SLA rules, admin user)
- [ ] Repository pattern implementation
- [ ] Base repository with common CRUD operations
- [ ] All 15 repositories from LLD
- [ ] Unit tests for repositories

**Models to Create (in order):**
1. `User` (no dependencies)
2. `Category` (no dependencies)
3. `Queue` (no dependencies)
4. `SlaRule` (depends: Category)
5. `CaseNumberCounter` (no dependencies)
6. `Customer` (no dependencies)
7. `Case` (depends: Category, Customer, User, Queue)
8. `CaseSlaTracker` (depends: Case, SlaRule)
9. `CaseHistory` (depends: Case, User)
10. `CaseAssignmentLog` (depends: Case, User, Queue)
11. `Conversation` (depends: Case, Customer)
12. `Message` (depends: Conversation, User)
13. `Attachment` (depends: Message, Case)
14. `KnowledgeArticle` (no dependencies)
15. `ArticleEmbedding` (depends: KnowledgeArticle)
16. `AuditLog` (depends: User)
17. `Notification` (depends: User, Case)
18. `SystemSetting` (no dependencies)
19. `RefreshToken` (depends: User)
20. `OtpRequest` (depends: Customer)
21. `CaseTag` (depends: Case)
22. `CannedResponse` (depends: User, Queue)

---

## Phase 2: Core Backend (Week 2-3)

### Module 3: Authentication
**Duration:** 3-4 days | **Dependencies:** Module 2

**Deliverables:**
- [ ] JWT RS256 setup (key generation, storage)
- [ ] Staff login/logout endpoints
- [ ] Access token + Refresh token flow
- [ ] Token refresh endpoint
- [ ] Password hashing (bcrypt)
- [ ] OTP service (customer auth)
- [ ] OTP request/verify endpoints
- [ ] Session token generation for customers
- [ ] Auth middleware (validateToken)
- [ ] Rate limiting for auth endpoints
- [ ] Unit + Integration tests

**Endpoints:**
```
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/refresh
POST /api/v1/auth/otp/request
POST /api/v1/auth/otp/verify
GET  /api/v1/auth/me
```

---

### Module 4: User & Role Management
**Duration:** 2-3 days | **Dependencies:** Module 3

**Deliverables:**
- [ ] User CRUD operations
- [ ] RBAC middleware implementation
- [ ] Permission checking utilities
- [ ] Password reset flow
- [ ] User status management (active/inactive)
- [ ] Queue assignment for agents
- [ ] Admin-only endpoints protection
- [ ] Unit + Integration tests

**Endpoints:**
```
GET    /api/v1/users
POST   /api/v1/users
GET    /api/v1/users/:id
PUT    /api/v1/users/:id
DELETE /api/v1/users/:id
POST   /api/v1/users/:id/reset-password
PUT    /api/v1/users/:id/status
GET    /api/v1/users/:id/queues
PUT    /api/v1/users/:id/queues
```

---

### Module 5: Queue & Category Management
**Duration:** 2 days | **Dependencies:** Module 4

**Deliverables:**
- [ ] Queue CRUD operations
- [ ] Category CRUD with hierarchy
- [ ] SLA rule configuration per category
- [ ] Category-Queue mapping
- [ ] Active/inactive status management
- [ ] Unit + Integration tests

**Endpoints:**
```
# Queues
GET    /api/v1/queues
POST   /api/v1/queues
GET    /api/v1/queues/:id
PUT    /api/v1/queues/:id
DELETE /api/v1/queues/:id
GET    /api/v1/queues/:id/agents

# Categories
GET    /api/v1/categories
POST   /api/v1/categories
GET    /api/v1/categories/:id
PUT    /api/v1/categories/:id
DELETE /api/v1/categories/:id
GET    /api/v1/categories/:id/sla-rules
PUT    /api/v1/categories/:id/sla-rules
```

---

### Module 6: Case Management
**Duration:** 4-5 days | **Dependencies:** Module 5

**Deliverables:**
- [ ] Case creation with auto case number
- [ ] Case CRUD operations
- [ ] Case status transitions (state machine)
- [ ] Case assignment (manual + auto-assign)
- [ ] Case history logging
- [ ] SLA tracker initialization
- [ ] Case search with filters
- [ ] Pagination implementation
- [ ] Case notes (internal)
- [ ] Supervisor actions (escalate, transfer)
- [ ] GRO actions (escalate to regulator)
- [ ] Event emission for case changes
- [ ] Unit + Integration tests

**Endpoints:**
```
GET    /api/v1/cases
POST   /api/v1/cases
GET    /api/v1/cases/:id
PUT    /api/v1/cases/:id
GET    /api/v1/cases/:id/history
POST   /api/v1/cases/:id/notes
POST   /api/v1/cases/:id/assign
POST   /api/v1/cases/:id/transfer
POST   /api/v1/cases/:id/escalate
POST   /api/v1/cases/:id/resolve
POST   /api/v1/cases/:id/reopen
GET    /api/v1/cases/:id/sla
```

---

## Phase 3: Advanced Features (Week 4-5)

### Module 7: AI Integration
**Duration:** 5-6 days | **Dependencies:** Module 6

**Detailed Roadmap:** `.claude/docs/implementation/07-ai-engine-roadmap.md`

**Sub-Modules:**
| # | Sub-Module | Duration | Description | Status |
|---|------------|----------|-------------|--------|
| 7.1 | Core Setup & LLM Client | 3-4 hrs | AWS Bedrock + LangChain integration | ✅ Done |
| 7.2 | Configuration & Prompts | 2-3 hrs | System prompts, feature flags | ✅ Done |
| 7.3 | RAG Pipeline | 4-5 hrs | pgvector, embeddings, knowledge search | |
| 7.4 | Tool Definitions | 3-4 hrs | 12 tool schemas for LLM | |
| 7.5 | Tool Executor | 3-4 hrs | Framework to execute tool calls | |
| 7.6 | Synoriq Client | 3-4 hrs | Customer/loan data fetching | |
| 7.7 | Backend Integration Tools | 3-4 hrs | Implement all 12 tool handlers | |
| 7.8 | Conversation Orchestrator | 4-5 hrs | Main AI conversation flow | |
| 7.9 | Logging & Audit | 3-4 hrs | AI decision logging | |
| 7.10 | Testing & Error Handling | 4-5 hrs | Tests + graceful degradation | |

**AI Engine Endpoints:**
```
POST /api/v1/chat              # Process message, get AI response
POST /api/v1/chat/classify     # Classify intent/category
POST /api/v1/knowledge/search  # Direct knowledge search
POST /api/v1/knowledge/embed   # Embed new article
GET  /api/v1/health            # Health check with LLM status
```

**Backend Integration:**
```
POST /api/v1/chat/messages     # Send message (routes to AI)
GET  /api/v1/chat/conversations/:id/messages
```

---

### Module 8: Real-time Communication (WebSocket)
**Duration:** 3-4 days | **Dependencies:** Module 7

**Deliverables:**
- [ ] Socket.io setup
- [ ] Authentication for WebSocket
- [ ] Room management (case rooms)
- [ ] Real-time message delivery
- [ ] Typing indicators
- [ ] Agent presence (online/offline)
- [ ] Case assignment notifications
- [ ] SLA breach alerts
- [ ] Redis adapter for scaling
- [ ] Unit + Integration tests

**WebSocket Events:**
```
# Client → Server
message:send
message:typing
presence:update

# Server → Client
message:new
message:delivered
case:assigned
case:updated
sla:warning
sla:breached
agent:status
```

---

### Module 9: Notifications (SMS/Email)
**Duration:** 2-3 days | **Dependencies:** Module 6

**Deliverables:**
- [ ] Notification service implementation
- [ ] SMS integration (MSG91/Twilio)
- [ ] Email integration (AWS SES)
- [ ] Template management
- [ ] BullMQ queue for async sending
- [ ] Notification preferences
- [ ] Delivery status tracking
- [ ] Event handlers for auto-notifications
- [ ] Unit + Integration tests

**Notification Triggers:**
- Case created → SMS/Email to customer
- Case assigned → In-app to agent
- Case updated → Email to customer
- SLA warning → In-app to agent + supervisor
- SLA breached → In-app + Email to supervisor

---

## Phase 4: Frontend (Week 6-8)

### Module 10: Admin Portal
**Duration:** 5-6 days | **Dependencies:** Module 5, 9

**Deliverables:**
- [ ] React project setup with routing
- [ ] Authentication pages (Login)
- [ ] Layout (Sidebar, Header, Breadcrumbs)
- [ ] Dashboard with metrics
- [ ] User management screens
- [ ] Queue management screens
- [ ] Category management screens
- [ ] SLA configuration screens
- [ ] System settings screens
- [ ] Audit log viewer
- [ ] API integration (Axios/React Query)
- [ ] Form validation
- [ ] Error handling
- [ ] Unit tests for components

**Pages:**
```
/login
/dashboard
/users
/users/new
/users/:id/edit
/queues
/queues/new
/queues/:id/edit
/categories
/categories/new
/categories/:id/edit
/settings
/audit-logs
```

---

### Module 11: Agent Dashboard
**Duration:** 6-7 days | **Dependencies:** Module 8, 10

**Deliverables:**
- [ ] Agent login flow
- [ ] Case inbox (assigned cases)
- [ ] Case detail view
- [ ] Real-time chat interface
- [ ] Case actions (resolve, escalate, transfer)
- [ ] Case history timeline
- [ ] SLA indicators
- [ ] Quick responses (canned)
- [ ] File attachment handling
- [ ] Customer info sidebar
- [ ] Agent availability toggle
- [ ] Supervisor view (team cases)
- [ ] GRO escalation view
- [ ] WebSocket integration
- [ ] Unit tests for components

**Pages:**
```
/agent/login
/agent/inbox
/agent/cases/:id
/agent/profile
/supervisor/dashboard
/supervisor/team
/gro/escalations
```

---

## Phase 5: Integration & Deployment (Week 9-10)

### Module 12: E2E Testing & Deployment
**Duration:** 5-6 days | **Dependencies:** All modules

**Deliverables:**
- [ ] E2E test setup (Playwright/Cypress)
- [ ] Critical user journey tests
- [ ] Load testing setup (k6)
- [ ] Performance benchmarks
- [ ] Dockerfile for each service
- [ ] Docker Compose for production
- [ ] AWS infrastructure (Terraform/CDK)
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Environment configuration (dev, staging, prod)
- [ ] Monitoring setup (CloudWatch)
- [ ] Logging aggregation
- [ ] Security audit
- [ ] Documentation (API docs, deployment guide)

**AWS Services:**
- ECS Fargate (containers)
- RDS PostgreSQL
- ElastiCache Redis
- S3 (file storage)
- CloudFront (CDN)
- ALB (load balancer)
- Secrets Manager
- CloudWatch

---

## Quick Reference: Module Prompts

When starting a new thread for any module, use these prompts:

### Module 1 Prompt:
```
We're building BNF Helpdesk. Please set up the project structure:
- Monorepo with backend (Express+TS), ai-engine (FastAPI), frontend (React+Vite)
- Docker Compose with PostgreSQL + Redis
- Clean Architecture folder structure
- ESLint, Prettier, TypeScript configs
- Health check endpoints
- Logger setup

Reference: .claude/docs/design/lld/
```

### Module 2 Prompt:
```
BNF Helpdesk - Implement Database Layer:
- Sequelize setup with PostgreSQL
- All 22 models from LLD
- Migrations for all tables
- Repository pattern with base repository
- All 15 repositories from service interfaces

Reference: .claude/docs/design/lld/01-database-schema.md
Reference: .claude/docs/design/lld/03-service-interfaces.md
```

*(Continue for other modules...)*

---

## Progress Tracker

| Module | Status | Started | Completed | Notes |
|--------|--------|---------|-----------|-------|
| 1. Project Setup | Complete | 2026-11-21 | 2026-11-21 | Monorepo, Docker, configs |
| 2. Database Layer | Not Started | - | - | |
| 3. Authentication | Not Started | - | - | |
| 4. User Management | Not Started | - | - | |
| 5. Queue & Category | Not Started | - | - | |
| 6. Case Management | Not Started | - | - | |
| 7. AI Integration | Not Started | - | - | |
| 8. WebSocket | Not Started | - | - | |
| 9. Notifications | Not Started | - | - | |
| 10. Admin Portal | Not Started | - | - | |
| 11. Agent Dashboard | Not Started | - | - | |
| 12. E2E & Deployment | Not Started | - | - | |

---

## Notes

1. **Each module = 1 conversation thread** - Keep context focused
2. **Test as you build** - Don't skip unit tests
3. **Commit frequently** - Small, focused commits
4. **Reference LLD** - All specs are in `.claude/docs/design/lld/`
5. **Update progress** - Mark modules complete in this doc
