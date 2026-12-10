# ============================================
# ECR Module - Outputs
# ============================================

output "backend_repository_url" {
  description = "URL of backend ECR repository"
  value       = aws_ecr_repository.backend.repository_url
}

output "backend_repository_arn" {
  description = "ARN of backend ECR repository"
  value       = aws_ecr_repository.backend.arn
}

output "ai_engine_repository_url" {
  description = "URL of AI engine ECR repository"
  value       = aws_ecr_repository.ai_engine.repository_url
}

output "ai_engine_repository_arn" {
  description = "ARN of AI engine ECR repository"
  value       = aws_ecr_repository.ai_engine.arn
}

output "frontend_repository_url" {
  description = "URL of frontend ECR repository"
  value       = var.create_frontend_repo ? aws_ecr_repository.frontend[0].repository_url : null
}

output "registry_id" {
  description = "Registry ID (AWS Account ID)"
  value       = aws_ecr_repository.backend.registry_id
}
