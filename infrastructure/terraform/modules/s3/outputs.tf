# ============================================
# S3 Module - Outputs
# ============================================

output "frontend_bucket_id" {
  description = "Frontend S3 bucket ID"
  value       = aws_s3_bucket.frontend.id
}

output "frontend_bucket_arn" {
  description = "Frontend S3 bucket ARN"
  value       = aws_s3_bucket.frontend.arn
}

output "frontend_bucket_domain_name" {
  description = "Frontend S3 bucket domain name"
  value       = aws_s3_bucket.frontend.bucket_regional_domain_name
}

output "attachments_bucket_id" {
  description = "Attachments S3 bucket ID"
  value       = aws_s3_bucket.attachments.id
}

output "attachments_bucket_arn" {
  description = "Attachments S3 bucket ARN"
  value       = aws_s3_bucket.attachments.arn
}

output "attachments_bucket_domain_name" {
  description = "Attachments S3 bucket domain name"
  value       = aws_s3_bucket.attachments.bucket_regional_domain_name
}
