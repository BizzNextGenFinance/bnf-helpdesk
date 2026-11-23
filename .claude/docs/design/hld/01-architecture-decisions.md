# Architecture Decisions

## Overview

This document captures key architectural decisions for BNF Helpdesk.

---

## Decision Summary

| Decision | Choice | Reason |
|----------|--------|--------|
| **Cloud Provider** | AWS | Company standard, all services on AWS |
| API Gateway | Nginx (MVP) | Free, simple, can upgrade to AWS API Gateway later |
| AI Service | Separate Python/FastAPI | Better AI/ML libraries, independent scaling |
| Backend Split | Chat API + Backend API | Different traffic patterns, independent scaling |
| Core Data | Synoriq APIs | Single source of truth, no data duplication |
| Channel Design | Adapter Pattern | Easy to add new channels without code changes |
| **Database** | AWS RDS (PostgreSQL) | Managed, auto backups, scalable |
| **Cache** | AWS ElastiCache (Redis) | Managed Redis, high availability |
| **File Storage** | AWS S3 | Scalable, durable, cost-effective |
| **LLM** | AWS Bedrock (Claude) | Managed LLM service, no GPU management |
| **Compute** | AWS ECS (Fargate) | Serverless containers, easy scaling |
| **Email** | AWS SES | Cost-effective, high deliverability |
| **Backend Framework** | Express.js | Team familiarity, flexibility |
| **ORM** | Sequelize | Mature, team knows it |
| **Monitoring** | Sentry | Error tracking, stack traces |

---

## Key Decisions Explained

### 1. Separate Chat API and Backend API

| Service | Purpose | Traffic |
|---------|---------|---------|
| Chat API | Customer conversations | High (1000s customers) |
| Backend API | Staff operations | Low (10-50 staff) |

**Why separate:**
- Independent scaling
- Different security models
- Chat failure doesn't affect staff portal
- Different rate limiting needs

### 2. Synoriq Integration

BNF uses Synoriq for core business data.

**Decision:** Fetch via API, never duplicate data.

**What Synoriq owns:**
- Customer data
- Loan details
- EMI schedule
- Payment history

**What we own:**
- Cases
- Conversations
- SLA records
- Audit logs

### 3. Channel Adapter Pattern

```
WhatsApp  ──► WhatsApp Adapter  ──┐
                                  ├──► Common Format ──► Chat Engine
Web Chat  ──► WebSocket Adapter ──┘
```

**Why:** Add new channels without changing core code.

### 4. PostgreSQL over DynamoDB

**Why PostgreSQL:**
- Data is relational (cases → conversations → messages)
- Complex queries for dashboards
- Reporting needs joins and aggregations
- ACID compliance for financial data

---

*See other HLD documents for detailed architecture.*
