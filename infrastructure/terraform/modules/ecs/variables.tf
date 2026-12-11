# ============================================
# ECS Module - Variables
# ============================================

variable "project_name" {
  description = "Name of the project"
  type        = string
}

variable "environment" {
  description = "Environment (dev, staging, prod)"
  type        = string
}

variable "aws_region" {
  description = "AWS region"
  type        = string
}

# Network
variable "subnet_ids" {
  description = "List of subnet IDs for ECS tasks"
  type        = list(string)
}

variable "ecs_security_group_id" {
  description = "Security group ID for ECS tasks"
  type        = string
}

variable "assign_public_ip" {
  description = "Assign public IP to ECS tasks (required if no NAT Gateway)"
  type        = bool
  default     = false
}

# Target Groups
variable "backend_target_group_arn" {
  description = "ARN of backend ALB target group"
  type        = string
}

variable "ai_engine_target_group_arn" {
  description = "ARN of AI engine ALB target group"
  type        = string
}

# Images
variable "backend_image" {
  description = "Backend Docker image URL"
  type        = string
}

variable "ai_engine_image" {
  description = "AI engine Docker image URL"
  type        = string
}

variable "image_tag" {
  description = "Docker image tag"
  type        = string
  default     = "latest"
}

# Backend Resources
variable "backend_cpu" {
  description = "Backend task CPU units"
  type        = number
  default     = 512
}

variable "backend_memory" {
  description = "Backend task memory (MB)"
  type        = number
  default     = 1024
}

variable "backend_desired_count" {
  description = "Backend desired task count"
  type        = number
  default     = 1
}

variable "backend_max_count" {
  description = "Backend max task count for autoscaling"
  type        = number
  default     = 4
}

# AI Engine Resources
variable "ai_engine_cpu" {
  description = "AI engine task CPU units"
  type        = number
  default     = 512
}

variable "ai_engine_memory" {
  description = "AI engine task memory (MB)"
  type        = number
  default     = 1024
}

variable "ai_engine_desired_count" {
  description = "AI engine desired task count"
  type        = number
  default     = 1
}

# Database
variable "db_host" {
  description = "Database host"
  type        = string
}

variable "db_name" {
  description = "Database name"
  type        = string
}

variable "db_username" {
  description = "Database username"
  type        = string
}

variable "db_password_secret_arn" {
  description = "ARN of database password secret"
  type        = string
}

# Redis
variable "redis_host" {
  description = "Redis host"
  type        = string
}

# Secrets
variable "jwt_secret_arn" {
  description = "ARN of JWT secret"
  type        = string
}

# S3
variable "attachments_bucket_id" {
  description = "ID of attachments S3 bucket"
  type        = string
}

variable "attachments_bucket_arn" {
  description = "ARN of attachments S3 bucket"
  type        = string
}

# AI
variable "bedrock_model_id" {
  description = "AWS Bedrock model ID"
  type        = string
  default     = "anthropic.claude-3-sonnet-20240229-v1:0"
}

# CORS
variable "allowed_origins" {
  description = "Allowed origins for CORS"
  type        = string
  default     = "*"
}

# Scaling
variable "enable_autoscaling" {
  description = "Enable auto scaling"
  type        = bool
  default     = false
}

variable "enable_container_insights" {
  description = "Enable CloudWatch Container Insights"
  type        = bool
  default     = true
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days"
  type        = number
  default     = 30
}

variable "tags" {
  description = "Tags to apply to all resources"
  type        = map(string)
  default     = {}
}
