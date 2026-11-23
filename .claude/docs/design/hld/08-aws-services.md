# AWS Services - MVP vs Later

## MVP (Day 1) - Required

These services are essential - application won't work without them.

| Service | Purpose | Why Required |
|---------|---------|--------------|
| **AWS ECS Fargate** | Run containers | Deploy all services |
| **AWS ECR** | Docker registry | Store images |
| **AWS RDS PostgreSQL** | Primary database | Cases, users, conversations |
| **AWS ElastiCache Redis** | Cache | Sessions, OTP, rate limiting |
| **AWS S3** | File storage | Attachments, documents |
| **AWS Bedrock** | LLM (Claude) | AI responses - core feature |
| **AWS SES** | Email | Notifications |

---

## Post-MVP (Later) - Optional

These enhance the system but aren't blocking for launch.

| Service | Purpose | When to Add |
|---------|---------|-------------|
| **CloudWatch Logs** | Centralized logging | When console logs hard to manage |
| **CloudWatch Alarms** | Alerts & metrics | When need proactive monitoring |
| **Secrets Manager** | Secure credentials | When security audit requires |
| **Route 53** | DNS management | When want AWS-managed DNS |
| **CloudFront** | CDN | When frontend performance needs boost |
| **AWS WAF** | Web firewall | When security requirements increase |

---

## Timeline Visual

```
    MVP (Day 1)                              Post-MVP (Later)
    ═══════════                              ════════════════

    ┌─────────────────┐                      ┌─────────────────┐
    │  ECS Fargate    │                      │  CloudWatch     │
    │  ECR            │ ───── Required ────► │  Logs & Alarms  │ ── Nice to have
    │  RDS PostgreSQL │                      └─────────────────┘
    │  ElastiCache    │                      
    │  S3             │                      ┌─────────────────┐
    │  Bedrock        │                      │  Secrets Manager│ ── Security audit
    │  SES            │                      └─────────────────┘
    └─────────────────┘                      
                                             ┌─────────────────┐
                                             │  Route 53       │ ── DNS management
                                             │  CloudFront     │ ── Performance
                                             │  WAF            │ ── Security
                                             └─────────────────┘
```

---

## Cost Considerations

### MVP Monthly Estimate (Low Traffic)

| Service | Estimate |
|---------|----------|
| ECS Fargate (3 services) | ~$50-100 |
| RDS (db.t3.small) | ~$30 |
| ElastiCache (cache.t3.micro) | ~$15 |
| S3 (10GB) | ~$1 |
| Bedrock (per token) | Variable |
| SES (1000 emails) | ~$0.10 |
| **Total** | **~$100-150/month** |

*Note: Bedrock costs depend on usage. Estimate separately.*
