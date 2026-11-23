# Low-Level Design: Error Codes & Exception Handling

## Overview

This document defines the error handling specification for BNF Helpdesk - error codes, response formats, and exception patterns.

**Design Goals:**
- Consistent error responses across all APIs
- Clear separation between user-facing and internal messages
- Structured error logging for debugging and monitoring

---

## Error Response Structure

### Standard Error Response

```typescript
interface IErrorResponse {
  success: false;
  error: {
    code: string;              // Application error code (e.g., "AUTH_001")
    message: string;           // User-friendly message
    details?: IErrorDetail[];  // Field-level errors (validation)
    traceId?: string;          // For support reference (5xx only)
  };
  meta: {
    timestamp: string;         // ISO 8601
    requestId: string;         // UUID from X-Request-ID or generated
  };
}

interface IErrorDetail {
  field: string;       // Field path (e.g., "email", "address.city")
  message: string;     // Human-readable error
  code: string;        // Validation rule code
  value?: unknown;     // Rejected value (sanitized, no secrets)
}
```

### Response Examples

**Simple Error:**
```json
{
  "success": false,
  "error": {
    "code": "AUTH_002",
    "message": "Your session has expired. Please login again."
  },
  "meta": {
    "timestamp": "2026-11-20T14:30:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

**Validation Error:**
```json
{
  "success": false,
  "error": {
    "code": "VAL_001",
    "message": "Please correct the errors below",
    "details": [
      { "field": "email", "message": "Please enter a valid email address", "code": "INVALID_FORMAT" },
      { "field": "phone", "message": "Phone number must be 10 digits", "code": "INVALID_LENGTH" }
    ]
  },
  "meta": {
    "timestamp": "2026-11-20T14:30:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

---

## Error Code Format

```
{CATEGORY}_{NUMBER}

Categories:
- AUTH   = Authentication (identity verification)
- AUTHZ  = Authorization (permission checks)
- VAL    = Validation (input validation)
- BIZ    = Business Logic (domain rules)
- RES    = Resource (existence, state)
- EXT    = External Service (third-party)
- SYS    = System (infrastructure)
```

---

## 1. Authentication Errors (AUTH_xxx)

| Code | HTTP | Message (User) | Internal Message | Causes | Resolution |
|------|------|----------------|------------------|--------|------------|
| `AUTH_001` | 401 | Invalid email or password | Credentials mismatch | Wrong credentials | Verify credentials |
| `AUTH_002` | 401 | Your session has expired. Please login again. | JWT token expired | Token TTL exceeded | Re-authenticate |
| `AUTH_003` | 401 | Invalid session. Please login again. | JWT token invalid | Tampered/corrupted | Clear storage, re-auth |
| `AUTH_004` | 401 | Session revoked. Please login again. | Refresh token revoked | Logout/password change | Re-authenticate |
| `AUTH_005` | 401 | Account is locked. Contact support. | Account locked | Multiple failed logins | Wait or contact admin |
| `AUTH_006` | 401 | Account is deactivated. Contact administrator. | is_active=false | Admin deactivated | Contact admin |
| `AUTH_007` | 422 | OTP has expired. Request a new one. | OTP expired | TTL exceeded | Request new OTP |
| `AUTH_008` | 422 | Invalid OTP. Please try again. | OTP mismatch | Wrong OTP | Enter correct OTP |
| `AUTH_009` | 429 | Too many attempts. Try again in {minutes} minutes. | Max attempts | Exceeded limit | Wait for cooldown |
| `AUTH_010` | 429 | Too many OTP requests. Try again later. | Rate limit | Too many requests | Wait before retry |
| `AUTH_011` | 401 | Customer not found | Not in Synoriq | Invalid phone/loan | Verify details |
| `AUTH_012` | 401 | Authentication required | No header | Missing token | Include Bearer token |

---

## 2. Authorization Errors (AUTHZ_xxx)

| Code | HTTP | Message (User) | Internal Message | Causes | Resolution |
|------|------|----------------|------------------|--------|------------|
| `AUTHZ_001` | 403 | You don't have permission to perform this action | Insufficient permissions | Role lacks permission | Contact supervisor |
| `AUTHZ_002` | 403 | You can only access cases in your assigned queue | Queue access denied | Not queue member | Join queue |
| `AUTHZ_003` | 403 | This case is assigned to another agent | Ownership violation | Not case owner | Request reassignment |
| `AUTHZ_004` | 403 | Only supervisors can approve this action | Supervisor required | Requires supervisor | Request approval |
| `AUTHZ_005` | 403 | Only GRO can handle escalated cases at this level | GRO-only action | Level 2/3 escalation | Wait for GRO |
| `AUTHZ_006` | 403 | Admin access required | Admin required | Admin-only operation | Contact admin |
| `AUTHZ_007` | 403 | Cannot access other customer's data | Data isolation | Wrong customer | Use own case |
| `AUTHZ_008` | 403 | Conversation access denied | Not participant | Not assigned | Get assigned |

---

## 3. Validation Errors (VAL_xxx)

| Code | HTTP | Message (User) | Internal Message | Causes | Resolution |
|------|------|----------------|------------------|--------|------------|
| `VAL_001` | 400 | Please correct the errors below | Validation failed | Fields invalid | Check details array |
| `VAL_002` | 400 | Invalid request format | Malformed JSON | Parse error | Fix JSON syntax |
| `VAL_003` | 400 | Missing required field: {field} | Required missing | Not provided | Include field |
| `VAL_004` | 400 | Invalid UUID format | Invalid UUID | Wrong format | Use valid UUID |
| `VAL_005` | 400 | Invalid date format. Use YYYY-MM-DD | Date parse error | Wrong format | Use ISO date |
| `VAL_006` | 400 | Invalid phone number | Phone invalid | Wrong pattern | Use 10-digit mobile |
| `VAL_007` | 400 | Invalid email format | Email invalid | Wrong pattern | Use valid email |
| `VAL_008` | 400 | Value must be between {min} and {max} | Range failed | Outside range | Use valid range |
| `VAL_009` | 400 | Text exceeds maximum length of {max} characters | Too long | Exceeds limit | Shorten input |
| `VAL_010` | 400 | Invalid enum value. Allowed: {values} | Enum invalid | Not in list | Use allowed value |
| `VAL_011` | 400 | File type not allowed. Allowed: {types} | Invalid MIME | Wrong type | Use supported type |
| `VAL_012` | 400 | File size exceeds limit of {max}MB | File too large | Exceeds limit | Compress file |
| `VAL_013` | 400 | Page number must be positive | Invalid page | Page < 1 | Use page >= 1 |
| `VAL_014` | 400 | Page size must be between 1 and 100 | Invalid size | Out of range | Use 1-100 |

### Field-Level Validation Codes

Used in `details[].code`:

| Code | Description |
|------|-------------|
| `REQUIRED` | Field is required but missing |
| `INVALID_FORMAT` | Value doesn't match format |
| `INVALID_TYPE` | Wrong data type |
| `INVALID_LENGTH` | String length outside bounds |
| `INVALID_RANGE` | Number outside min/max |
| `INVALID_ENUM` | Value not in allowed list |
| `TOO_SHORT` / `TOO_LONG` | Length bounds |
| `DUPLICATE` | Value already exists |

---

## 4. Business Logic Errors (BIZ_xxx)

### Case Errors

| Code | HTTP | Message (User) | Internal Message |
|------|------|----------------|------------------|
| `BIZ_CASE_001` | 422 | Cannot change case status from {from} to {to} | Invalid status transition |
| `BIZ_CASE_002` | 422 | Case is already assigned to another agent | Case already picked |
| `BIZ_CASE_003` | 422 | Case must be assigned before this action | Case not assigned |
| `BIZ_CASE_004` | 422 | Resolution notes are required to close case | Missing resolution |
| `BIZ_CASE_005` | 422 | Case is already closed and cannot be modified | Case closed |
| `BIZ_CASE_006` | 422 | Case is withdrawn and cannot be modified | Case withdrawn |
| `BIZ_CASE_007` | 422 | Supervisor approval required for this resolution | Approval required |
| `BIZ_CASE_008` | 422 | Cannot escalate beyond Level 3 | Max escalation level |
| `BIZ_CASE_009` | 422 | Cannot de-escalate below original level | Min escalation level |
| `BIZ_CASE_010` | 422 | Escalation reason is required | Missing reason |
| `BIZ_CASE_011` | 422 | Cannot reopen case older than {days} days | Reopen window expired |
| `BIZ_CASE_012` | 422 | Only customer can request withdrawal | Invalid withdrawal |
| `BIZ_CASE_013` | 422 | Withdrawal already pending approval | Duplicate withdrawal |

### SLA Errors

| Code | HTTP | Message (User) | Internal Message |
|------|------|----------------|------------------|
| `BIZ_SLA_001` | 422 | SLA configuration not found for this category | Missing SLA config |
| `BIZ_SLA_002` | 422 | Cannot pause regulatory SLA | Regulatory SLA pause |
| `BIZ_SLA_003` | 422 | SLA is already paused | Duplicate pause |
| `BIZ_SLA_004` | 422 | SLA is not paused | Resume without pause |
| `BIZ_SLA_005` | 422 | Pause reason is required | Missing pause reason |
| `BIZ_SLA_006` | 422 | SLA already breached | SLA breached |

### Conversation Errors

| Code | HTTP | Message (User) | Internal Message |
|------|------|----------------|------------------|
| `BIZ_CONV_001` | 422 | Conversation has ended | Conversation closed |
| `BIZ_CONV_002` | 422 | Human handover already requested | Duplicate handover |
| `BIZ_CONV_003` | 422 | Conversation is already with human agent | Already with agent |
| `BIZ_CONV_004` | 422 | Cannot send message - conversation in AI mode | AI conversation |
| `BIZ_CONV_005` | 422 | Message too long | Message length exceeded |
| `BIZ_CONV_006` | 422 | Customer session expired | Session timeout |

### Queue Errors

| Code | HTTP | Message (User) | Internal Message |
|------|------|----------------|------------------|
| `BIZ_QUEUE_001` | 422 | User is already a member of this queue | Duplicate member |
| `BIZ_QUEUE_002` | 422 | Cannot remove last queue member | Last member removal |
| `BIZ_QUEUE_003` | 422 | Cannot delete queue with active cases | Queue has cases |
| `BIZ_QUEUE_004` | 422 | Queue is at capacity | Queue full |

### User Errors

| Code | HTTP | Message (User) | Internal Message |
|------|------|----------------|------------------|
| `BIZ_USER_001` | 422 | Agent has active cases and cannot be deactivated | Agent has cases |
| `BIZ_USER_002` | 422 | Cannot change own role | Self role change |
| `BIZ_USER_003` | 422 | Agent is offline | Agent unavailable |
| `BIZ_USER_004` | 422 | Agent has reached case limit | Agent at capacity |
| `BIZ_USER_005` | 422 | Email already registered | Duplicate email |

### Category Errors

| Code | HTTP | Message (User) | Internal Message |
|------|------|----------------|------------------|
| `BIZ_CAT_001` | 422 | Cannot delete category with active cases | Category has cases |
| `BIZ_CAT_002` | 422 | Cannot delete category with child categories | Has children |
| `BIZ_CAT_003` | 422 | Category nesting exceeds maximum depth | Max depth exceeded |

### Notification Errors

| Code | HTTP | Message (User) | Internal Message |
|------|------|----------------|------------------|
| `BIZ_NOTIF_001` | 422 | Notification template not found | Missing template |
| `BIZ_NOTIF_002` | 422 | Missing template variables: {vars} | Template var missing |

---

## 5. Resource Errors (RES_xxx)

| Code | HTTP | Message (User) | Internal Message |
|------|------|----------------|------------------|
| `RES_001` | 404 | Requested resource not found | Resource not found |
| `RES_002` | 404 | Case not found | Case ID not found |
| `RES_003` | 404 | User not found | User ID not found |
| `RES_004` | 404 | Conversation not found | Conversation not found |
| `RES_005` | 404 | Message not found | Message not found |
| `RES_006` | 404 | Queue not found | Queue not found |
| `RES_007` | 404 | Category not found | Category not found |
| `RES_008` | 404 | Attachment not found | Attachment not found |
| `RES_009` | 404 | Notification template not found | Template not found |
| `RES_010` | 409 | Resource already exists | Duplicate resource |
| `RES_011` | 409 | Resource has been modified | Optimistic lock failure |
| `RES_012` | 410 | Resource has been deleted | Soft-deleted |

---

## 6. External Service Errors (EXT_xxx)

| Code | HTTP | Message (User) | Internal Message |
|------|------|----------------|------------------|
| `EXT_001` | 502 | Service temporarily unavailable. Please try again. | External service error |
| `EXT_SYNORIQ_001` | 502 | Unable to fetch customer data. Please try again. | Synoriq API failure |
| `EXT_SYNORIQ_002` | 404 | Customer record not found | Synoriq customer not found |
| `EXT_SYNORIQ_003` | 502 | Unable to fetch loan details | Synoriq loan API error |
| `EXT_WHATSAPP_001` | 502 | Unable to send WhatsApp message | WhatsApp API failure |
| `EXT_WHATSAPP_002` | 422 | WhatsApp template not approved | Template not approved |
| `EXT_WHATSAPP_003` | 422 | WhatsApp 24-hour window expired | Outside message window |
| `EXT_EMAIL_001` | 502 | Unable to send email | Email service failure |
| `EXT_EMAIL_002` | 422 | Invalid recipient email | Email bounced |
| `EXT_SMS_001` | 502 | Unable to send SMS | SMS service failure |
| `EXT_AI_001` | 502 | AI service temporarily unavailable | AI/LLM service error |
| `EXT_AI_002` | 504 | AI response timeout | LLM timeout |
| `EXT_S3_001` | 502 | Unable to upload file | S3 upload failure |
| `EXT_S3_002` | 502 | Unable to retrieve file | S3 download failure |

---

## 7. System Errors (SYS_xxx)

| Code | HTTP | Message (User) | Internal Message |
|------|------|----------------|------------------|
| `SYS_001` | 500 | An unexpected error occurred. Please try again. | Unhandled exception |
| `SYS_002` | 500 | Database error. Please try again. | Database operation failed |
| `SYS_003` | 500 | An unexpected error occurred. Please try again. | Redis operation failed |
| `SYS_004` | 503 | Service unavailable. Maintenance in progress. | Maintenance mode |
| `SYS_005` | 503 | Database unavailable | DB connection exhausted |
| `SYS_006` | 500 | Configuration error | Missing/invalid config |
| `SYS_007` | 500 | Event processing failed | Event bus error |

---

## Exception Class Pattern

All custom exceptions extend `BaseException`:

```typescript
// src/shared/exceptions/base.exception.ts

interface IExceptionOptions {
  code: string;
  message: string;
  httpStatus: number;
  internalMessage?: string;
  details?: IErrorDetail[];
  cause?: Error;
  metadata?: Record<string, unknown>;
}

abstract class BaseException extends Error {
  readonly code: string;
  readonly httpStatus: number;
  readonly internalMessage: string;
  readonly details?: IErrorDetail[];
  readonly cause?: Error;
  readonly metadata?: Record<string, unknown>;
  readonly timestamp: Date;

  constructor(options: IExceptionOptions) {
    super(options.message);
    this.name = this.constructor.name;
    this.code = options.code;
    this.httpStatus = options.httpStatus;
    this.internalMessage = options.internalMessage || options.message;
    this.details = options.details;
    this.cause = options.cause;
    this.metadata = options.metadata;
    this.timestamp = new Date();
  }
}
```

### Exception Hierarchy

```
BaseException
├── AuthenticationException (401)
│   └── TokenExpiredException, AccountLockedException, etc.
├── AuthorizationException (403)
│   └── QueueAccessDeniedException, CaseOwnershipException, etc.
├── ValidationException (400)
│   └── MalformedJsonException
├── BusinessException (422)
│   └── InvalidStatusTransitionException, SlaConfigNotFoundException, etc.
├── ResourceNotFoundException (404)
│   └── CaseNotFoundException, UserNotFoundException, etc.
├── ExternalServiceException (502)
│   └── SynoriqException, WhatsAppException, EmailException, etc.
└── SystemException (500)
    └── DatabaseException, CacheException, MaintenanceModeException
```

Each exception class maps to error codes from the tables above. Implementation follows the pattern:
1. Extend appropriate base class
2. Set code from table
3. Set user message from table
4. Set httpStatus from table

---

## Error Handling Middleware Pattern

```typescript
// Express error handler pattern
function errorHandler(error: Error, req: Request, res: Response, next: NextFunction) {
  const requestId = req.headers['x-request-id'] || generateUUID();
  
  if (error instanceof BaseException) {
    // Log based on severity (5xx = error, 4xx = warn)
    // Return structured response with code, message, details
    // Include traceId only for 5xx errors
  }
  
  // Handle Sequelize errors → map to appropriate codes
  // Handle JSON parse errors → VAL_002
  // Unknown errors → SYS_001 with traceId
}
```

---

## Log Levels by Category

| Category | Level | Include Stack | Alerting |
|----------|-------|---------------|----------|
| AUTH_xxx | warn | No | Rate-based (brute force) |
| AUTHZ_xxx | warn | No | Pattern-based |
| VAL_xxx | info | No | None |
| BIZ_xxx | warn | No | None |
| RES_xxx | info | No | None |
| EXT_xxx | error | Yes | Yes |
| SYS_xxx | error | Yes | PagerDuty |

---

## Error Code Summary

| Category | Count | HTTP Status Range |
|----------|-------|-------------------|
| Authentication (AUTH) | 12 | 401, 422, 429 |
| Authorization (AUTHZ) | 8 | 403 |
| Validation (VAL) | 14 | 400 |
| Business Logic (BIZ) | 31 | 422 |
| Resource (RES) | 12 | 404, 409, 410 |
| External Service (EXT) | 14 | 404, 422, 502, 504 |
| System (SYS) | 7 | 500, 503 |
| **Total** | **98** | - |

---

*Document Version: 1.0*  
*Last Updated: 2026-11-21*  
*Status: Complete*
