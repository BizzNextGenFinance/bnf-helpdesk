# BNF Helpdesk - Infrastructure

This directory contains all infrastructure-as-code for deploying BNF Helpdesk to AWS.

## Directory Structure

```
infrastructure/
├── terraform/
│   ├── modules/           # Reusable Terraform modules
│   │   ├── vpc/           # VPC, subnets, security groups
│   │   ├── ecr/           # Container registries
│   │   ├── ecs/           # Fargate cluster & services
│   │   ├── rds/           # PostgreSQL database
│   │   ├── elasticache/   # Redis cache
│   │   ├── s3/            # S3 buckets (frontend, attachments)
│   │   ├── alb/           # Application Load Balancer
│   │   └── cloudfront/    # CDN for frontend
│   └── environments/
│       ├── dev/           # Development environment
│       └── prod/          # Production environment
└── scripts/
    ├── build-push.sh      # Build and push Docker images
    └── deploy-local.sh    # Local deployment testing
```

## Prerequisites

1. **AWS CLI** configured with credentials
2. **Terraform** >= 1.5.0
3. **Docker** (for building images)

## Quick Start

### 1. Initialize Terraform

```bash
cd infrastructure/terraform/environments/dev
terraform init
```

### 2. Configure Variables

```bash
cp terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars with your values
```

### 3. Plan & Apply

```bash
# See what will be created
terraform plan

# Apply changes
terraform apply
```

### 4. Build & Push Docker Images

```bash
# After ECR is created, get the registry URL
export ECR_REGISTRY=$(terraform output -raw ecr_registry_id).dkr.ecr.ap-south-1.amazonaws.com

# Build and push
cd ../../../
./infrastructure/scripts/build-push.sh dev all
```

### 5. Deploy Frontend

```bash
# Build frontend
cd frontend
npm run build

# Sync to S3
aws s3 sync dist/ s3://$(terraform output -raw frontend_bucket)/ --delete

# Invalidate CloudFront cache
aws cloudfront create-invalidation \
  --distribution-id $(terraform output -raw cloudfront_distribution_id) \
  --paths "/*"
```

## Module Documentation

### VPC Module
Creates network infrastructure:
- VPC with configurable CIDR
- 2 public subnets (for ALB)
- 2 private subnets (for ECS, RDS, Redis)
- Internet Gateway
- NAT Gateway (optional, ~$35/month)
- Security groups for each service

### ECR Module
Creates container registries:
- Backend repository
- AI Engine repository
- Lifecycle policies (keep last 10 images)

### RDS Module
Creates PostgreSQL database:
- Configurable instance class
- Encrypted at rest
- Automated backups
- Parameter group with logging enabled

### ElastiCache Module
Creates Redis cluster:
- Single node (dev) or multi-node (prod)
- Encrypted at rest
- Snapshot backups

### S3 Module
Creates S3 buckets:
- Frontend bucket (static website)
- Attachments bucket
- Versioning enabled
- Server-side encryption

### ALB Module
Creates Application Load Balancer:
- HTTP → HTTPS redirect
- Target groups for backend & AI engine
- Path-based routing
- Health checks

### CloudFront Module
Creates CDN distribution:
- Origin Access Control for S3
- SPA routing (404 → index.html)
- Security headers
- Long cache for assets

### ECS Module
Creates Fargate cluster & services:
- Task definitions for backend & AI engine
- IAM roles with least privilege
- CloudWatch log groups
- Auto-scaling (optional)

## Estimated Costs

| Service | Spec | Monthly Cost |
|---------|------|--------------|
| ECS Fargate | 2 tasks × 0.5 vCPU × 1GB | ~$30 |
| RDS | db.t3.small | ~$30 |
| ElastiCache | cache.t3.micro | ~$15 |
| ALB | 1 ALB | ~$20 |
| NAT Gateway | 1 NAT | ~$35 |
| S3 + CloudFront | 10GB | ~$2 |
| **Total** | | **~$130/month** |

## Destroying Infrastructure

```bash
# Destroy all resources (careful!)
terraform destroy
```

## Notes

- NAT Gateway is expensive (~$35/month). For dev, consider disabling it and assigning public IPs to ECS tasks instead.
- SSL certificates must be created manually in ACM before applying.
- For CloudFront certificates, they must be in us-east-1 region.
