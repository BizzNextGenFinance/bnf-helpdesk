# GitHub Secrets Configuration

This document lists all the secrets required for CI/CD pipelines.

## Required Secrets

Configure these in: **GitHub Repo → Settings → Secrets and variables → Actions**

### AWS Credentials

| Secret Name | Description | Example |
|-------------|-------------|---------|
| `AWS_ACCOUNT_ID` | Your AWS Account ID | `123456789012` |
| `AWS_ACCESS_KEY_ID` | IAM user access key | `AKIA...` |
| `AWS_SECRET_ACCESS_KEY` | IAM user secret key | `wJalr...` |

### Dev Environment

| Secret Name | Description | Example |
|-------------|-------------|---------|
| `DEV_API_URL` | Backend API URL | `https://api-dev.helpdesk.bnfl.in` |
| `DEV_WS_URL` | WebSocket URL | `wss://api-dev.helpdesk.bnfl.in` |
| `DEV_FRONTEND_BUCKET` | S3 bucket for frontend | `bnf-helpdesk-dev-frontend` |
| `DEV_CLOUDFRONT_ID` | CloudFront distribution ID | `E1234567890ABC` |

### Production Environment

| Secret Name | Description | Example |
|-------------|-------------|---------|
| `PROD_API_URL` | Backend API URL | `https://api.helpdesk.bnfl.in` |
| `PROD_WS_URL` | WebSocket URL | `wss://api.helpdesk.bnfl.in` |
| `PROD_FRONTEND_BUCKET` | S3 bucket for frontend | `bnf-helpdesk-prod-frontend` |
| `PROD_CLOUDFRONT_ID` | CloudFront distribution ID | `E0987654321XYZ` |

## IAM Policy for CI/CD User

Create an IAM user with the following policy for GitHub Actions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ECRAccess",
      "Effect": "Allow",
      "Action": [
        "ecr:GetAuthorizationToken",
        "ecr:BatchCheckLayerAvailability",
        "ecr:GetDownloadUrlForLayer",
        "ecr:BatchGetImage",
        "ecr:PutImage",
        "ecr:InitiateLayerUpload",
        "ecr:UploadLayerPart",
        "ecr:CompleteLayerUpload"
      ],
      "Resource": "*"
    },
    {
      "Sid": "ECSAccess",
      "Effect": "Allow",
      "Action": [
        "ecs:DescribeTaskDefinition",
        "ecs:RegisterTaskDefinition",
        "ecs:UpdateService",
        "ecs:DescribeServices",
        "ecs:ListTasks",
        "ecs:DescribeTasks"
      ],
      "Resource": "*"
    },
    {
      "Sid": "S3Access",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::bnf-helpdesk-*-frontend",
        "arn:aws:s3:::bnf-helpdesk-*-frontend/*"
      ]
    },
    {
      "Sid": "CloudFrontAccess",
      "Effect": "Allow",
      "Action": [
        "cloudfront:CreateInvalidation"
      ],
      "Resource": "*"
    },
    {
      "Sid": "IAMPassRole",
      "Effect": "Allow",
      "Action": [
        "iam:PassRole"
      ],
      "Resource": [
        "arn:aws:iam::*:role/bnf-helpdesk-*-ecs-*"
      ]
    }
  ]
}
```

## GitHub Environments (Optional)

For production deployments with approval:

1. Go to **Settings → Environments**
2. Create `production` environment
3. Add required reviewers
4. Add deployment branch rule: `main`

This ensures production deployments require manual approval.

## How to Get Values

After running `terraform apply`, get the values:

```bash
cd infrastructure/terraform/environments/dev

# Get CloudFront ID
terraform output cloudfront_distribution_id

# Get S3 bucket name
terraform output frontend_bucket

# Get API URL
terraform output api_url
```
