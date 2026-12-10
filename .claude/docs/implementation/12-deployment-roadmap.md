# Module 12: Production Deployment Roadmap

## Overview

This roadmap covers deploying BNF Helpdesk to AWS with production-grade infrastructure.

**Target Architecture:**
- Containerized services on ECS Fargate
- PostgreSQL on RDS
- Redis on ElastiCache
- Static frontend on S3 + CloudFront
- CI/CD via GitHub Actions

**Estimated Timeline:** 5-7 days
**Estimated Monthly Cost:** ~$100-150 (low traffic)

---

## Phase 1: Dockerization (Day 1)

### 1.1 Backend Dockerfile

```
backend/
├── Dockerfile
├── .dockerignore
└── docker-entrypoint.sh
```

**Deliverables:**
- [ ] Multi-stage Dockerfile (build + production)
- [ ] .dockerignore file
- [ ] Health check endpoint verification
- [ ] Environment variable handling
- [ ] Database migration on startup

### 1.2 AI Engine Dockerfile

```
ai-engine/
├── Dockerfile
├── .dockerignore
└── requirements.txt (already exists)
```

**Deliverables:**
- [ ] Python 3.11+ base image
- [ ] pip dependencies installation
- [ ] Health check endpoint
- [ ] AWS Bedrock credentials handling

### 1.3 Frontend Build

```
frontend/
├── Dockerfile (optional, for preview)
├── .dockerignore
└── nginx.conf (if containerized)
```

**Deliverables:**
- [ ] Vite production build script
- [ ] Environment variable injection at build time
- [ ] Output to `dist/` folder for S3 upload

### 1.4 Docker Compose (Production)

```
docker-compose.prod.yml
```

**Deliverables:**
- [ ] Production-ready compose file
- [ ] Service dependencies
- [ ] Network configuration
- [ ] Volume mounts for logs

---

## Phase 2: AWS Infrastructure - Terraform (Day 2-3)

### 2.1 Project Structure

```
infrastructure/
├── terraform/
│   ├── environments/
│   │   ├── dev/
│   │   │   ├── main.tf
│   │   │   ├── variables.tf
│   │   │   └── terraform.tfvars
│   │   └── prod/
│   │       ├── main.tf
│   │       ├── variables.tf
│   │       └── terraform.tfvars
│   ├── modules/
│   │   ├── vpc/
│   │   ├── ecs/
│   │   ├── rds/
│   │   ├── elasticache/
│   │   ├── s3/
│   │   ├── cloudfront/
│   │   ├── alb/
│   │   └── ecr/
│   └── shared/
│       └── backend.tf (S3 state)
└── scripts/
    ├── init.sh
    └── deploy.sh
```

### 2.2 VPC Module

**Resources:**
- [ ] VPC with CIDR 10.0.0.0/16
- [ ] 2 Public subnets (for ALB)
- [ ] 2 Private subnets (for ECS, RDS, Redis)
- [ ] Internet Gateway
- [ ] NAT Gateway (for private subnet outbound)
- [ ] Route tables
- [ ] Security groups

### 2.3 ECR Module

**Resources:**
- [ ] ECR repository for backend
- [ ] ECR repository for ai-engine
- [ ] Lifecycle policy (keep last 10 images)

### 2.4 ECS Module

**Resources:**
- [ ] ECS Cluster (Fargate)
- [ ] Task Definitions (backend, ai-engine)
- [ ] ECS Services
- [ ] Auto-scaling policies
- [ ] CloudWatch log groups
- [ ] IAM roles (task execution, task role)

**Task Definitions:**
| Service | CPU | Memory | Port |
|---------|-----|--------|------|
| backend | 512 | 1024 | 3000 |
| ai-engine | 512 | 1024 | 8000 |

### 2.5 RDS Module

**Resources:**
- [ ] RDS PostgreSQL instance (db.t3.small)
- [ ] Subnet group
- [ ] Security group
- [ ] Parameter group
- [ ] Automated backups (7 days)

**Configuration:**
- Engine: PostgreSQL 15
- Instance: db.t3.small
- Storage: 20GB gp3
- Multi-AZ: No (for cost, enable in prod)

### 2.6 ElastiCache Module

**Resources:**
- [ ] Redis cluster (cache.t3.micro)
- [ ] Subnet group
- [ ] Security group

**Configuration:**
- Engine: Redis 7.x
- Node type: cache.t3.micro
- Nodes: 1 (single node for MVP)

### 2.7 S3 Module

**Resources:**
- [ ] S3 bucket for frontend (static website)
- [ ] S3 bucket for attachments
- [ ] Bucket policies
- [ ] CORS configuration

### 2.8 CloudFront Module

**Resources:**
- [ ] CloudFront distribution for frontend
- [ ] Origin Access Control (OAC)
- [ ] Cache behaviors
- [ ] SSL certificate (ACM)

### 2.9 ALB Module

**Resources:**
- [ ] Application Load Balancer
- [ ] Target groups (backend, ai-engine)
- [ ] Listeners (HTTP → HTTPS redirect, HTTPS)
- [ ] Health checks
- [ ] SSL certificate (ACM)

**Routing:**
| Path | Target |
|------|--------|
| /api/* | backend |
| /ai/* | ai-engine |
| /health | backend |

---

## Phase 3: CI/CD Pipeline (Day 4)

### 3.1 GitHub Actions Workflows

```
.github/
└── workflows/
    ├── ci.yml              # Lint, test on PR
    ├── deploy-dev.yml      # Deploy to dev on merge to develop
    ├── deploy-prod.yml     # Deploy to prod on merge to main
    └── infrastructure.yml  # Terraform plan/apply
```

### 3.2 CI Workflow (ci.yml)

**Triggers:** Pull requests to main/develop

**Jobs:**
1. **Backend Tests**
   - Install dependencies
   - Run linter
   - Run unit tests
   - Build Docker image (verify)

2. **AI Engine Tests**
   - Install dependencies
   - Run linter
   - Run tests
   - Build Docker image (verify)

3. **Frontend Tests**
   - Install dependencies
   - Run linter
   - Build production bundle

### 3.3 Deploy Workflow (deploy-dev.yml)

**Triggers:** Push to develop branch

**Jobs:**
1. **Build & Push Images**
   - Login to ECR
   - Build backend image
   - Build ai-engine image
   - Push to ECR with commit SHA tag

2. **Deploy to ECS**
   - Update task definitions
   - Update ECS services
   - Wait for deployment stability

3. **Deploy Frontend**
   - Build frontend with dev env vars
   - Sync to S3
   - Invalidate CloudFront cache

### 3.4 Secrets Required

**GitHub Secrets:**
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_REGION`
- `ECR_REGISTRY`
- `DB_PASSWORD`
- `JWT_SECRET`
- `REDIS_PASSWORD` (if applicable)

---

## Phase 4: Environment Configuration (Day 5)

### 4.1 Environment Variables

**Backend (.env.production):**
```env
NODE_ENV=production
PORT=3000

# Database
DB_HOST=${RDS_ENDPOINT}
DB_PORT=5432
DB_NAME=bnf_helpdesk
DB_USER=bnf_admin
DB_PASSWORD=${DB_PASSWORD}

# Redis
REDIS_HOST=${ELASTICACHE_ENDPOINT}
REDIS_PORT=6379

# JWT
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# AWS
AWS_REGION=ap-south-1
S3_BUCKET=${S3_ATTACHMENTS_BUCKET}

# AI Engine
AI_ENGINE_URL=http://ai-engine.local:8000

# Email
SES_FROM_EMAIL=support@bnfl.in
```

**AI Engine (.env.production):**
```env
ENV=production
PORT=8000

# AWS Bedrock
AWS_REGION=ap-south-1
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0

# Backend API
BACKEND_API_URL=http://backend.local:3000

# Database (for direct access if needed)
DB_HOST=${RDS_ENDPOINT}
DB_PORT=5432
DB_NAME=bnf_helpdesk
DB_USER=bnf_admin
DB_PASSWORD=${DB_PASSWORD}
```

**Frontend (.env.production):**
```env
VITE_API_BASE_URL=https://api.helpdesk.bnfl.in
VITE_WS_URL=wss://api.helpdesk.bnfl.in
```

### 4.2 AWS Secrets Manager

Store sensitive values in Secrets Manager:
- Database credentials
- JWT secrets
- API keys

ECS tasks retrieve secrets at runtime via IAM roles.

---

## Phase 5: Monitoring & Logging (Day 5-6)

### 5.1 CloudWatch Logs

**Log Groups:**
- `/ecs/bnf-helpdesk/backend`
- `/ecs/bnf-helpdesk/ai-engine`

**Log Retention:** 30 days

### 5.2 CloudWatch Alarms

**Critical Alarms:**
- [ ] ECS service CPU > 80%
- [ ] ECS service memory > 80%
- [ ] RDS CPU > 80%
- [ ] RDS storage < 20%
- [ ] ALB 5xx errors > 10/min
- [ ] ALB response time > 2s

### 5.3 CloudWatch Dashboard

**Widgets:**
- ECS service metrics (CPU, memory, task count)
- RDS metrics (connections, CPU, storage)
- ALB metrics (requests, latency, errors)
- ElastiCache metrics (hits, misses, memory)

---

## Phase 6: Security Hardening (Day 6)

### 6.1 Network Security

- [ ] All services in private subnets
- [ ] Security groups with least privilege
- [ ] VPC endpoints for AWS services (S3, ECR, Secrets Manager)
- [ ] No public IPs on ECS tasks

### 6.2 IAM Security

- [ ] Separate IAM roles per service
- [ ] Least privilege policies
- [ ] No hardcoded credentials
- [ ] IAM roles for GitHub Actions (OIDC)

### 6.3 Data Security

- [ ] RDS encryption at rest
- [ ] S3 bucket encryption
- [ ] HTTPS only (redirect HTTP)
- [ ] Secure headers via CloudFront

### 6.4 Application Security

- [ ] Rate limiting on API
- [ ] Input validation
- [ ] SQL injection prevention (Sequelize parameterized queries)
- [ ] XSS prevention (React escapes by default)

---

## Phase 7: DNS & SSL (Day 6-7)

### 7.1 Domain Setup

**Domains:**
- `helpdesk.bnfl.in` → CloudFront (frontend)
- `api.helpdesk.bnfl.in` → ALB (backend + ai-engine)

### 7.2 SSL Certificates

**ACM Certificates:**
- [ ] Certificate for `helpdesk.bnfl.in`
- [ ] Certificate for `api.helpdesk.bnfl.in`
- [ ] DNS validation via Route 53

---

## Phase 8: Final Testing & Go-Live (Day 7)

### 8.1 Pre-Launch Checklist

**Infrastructure:**
- [ ] All Terraform resources created
- [ ] Security groups properly configured
- [ ] SSL certificates validated
- [ ] DNS records propagated

**Application:**
- [ ] Backend health check passing
- [ ] AI Engine health check passing
- [ ] Frontend loading correctly
- [ ] WebSocket connections working
- [ ] Database migrations applied
- [ ] Seed data loaded

**Monitoring:**
- [ ] CloudWatch alarms configured
- [ ] Dashboard visible
- [ ] Logs flowing

### 8.2 Smoke Tests

- [ ] User login flow
- [ ] Case creation
- [ ] AI chat response
- [ ] File upload/download
- [ ] Email notifications

### 8.3 Documentation

- [ ] Deployment runbook
- [ ] Environment variable reference
- [ ] Troubleshooting guide

---

## Architecture Diagram

```
                                    ┌─────────────────────────────────────────────────────────┐
                                    │                      AWS Cloud                           │
                                    │                                                          │
     Users                          │   ┌─────────────┐         ┌─────────────┐              │
       │                            │   │ CloudFront  │         │    Route    │              │
       │                            │   │   (CDN)     │◄────────│     53      │              │
       │                            │   └──────┬──────┘         └─────────────┘              │
       │                            │          │                                              │
       │                            │          ▼                                              │
       │   ┌────────────────────────│──────────────────────────────────────────────────┐    │
       │   │                        │      S3 (Frontend)                                │    │
       │   │                        │      helpdesk.bnfl.in                             │    │
       │   └────────────────────────│──────────────────────────────────────────────────┘    │
       │                            │                                                          │
       │                            │   ┌─────────────────────────────────────────────────┐  │
       │                            │   │                    VPC                           │  │
       │                            │   │                                                  │  │
       └────────────────────────────┼───┼───────────┐                                     │  │
                                    │   │           ▼                                      │  │
                                    │   │   ┌──────────────┐    Public Subnets            │  │
                                    │   │   │     ALB      │    ─────────────             │  │
                                    │   │   │  (api.*)     │                              │  │
                                    │   │   └───────┬──────┘                              │  │
                                    │   │           │                                      │  │
                                    │   │   ┌───────┴───────┐   Private Subnets           │  │
                                    │   │   │               │   ───────────────           │  │
                                    │   │   ▼               ▼                             │  │
                                    │   │ ┌─────────┐  ┌─────────┐                        │  │
                                    │   │ │ Backend │  │   AI    │   ECS Fargate          │  │
                                    │   │ │  :3000  │  │ Engine  │                        │  │
                                    │   │ └────┬────┘  └────┬────┘                        │  │
                                    │   │      │            │                             │  │
                                    │   │      └─────┬──────┘                             │  │
                                    │   │            │                                     │  │
                                    │   │   ┌────────┴────────┐                           │  │
                                    │   │   │                 │                           │  │
                                    │   │   ▼                 ▼                           │  │
                                    │   │ ┌─────────┐    ┌─────────┐                      │  │
                                    │   │ │   RDS   │    │ Redis   │                      │  │
                                    │   │ │ Postgres│    │ Cache   │                      │  │
                                    │   │ └─────────┘    └─────────┘                      │  │
                                    │   │                                                  │  │
                                    │   └──────────────────────────────────────────────────┘  │
                                    │                                                          │
                                    │   ┌────────────┐  ┌────────────┐  ┌────────────┐       │
                                    │   │  S3        │  │   SES      │  │  Bedrock   │       │
                                    │   │ (Attach.)  │  │  (Email)   │  │  (Claude)  │       │
                                    │   └────────────┘  └────────────┘  └────────────┘       │
                                    │                                                          │
                                    └──────────────────────────────────────────────────────────┘
```

---

## Cost Breakdown (Monthly Estimate)

| Service | Spec | Est. Cost |
|---------|------|-----------|
| ECS Fargate | 2 tasks × 0.5 vCPU × 1GB | ~$30 |
| RDS PostgreSQL | db.t3.small | ~$30 |
| ElastiCache Redis | cache.t3.micro | ~$15 |
| ALB | 1 ALB + data transfer | ~$20 |
| S3 | 10GB storage | ~$1 |
| CloudFront | 10GB transfer | ~$1 |
| NAT Gateway | 1 NAT | ~$35 |
| Bedrock (Claude) | Per token | Variable |
| **Total** | | **~$130-150** |

*Note: NAT Gateway is expensive. For cost savings, consider NAT instance or VPC endpoints.*

---

## Quick Start Commands

```bash
# 1. Initialize Terraform
cd infrastructure/terraform/environments/dev
terraform init

# 2. Plan infrastructure
terraform plan -out=tfplan

# 3. Apply infrastructure
terraform apply tfplan

# 4. Build and push Docker images
./scripts/build-push.sh dev

# 5. Deploy to ECS
./scripts/deploy-ecs.sh dev

# 6. Deploy frontend
./scripts/deploy-frontend.sh dev
```

---

## Next Steps

1. **Start with Phase 1** - Create Dockerfiles
2. **Then Phase 2** - Set up Terraform modules
3. **Then Phase 3** - GitHub Actions CI/CD
4. Continue sequentially...

Ready to begin with Phase 1 (Dockerization)?
