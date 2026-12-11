# ============================================
# BNF Helpdesk - Dev Environment
# ============================================

terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Uncomment for remote state (recommended)
  # backend "s3" {
  #   bucket         = "bnf-helpdesk-terraform-state"
  #   key            = "dev/terraform.tfstate"
  #   region         = "ap-south-1"
  #   encrypt        = true
  #   dynamodb_table = "bnf-helpdesk-terraform-locks"
  # }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = var.project_name
      Environment = var.environment
      ManagedBy   = "Terraform"
    }
  }
}

# Provider for CloudFront certificate (must be us-east-1)
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"
}

locals {
  tags = {
    Project     = var.project_name
    Environment = var.environment
  }
}

# ============================================
# VPC
# ============================================
module "vpc" {
  source = "../../modules/vpc"

  project_name       = var.project_name
  environment        = var.environment
  vpc_cidr           = var.vpc_cidr
  enable_nat_gateway = var.enable_nat_gateway

  tags = local.tags
}

# ============================================
# ECR
# ============================================
module "ecr" {
  source = "../../modules/ecr"

  project_name          = var.project_name
  environment           = var.environment
  image_retention_count = 10
  create_frontend_repo  = false

  tags = local.tags
}

# ============================================
# RDS
# ============================================
module "rds" {
  source = "../../modules/rds"

  project_name      = var.project_name
  environment       = var.environment
  subnet_ids        = module.vpc.private_subnet_ids
  security_group_id = module.vpc.rds_security_group_id

  engine_version    = "16"
  instance_class    = var.rds_instance_class
  allocated_storage = 20
  database_name     = var.database_name
  database_username = var.database_username
  database_password = var.database_password

  multi_az                    = false
  backup_retention_days       = 7
  enable_performance_insights = false
  deletion_protection         = false

  tags = local.tags
}

# ============================================
# ElastiCache
# ============================================
module "elasticache" {
  source = "../../modules/elasticache"

  project_name      = var.project_name
  environment       = var.environment
  subnet_ids        = module.vpc.private_subnet_ids
  security_group_id = module.vpc.elasticache_security_group_id

  engine_version     = "7.1"
  node_type          = var.elasticache_node_type
  num_cache_clusters = 1

  tags = local.tags
}

# ============================================
# S3
# ============================================
module "s3" {
  source = "../../modules/s3"

  project_name    = var.project_name
  environment     = var.environment
  allowed_origins = ["*"]

  # CloudFront policy handled separately below to avoid cycle
  enable_cloudfront_policy = false

  tags = local.tags
}

# S3 bucket policy for CloudFront (created separately to avoid cycle)
resource "aws_s3_bucket_policy" "frontend_cloudfront" {
  bucket = module.s3.frontend_bucket_id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "AllowCloudFrontServicePrincipal"
        Effect = "Allow"
        Principal = {
          Service = "cloudfront.amazonaws.com"
        }
        Action   = "s3:GetObject"
        Resource = "${module.s3.frontend_bucket_arn}/*"
        Condition = {
          StringEquals = {
            "AWS:SourceArn" = module.cloudfront.distribution_arn
          }
        }
      }
    ]
  })

  depends_on = [module.cloudfront, module.s3]
}

# ============================================
# ALB
# ============================================
module "alb" {
  source = "../../modules/alb"

  project_name      = var.project_name
  environment       = var.environment
  vpc_id            = module.vpc.vpc_id
  subnet_ids        = module.vpc.public_subnet_ids
  security_group_id = module.vpc.alb_security_group_id

  certificate_arn     = var.certificate_arn
  deletion_protection = false

  tags = local.tags
}

# ============================================
# CloudFront
# ============================================
module "cloudfront" {
  source = "../../modules/cloudfront"

  project_name          = var.project_name
  environment           = var.environment
  s3_bucket_domain_name = module.s3.frontend_bucket_domain_name
  s3_bucket_arn         = module.s3.frontend_bucket_arn

  certificate_arn = var.cloudfront_certificate_arn
  domain_names    = var.frontend_domain_names
  price_class     = "PriceClass_200"

  tags = local.tags
}

# ============================================
# Secrets Manager
# ============================================
resource "aws_secretsmanager_secret" "db_password" {
  name        = "${var.project_name}-${var.environment}-db-password"
  description = "Database password for ${var.project_name}"

  tags = local.tags
}

resource "aws_secretsmanager_secret_version" "db_password" {
  secret_id     = aws_secretsmanager_secret.db_password.id
  secret_string = var.database_password
}

resource "aws_secretsmanager_secret" "jwt_secret" {
  name        = "${var.project_name}-${var.environment}-jwt-secret"
  description = "JWT secret for ${var.project_name}"

  tags = local.tags
}

resource "aws_secretsmanager_secret_version" "jwt_secret" {
  secret_id     = aws_secretsmanager_secret.jwt_secret.id
  secret_string = var.jwt_secret
}

# ============================================
# ECS
# ============================================
module "ecs" {
  source = "../../modules/ecs"

  project_name = var.project_name
  environment  = var.environment
  aws_region   = var.aws_region

  # Network - use public subnets if no NAT Gateway
  subnet_ids            = var.enable_nat_gateway ? module.vpc.private_subnet_ids : module.vpc.public_subnet_ids
  ecs_security_group_id = module.vpc.ecs_security_group_id
  assign_public_ip      = !var.enable_nat_gateway

  # Target Groups
  backend_target_group_arn   = module.alb.backend_target_group_arn
  ai_engine_target_group_arn = module.alb.ai_engine_target_group_arn

  # Images
  backend_image   = module.ecr.backend_repository_url
  ai_engine_image = module.ecr.ai_engine_repository_url
  image_tag       = var.image_tag

  # Resources
  backend_cpu           = 512
  backend_memory        = 1024
  backend_desired_count = 1
  backend_max_count     = 2

  ai_engine_cpu           = 512
  ai_engine_memory        = 1024
  ai_engine_desired_count = 1

  # Database
  db_host                = module.rds.address
  db_name                = var.database_name
  db_username            = var.database_username
  db_password_secret_arn = aws_secretsmanager_secret.db_password.arn

  # Redis
  redis_host = module.elasticache.primary_endpoint

  # Secrets
  jwt_secret_arn = aws_secretsmanager_secret.jwt_secret.arn

  # S3
  attachments_bucket_id  = module.s3.attachments_bucket_id
  attachments_bucket_arn = module.s3.attachments_bucket_arn

  # AI
  bedrock_model_id = var.bedrock_model_id

  # CORS
  allowed_origins = var.allowed_origins

  # Scaling
  enable_autoscaling        = false
  enable_container_insights = true
  log_retention_days        = 30

  tags = local.tags
}
