# ============================================
# Dev Environment - Variables
# ============================================

variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "ap-south-1"
}

variable "project_name" {
  description = "Name of the project"
  type        = string
  default     = "bnf-helpdesk"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "dev"
}

# VPC
variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "enable_nat_gateway" {
  description = "Enable NAT Gateway"
  type        = bool
  default     = true
}

# RDS
variable "rds_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.small"
}

variable "database_name" {
  description = "Database name"
  type        = string
  default     = "bnf_helpdesk"
}

variable "database_username" {
  description = "Database username"
  type        = string
  default     = "bnf_admin"
}

variable "database_password" {
  description = "Database password"
  type        = string
  sensitive   = true
}

# ElastiCache
variable "elasticache_node_type" {
  description = "ElastiCache node type"
  type        = string
  default     = "cache.t3.micro"
}

# Secrets
variable "jwt_secret" {
  description = "JWT secret"
  type        = string
  sensitive   = true
}

# Docker
variable "image_tag" {
  description = "Docker image tag"
  type        = string
  default     = "latest"
}

# AI
variable "bedrock_model_id" {
  description = "AWS Bedrock model ID"
  type        = string
  default     = "anthropic.claude-3-sonnet-20240229-v1:0"
}

# SSL/Domain
variable "certificate_arn" {
  description = "ACM certificate ARN for ALB"
  type        = string
  default     = null
}

variable "cloudfront_certificate_arn" {
  description = "ACM certificate ARN for CloudFront (must be us-east-1)"
  type        = string
  default     = null
}

variable "frontend_domain_names" {
  description = "Custom domain names for frontend"
  type        = list(string)
  default     = []
}

variable "allowed_origins" {
  description = "Allowed origins for CORS"
  type        = string
  default     = "*"
}
