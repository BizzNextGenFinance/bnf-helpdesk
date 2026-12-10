# ============================================
# ALB Module - Outputs
# ============================================

output "arn" {
  description = "ALB ARN"
  value       = aws_lb.main.arn
}

output "dns_name" {
  description = "ALB DNS name"
  value       = aws_lb.main.dns_name
}

output "zone_id" {
  description = "ALB zone ID (for Route 53 alias)"
  value       = aws_lb.main.zone_id
}

output "backend_target_group_arn" {
  description = "Backend target group ARN"
  value       = aws_lb_target_group.backend.arn
}

output "ai_engine_target_group_arn" {
  description = "AI engine target group ARN"
  value       = aws_lb_target_group.ai_engine.arn
}

output "http_listener_arn" {
  description = "HTTP listener ARN"
  value       = aws_lb_listener.http.arn
}

output "https_listener_arn" {
  description = "HTTPS listener ARN"
  value       = var.certificate_arn != null ? aws_lb_listener.https[0].arn : null
}
