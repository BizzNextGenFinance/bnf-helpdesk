# ============================================
# Dev Environment - Outputs
# ============================================

# VPC
output "vpc_id" {
  description = "VPC ID"
  value       = module.vpc.vpc_id
}

output "public_subnet_ids" {
  description = "Public subnet IDs"
  value       = module.vpc.public_subnet_ids
}

output "private_subnet_ids" {
  description = "Private subnet IDs"
  value       = module.vpc.private_subnet_ids
}

# ECR
output "backend_ecr_url" {
  description = "Backend ECR repository URL"
  value       = module.ecr.backend_repository_url
}

output "ai_engine_ecr_url" {
  description = "AI Engine ECR repository URL"
  value       = module.ecr.ai_engine_repository_url
}

output "ecr_registry_id" {
  description = "ECR registry ID"
  value       = module.ecr.registry_id
}

# RDS
output "rds_endpoint" {
  description = "RDS endpoint"
  value       = module.rds.endpoint
}

output "rds_address" {
  description = "RDS address (hostname)"
  value       = module.rds.address
}

# ElastiCache
output "redis_endpoint" {
  description = "Redis primary endpoint"
  value       = module.elasticache.primary_endpoint
}

# ALB
output "alb_dns_name" {
  description = "ALB DNS name"
  value       = module.alb.dns_name
}

output "api_url" {
  description = "API URL"
  value       = var.certificate_arn != null ? "https://${module.alb.dns_name}" : "http://${module.alb.dns_name}"
}

# CloudFront
output "cloudfront_domain" {
  description = "CloudFront distribution domain"
  value       = module.cloudfront.domain_name
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID"
  value       = module.cloudfront.distribution_id
}

output "frontend_url" {
  description = "Frontend URL"
  value       = length(var.frontend_domain_names) > 0 ? "https://${var.frontend_domain_names[0]}" : "https://${module.cloudfront.domain_name}"
}

# S3
output "frontend_bucket" {
  description = "Frontend S3 bucket"
  value       = module.s3.frontend_bucket_id
}

output "attachments_bucket" {
  description = "Attachments S3 bucket"
  value       = module.s3.attachments_bucket_id
}

# ECS
output "ecs_cluster_name" {
  description = "ECS cluster name"
  value       = module.ecs.cluster_name
}

output "backend_service_name" {
  description = "Backend ECS service name"
  value       = module.ecs.backend_service_name
}

output "ai_engine_service_name" {
  description = "AI Engine ECS service name"
  value       = module.ecs.ai_engine_service_name
}
