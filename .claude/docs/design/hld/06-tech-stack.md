# Tech Stack

## Application Layer

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Frontend** | React + Vite + TypeScript | Staff Portal, Admin Panel |
| **Styling** | Tailwind CSS | UI Components |
| **Chat API** | Node.js + Express.js | Customer-facing service |
| **Backend API** | Node.js + Express.js | Staff-facing service |
| **AI Service** | Python + FastAPI | LLM, RAG, Tools |
| **Real-time** | Socket.io | WebSocket for chat |
| **ORM** | Sequelize | Database access |

---

## AWS Services

| AWS Service | Purpose | Why |
|-------------|---------|-----|
| **AWS ECS (Fargate)** | Container orchestration | Serverless, auto-scaling |
| **AWS RDS (PostgreSQL)** | Primary database | Managed, auto backups |
| **AWS ElastiCache (Redis)** | Cache & Sessions | Managed Redis |
| **AWS S3** | File storage | Durable, scalable |
| **AWS Bedrock** | LLM (Claude) | Managed AI |
| **AWS SES** | Email sending | High deliverability |
| **AWS CloudWatch** | Logging & Monitoring | Centralized logs |
| **AWS ECR** | Container registry | Store Docker images |
| **AWS Secrets Manager** | Secrets storage | API keys, credentials |

---

## Infrastructure (MVP)

| Component | Choice | Notes |
|-----------|--------|-------|
| **API Gateway** | Nginx (on ECS) | MVP, upgrade to AWS API Gateway later |
| **DNS** | AWS Route 53 | Domain management |
| **CDN** | AWS CloudFront | Static assets |
| **VPC** | AWS VPC | Network isolation |

---

## Development Tools

| Tool | Purpose |
|------|---------|
| Git | Version control |
| Docker | Containerization |
| GitHub Actions | CI/CD |
| Postman | API testing |
| pgAdmin | Database management |

---

## External Integrations

| System | Purpose | Integration |
|--------|---------|-------------|
| **Synoriq** | Core banking data | REST API |
| **WhatsApp Business** | Customer chat | Webhook + API |
| **SMS Gateway** | SMS notifications | REST API |
| **Sentry** | Error tracking | SDK |
