# BNF Helpdesk - AI-First Customer Service & Complaint Management Platform

## Project Overview
Building an AI-first customer service and complaint management system for Business NextGen Finance (BNF), an NBFC focused on MSME lending in India.

## Business Requirements Document
- Location: `_local/reference/Business Requirement Document.pdf` (22 pages, not in git)
- Design Principle: AI-first, human-accountable, omnichannel, API-led, audit-ready

## Current Phase: MVP (Release 1)

### MVP Scope

**User Roles (5):**
1. Customer - BNF loan customers interacting via WhatsApp/Web
2. Agent - Customer service team handling cases
3. Supervisor - Team leads monitoring SLA and approving resolutions
4. GRO - Grievance Redressal Officer (RBI mandated) for escalations
5. Admin - System configuration and user management

**Channels (3):**
1. WhatsApp Business
2. Web Chat (BNF website)
3. Employee Portal (internal)

**Core Features:**
- FAQ/Knowledge base (RAG)
- Customer authentication (OTP)
- Loan/EMI status inquiry
- Complaint registration
- Case management
- SLA tracking
- Human handover from AI
- SMS/Email acknowledgements
- Basic dashboards

### Out of Scope for MVP
- Mobile App (Release 2)
- Email ingestion (Release 2)
- Voice AI/IVR (Release 3)
- Duplicate detection (Release 2)
- Proactive notifications (Release 3)

## Tech Stack (Planned)
- Frontend: React + Vite + TypeScript + styled-components
- Backend: Node.js + Express.js + Sequelize + PostgreSQL
- AI Engine: Python + FastAPI + LangChain + AWS Bedrock
- Real-time: Socket.io
- Cache/Queue: Redis + BullMQ
- Cloud: AWS (ECS, RDS, ElastiCache, S3, Bedrock, SES)

## Development Philosophy (IMPORTANT)

**Build systems properly, not just to finish.** Every implementation should be done such that when a senior developer reviews this codebase later, they should appreciate the architecture.

### Mandatory Principles:
- **SOLID Principles** - Every class, every service must follow
- **Clean Architecture** - Layers properly separated (Controller → Service → Repository)
- **Repository Pattern** - Abstract database layer, no direct ORM calls in services
- **Interface-based DI** - Depend on abstractions, not concrete classes
- **Event-Driven** - Use events for cross-cutting concerns (SLA, notifications)
- **Proper Error Handling** - Custom exceptions, error codes, structured responses
- **Comprehensive Testing** - Unit tests + Integration tests
- **API Documentation** - Swagger/OpenAPI for all endpoints

### Anti-Patterns to Avoid:
- Copy-pasting code just to make it work
- Skipping architecture for speed
- Direct database calls in controllers/services
- Hardcoding values that should be configurable
- Building without considering scalability

### The Test:
> "Can a new developer onboard in 1 week and contribute confidently?"

If yes → We built it right.

## Design Documents
All design docs stored in `.claude/docs/`:
- `/design/` - HLD, LLD, architecture
  - `/design/hld/` - High-Level Design (9 documents)
  - `/design/lld/` - Low-Level Design (database schema, API contracts, etc.)
- `/workflows/` - User journeys, system workflows
  - `/workflows/role-journeys/` - Customer, Support Staff, GRO, Admin journeys
  - `/workflows/system-workflows/` - Case Lifecycle, SLA Engine, AI Decision Flow, Assignment Rules, Notification Flow, Escalation Logic

## Status
- [x] BRD Review
- [x] Tech Stack Selection
- [x] User Journeys (Complete)
- [x] System Workflows (Complete)
- [x] High-Level Design (HLD)
- [x] Low-Level Design (LLD)
  - [x] Database Schema
  - [x] API Contracts
  - [x] Service Interfaces
  - [x] Event Definitions
  - [x] Error Codes
  - [x] Security Design
- [ ] Implementation (12 Modules)
  - [x] Module 1: Project Setup & Infrastructure
  - [x] Module 2: Database Layer
  - [x] Module 3: Authentication
  - [x] Module 4: User & Role Management
  - [x] Module 5: Queue & Category Management
  - [x] Module 6: Case Management
  - [x] Module 7: AI Integration
  - [x] Module 8: Real-time (WebSocket)
  - [x] Module 9: Notifications (SMS/Email)
  - [x] Module 10: Admin Portal (Frontend Setup)
  - [x] Module 11: Agent Dashboard
    - [x] Customer name display fix
    - [x] Response templates (backend + frontend)
    - [x] File attachments (upload/download/list)
    - [x] Supervisor Dashboard
    - [x] GRO Dashboard
  - [ ] Module 12: E2E Testing & Deployment

## Implementation Roadmap
Full roadmap with detailed deliverables: `.claude/docs/implementation/00-roadmap.md`
