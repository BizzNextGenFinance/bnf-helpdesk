# ============================================
# ECS Module - Outputs
# ============================================

output "cluster_id" {
  description = "ECS cluster ID"
  value       = aws_ecs_cluster.main.id
}

output "cluster_arn" {
  description = "ECS cluster ARN"
  value       = aws_ecs_cluster.main.arn
}

output "cluster_name" {
  description = "ECS cluster name"
  value       = aws_ecs_cluster.main.name
}

output "backend_service_name" {
  description = "Backend ECS service name"
  value       = aws_ecs_service.backend.name
}

output "backend_service_id" {
  description = "Backend ECS service ID"
  value       = aws_ecs_service.backend.id
}

output "ai_engine_service_name" {
  description = "AI engine ECS service name"
  value       = aws_ecs_service.ai_engine.name
}

output "ai_engine_service_id" {
  description = "AI engine ECS service ID"
  value       = aws_ecs_service.ai_engine.id
}

output "backend_task_definition_arn" {
  description = "Backend task definition ARN"
  value       = aws_ecs_task_definition.backend.arn
}

output "ai_engine_task_definition_arn" {
  description = "AI engine task definition ARN"
  value       = aws_ecs_task_definition.ai_engine.arn
}

output "task_execution_role_arn" {
  description = "ECS task execution role ARN"
  value       = aws_iam_role.ecs_task_execution.arn
}

output "task_role_arn" {
  description = "ECS task role ARN"
  value       = aws_iam_role.ecs_task.arn
}
