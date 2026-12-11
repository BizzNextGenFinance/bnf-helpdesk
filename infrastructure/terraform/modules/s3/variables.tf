# ============================================
# S3 Module - Variables
# ============================================

variable "project_name" {
  description = "Name of the project"
  type        = string
}

variable "environment" {
  description = "Environment (dev, staging, prod)"
  type        = string
}

variable "cloudfront_distribution_arn" {
  description = "ARN of CloudFront distribution for bucket policy"
  type        = string
  default     = null
}

variable "enable_cloudfront_policy" {
  description = "Enable CloudFront bucket policy (set to true after CloudFront is created)"
  type        = bool
  default     = false
}

variable "allowed_origins" {
  description = "Allowed origins for CORS on attachments bucket"
  type        = list(string)
  default     = ["*"]
}

variable "attachments_lifecycle_days" {
  description = "Days after which to expire attachments (0 to disable)"
  type        = number
  default     = 0
}

variable "tags" {
  description = "Tags to apply to all resources"
  type        = map(string)
  default     = {}
}
