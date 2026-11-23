# High-Level Design (HLD) - BNF Helpdesk

## Overview

This folder contains the high-level architecture for BNF Helpdesk - an AI-first customer service and complaint management platform.

**BRD Reference:** Full document  
**Phase:** MVP (Release 1)

---

## Document Structure

| # | File | Description |
|---|------|-------------|
| 01 | [Architecture Decisions](01-architecture-decisions.md) | Key technology and design choices |
| 02 | [System Architecture](02-system-architecture.md) | High-level and detailed architecture diagrams |
| 03 | [Component Overview](03-component-overview.md) | Services and modules breakdown |
| 04 | [Flows](04-flows.md) | Customer message, complaint, staff handling flows |
| 05 | [Data Flow](05-data-flow.md) | How data moves between systems |
| 06 | [Tech Stack](06-tech-stack.md) | Technologies and AWS services |
| 07 | [API Design](07-api-design.md) | REST endpoints and WebSocket events |
| 08 | [AWS Services](08-aws-services.md) | MVP vs Post-MVP services |
| 09 | [Monitoring](09-monitoring.md) | Error tracking and logging |

---

## Quick Summary

| Aspect | Details |
|--------|---------|
| **Services** | Chat API (Express), Backend API (Express), AI Service (FastAPI) |
| **Database** | AWS RDS PostgreSQL |
| **Cache** | AWS ElastiCache Redis |
| **AI/LLM** | AWS Bedrock (Claude) |
| **Frontend** | React + TypeScript + Tailwind |
| **Real-time** | Socket.io (WebSocket) |

---

*Document Version: 1.0*  
*Last Updated: 2026-11-20*  
*Status: Complete*
