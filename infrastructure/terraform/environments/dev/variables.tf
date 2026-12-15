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

# ============================================
# Existing VPC Configuration
# ============================================
variable "existing_vpc_id" {
  description = "ID of existing VPC to use"
  type        = string
  default     = "vpc-0954f5ef8cfc0726d"
}

variable "existing_subnet_ids" {
  description = "IDs of existing subnets to use"
  type        = list(string)
  default     = [
    "subnet-0a427d84ec50da904",  # ap-south-1a
    "subnet-08942d3dc3ee87abf"   # ap-south-1c
  ]
}

# ============================================
# RDS Configuration
# ============================================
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
  default     = "postgres"
}

variable "database_password" {
  description = "Database password"
  type        = string
  sensitive   = true
}

# ============================================
# ElastiCache Configuration
# ============================================
variable "elasticache_node_type" {
  description = "ElastiCache node type"
  type        = string
  default     = "cache.t3.micro"
}

# ============================================
# Secrets
# ============================================
variable "jwt_secret" {
  description = "JWT secret for authentication"
  type        = string
  sensitive   = true
}

# ============================================
# AI Configuration
# ============================================
variable "bedrock_model_id" {
  description = "AWS Bedrock model ID"
  type        = string
  default     = "anthropic.claude-3-sonnet-20240229-v1:0"
}
