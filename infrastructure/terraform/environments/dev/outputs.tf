# ============================================
# Dev Environment - Outputs
# ============================================

# ==========================================
# Database
# ==========================================
output "rds_endpoint" {
  description = "RDS endpoint (host:port)"
  value       = aws_db_instance.main.endpoint
}

output "rds_address" {
  description = "RDS address (hostname only) - Use this in .env"
  value       = aws_db_instance.main.address
}

output "rds_port" {
  description = "RDS port"
  value       = aws_db_instance.main.port
}

# ==========================================
# Redis
# ==========================================
output "redis_endpoint" {
  description = "Redis endpoint - Use this in .env"
  value       = aws_elasticache_cluster.main.cache_nodes[0].address
}

output "redis_port" {
  description = "Redis port"
  value       = aws_elasticache_cluster.main.cache_nodes[0].port
}

# ==========================================
# ECR
# ==========================================
output "backend_ecr_url" {
  description = "Backend ECR repository URL"
  value       = aws_ecr_repository.backend.repository_url
}

output "ai_engine_ecr_url" {
  description = "AI Engine ECR repository URL"
  value       = aws_ecr_repository.ai_engine.repository_url
}

output "ecr_registry" {
  description = "ECR registry URL (for docker login)"
  value       = split("/", aws_ecr_repository.backend.repository_url)[0]
}

# ==========================================
# Load Balancer
# ==========================================
output "alb_dns_name" {
  description = "ALB DNS name - Your API endpoint"
  value       = aws_lb.main.dns_name
}

output "api_url" {
  description = "API URL (HTTP)"
  value       = "http://${aws_lb.main.dns_name}"
}

# ==========================================
# S3
# ==========================================
output "frontend_bucket" {
  description = "Frontend S3 bucket name"
  value       = aws_s3_bucket.frontend.id
}

output "attachments_bucket" {
  description = "Attachments S3 bucket name"
  value       = aws_s3_bucket.attachments.id
}

# ==========================================
# ECS
# ==========================================
output "ecs_cluster_name" {
  description = "ECS cluster name"
  value       = aws_ecs_cluster.main.name
}

output "backend_service_name" {
  description = "Backend ECS service name"
  value       = aws_ecs_service.backend.name
}

output "ai_engine_service_name" {
  description = "AI Engine ECS service name"
  value       = aws_ecs_service.ai_engine.name
}

# ==========================================
# For .env file
# ==========================================
output "env_config" {
  description = "Copy these to your .env file"
  value       = <<-EOT

    # ===========================================
    # Copy these values to backend/.env
    # ===========================================
    DB_HOST=${aws_db_instance.main.address}
    DB_PORT=5432
    DB_NAME=${var.database_name}
    DB_USER=${var.database_username}
    DB_SSL=true

    REDIS_HOST=${aws_elasticache_cluster.main.cache_nodes[0].address}
    REDIS_PORT=6379

    S3_BUCKET=${aws_s3_bucket.attachments.id}
    AWS_REGION=${var.aws_region}

    # API URL for frontend
    API_URL=http://${aws_lb.main.dns_name}

  EOT
}

# ==========================================
# For GitHub Secrets
# ==========================================
output "github_secrets" {
  description = "Values for GitHub Actions secrets"
  value       = <<-EOT

    # ===========================================
    # Add these to GitHub Secrets
    # ===========================================
    DEV_API_URL=http://${aws_lb.main.dns_name}
    DEV_WS_URL=ws://${aws_lb.main.dns_name}
    DEV_FRONTEND_BUCKET=${aws_s3_bucket.frontend.id}

  EOT
}
