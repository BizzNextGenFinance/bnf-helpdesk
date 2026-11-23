# Low-Level Design: API Contracts

## Overview

This document defines the detailed API specifications for BNF Helpdesk, including request/response schemas, validation rules, error handling, and WebSocket events.

**API Services:**
| Service | Base URL | Purpose |
|---------|----------|---------|
| Chat API | `/chat-api/v1` | Customer-facing (WhatsApp, Web Chat) |
| Backend API | `/api/v1` | Staff-facing (Portal, Admin) |
| AI Service | `/ai/v1` | Internal (LLM, RAG, Tools) |

---

## API Conventions

### HTTP Methods

| Method | Purpose | Idempotent |
|--------|---------|------------|
| GET | Retrieve resource(s) | Yes |
| POST | Create resource or action | No |
| PATCH | Partial update | Yes |
| DELETE | Soft delete (deactivate) | Yes |

### Content Type

All requests and responses use `application/json` unless otherwise specified.

```
Content-Type: application/json
Accept: application/json
```

### Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes* | `Bearer <jwt_token>` (*except public endpoints) |
| `X-Request-ID` | Optional | UUID for request tracing |
| `X-Channel` | Chat API | `WHATSAPP` or `WEB_CHAT` |

### Date/Time Format

All timestamps use ISO 8601 format in UTC:
```
2026-11-20T14:30:00.000Z
```

---

## Standard Response Formats

### Success Response

```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "timestamp": "2026-11-20T14:30:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

### Success Response (List with Pagination)

```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 150,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPrevPage": false
  },
  "meta": {
    "timestamp": "2026-11-20T14:30:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format",
        "code": "INVALID_FORMAT"
      }
    ]
  },
  "meta": {
    "timestamp": "2026-11-20T14:30:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

---

## Error Codes

### HTTP Status Codes

| Code | Meaning | When Used |
|------|---------|-----------|
| 200 | OK | Successful GET, PATCH |
| 201 | Created | Successful POST (create) |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Validation error, malformed request |
| 401 | Unauthorized | Missing or invalid token |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate, state conflict |
| 422 | Unprocessable Entity | Business rule violation |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server error |

### Application Error Codes

| Code | HTTP | Description |
|------|------|-------------|
| `VALIDATION_ERROR` | 400 | Input validation failed |
| `INVALID_CREDENTIALS` | 401 | Wrong email/password |
| `TOKEN_EXPIRED` | 401 | JWT token expired |
| `TOKEN_INVALID` | 401 | JWT token malformed |
| `INSUFFICIENT_PERMISSIONS` | 403 | User lacks required role |
| `RESOURCE_NOT_FOUND` | 404 | Entity not found |
| `CASE_NOT_FOUND` | 404 | Case ID doesn't exist |
| `USER_NOT_FOUND` | 404 | User ID doesn't exist |
| `DUPLICATE_ENTRY` | 409 | Unique constraint violation |
| `INVALID_STATUS_TRANSITION` | 422 | Case status change not allowed |
| `CASE_ALREADY_ASSIGNED` | 422 | Case already picked by another agent |
| `SLA_CONFIG_REQUIRED` | 422 | Missing SLA config for category |
| `OTP_EXPIRED` | 422 | OTP has expired |
| `OTP_INVALID` | 422 | Wrong OTP entered |
| `OTP_MAX_ATTEMPTS` | 429 | Too many OTP attempts |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

---

## Pagination

### Request Parameters

| Parameter | Type | Default | Max | Description |
|-----------|------|---------|-----|-------------|
| `page` | integer | 1 | - | Page number (1-indexed) |
| `pageSize` | integer | 20 | 100 | Items per page |
| `sortBy` | string | `createdAt` | - | Field to sort by |
| `sortOrder` | string | `desc` | - | `asc` or `desc` |

### Example Request

```
GET /api/v1/cases?page=2&pageSize=20&sortBy=createdAt&sortOrder=desc
```

---

## Filtering

### Common Filter Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `status` | string | Filter by status (comma-separated for multiple) |
| `priority` | string | Filter by priority |
| `categoryId` | uuid | Filter by category |
| `assignedTo` | uuid | Filter by assigned user |
| `queueId` | uuid | Filter by queue |
| `fromDate` | date | Created after (inclusive) |
| `toDate` | date | Created before (inclusive) |
| `search` | string | Full-text search |

### Example Request

```
GET /api/v1/cases?status=IN_PROGRESS,ESCALATED&priority=HIGH&fromDate=2026-11-01
```

---

## Authentication

### JWT Token Structure

```json
{
  "header": {
    "alg": "RS256",
    "typ": "JWT"
  },
  "payload": {
    "sub": "550e8400-e29b-41d4-a716-446655440000",
    "email": "agent@bnf.com",
    "role": "AGENT",
    "name": "Rahul Sharma",
    "iat": 1732107000,
    "exp": 1732193400,
    "iss": "bnf-helpdesk"
  }
}
```

### Token Lifetimes

| Token Type | Lifetime | Storage |
|------------|----------|---------|
| Access Token | 24 hours | Memory/localStorage |
| Refresh Token | 7 days | httpOnly cookie |

---

# Chat API Endpoints

Base URL: `/chat-api/v1`

---

## Auth Domain

### POST /auth/send-otp

Send OTP to customer's mobile number.

**Request:**
```json
{
  "mobile": "+919876543210",
  "channel": "WHATSAPP"
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| mobile | Required, E.164 format, 10-15 digits |
| channel | Required, enum: `WHATSAPP`, `WEB_CHAT` |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "sessionId": "sess_abc123xyz",
    "expiresIn": 300,
    "maskedMobile": "+91******3210"
  }
}
```

**Error Responses:**
| Code | Scenario |
|------|----------|
| 400 | Invalid mobile format |
| 429 | Rate limit (max 3 OTPs per mobile per 15 min) |

---

### POST /auth/verify-otp

Verify OTP and authenticate customer.

**Request:**
```json
{
  "sessionId": "sess_abc123xyz",
  "otp": "123456"
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| sessionId | Required, valid session |
| otp | Required, 6 digits |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "authenticated": true,
    "customer": {
      "customerId": "CUST001234",
      "name": "Ramesh Kumar",
      "mobile": "+919876543210",
      "email": "ramesh@email.com",
      "hasActiveLoan": true
    },
    "sessionToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Error Responses:**
| Code | Scenario |
|------|----------|
| 422 | `OTP_INVALID` - Wrong OTP |
| 422 | `OTP_EXPIRED` - OTP expired (5 min) |
| 429 | `OTP_MAX_ATTEMPTS` - 3 failed attempts |

---

## Chat Domain

### POST /chat/message

Process incoming customer message (from WhatsApp webhook or Web Chat).

**Request:**
```json
{
  "sessionId": "sess_abc123xyz",
  "message": {
    "type": "TEXT",
    "content": "I want to check my EMI status"
  },
  "metadata": {
    "channel": "WHATSAPP",
    "messageId": "wamid.abc123",
    "timestamp": "2026-11-20T14:30:00.000Z"
  }
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| sessionId | Required |
| message.type | Required, enum: `TEXT`, `IMAGE`, `DOCUMENT` |
| message.content | Required for TEXT, max 4000 chars |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "messageId": "msg_xyz789",
    "response": {
      "type": "TEXT",
      "content": "Your next EMI of Rs 15,000 is due on 25th November 2026.",
      "suggestions": [
        "Pay EMI Now",
        "Download Statement",
        "Talk to Agent"
      ]
    },
    "context": {
      "intent": "EMI_STATUS",
      "confidence": 0.95,
      "handoverRequired": false
    }
  }
}
```

---

### GET /chat/conversation/:sessionId

Get conversation history for a session.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "sessionId": "sess_abc123xyz",
    "customer": {
      "customerId": "CUST001234",
      "name": "Ramesh Kumar"
    },
    "messages": [
      {
        "id": "msg_001",
        "senderType": "CUSTOMER",
        "type": "TEXT",
        "content": "Hi, I want to check my loan status",
        "timestamp": "2026-11-20T14:25:00.000Z"
      },
      {
        "id": "msg_002",
        "senderType": "AI",
        "type": "TEXT",
        "content": "Hello! I'd be happy to help. Please authenticate using OTP.",
        "timestamp": "2026-11-20T14:25:01.000Z"
      }
    ],
    "caseId": null,
    "isAuthenticated": true,
    "isAiHandling": true
  }
}
```

---

### POST /chat/handover

Request handover from AI to human agent.

**Request:**
```json
{
  "sessionId": "sess_abc123xyz",
  "reason": "Customer requested human agent"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "caseId": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "queueName": "General Queue",
    "estimatedWaitTime": 300,
    "message": "You've been connected to our support team. A representative will assist you shortly."
  }
}
```

---

## Complaint Domain

### GET /complaints/:caseId/status

Get complaint status for customer tracking.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "caseId": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "IN_PROGRESS",
    "statusLabel": "Under Investigation",
    "category": "EMI Debit - Duplicate Debit",
    "createdAt": "2026-11-18T10:30:00.000Z",
    "expectedResolutionDate": "2026-11-21T10:30:00.000Z",
    "lastUpdate": {
      "message": "Our team is investigating your complaint.",
      "timestamp": "2026-11-19T14:00:00.000Z"
    }
  }
}
```

---

### POST /complaints/:caseId/reopen

Request to reopen a resolved/closed complaint.

**Request:**
```json
{
  "sessionId": "sess_abc123xyz",
  "reason": "Issue not fully resolved"
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| reason | Required, min 10 chars, max 1000 chars |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "caseId": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "REOPENED",
    "message": "Your complaint has been reopened. Our team will review it again."
  }
}
```

**Error Responses:**
| Code | Scenario |
|------|----------|
| 422 | Case not in RESOLVED/CLOSED status |
| 422 | Reopen window expired (30 days) |

---

### POST /complaints/:caseId/withdraw

Request to withdraw a complaint.

**Request:**
```json
{
  "sessionId": "sess_abc123xyz",
  "reason": "Issue resolved by bank directly"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "caseId": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "WITHDRAW_REQUESTED",
    "message": "Your withdrawal request has been submitted. It will be reviewed by our team."
  }
}
```

---

## Webhook Domain

### POST /webhook/whatsapp

WhatsApp Business API webhook for incoming messages.

**Request (WhatsApp format):**
```json
{
  "object": "whatsapp_business_account",
  "entry": [
    {
      "id": "BUSINESS_ACCOUNT_ID",
      "changes": [
        {
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "919876543210",
              "phone_number_id": "PHONE_NUMBER_ID"
            },
            "messages": [
              {
                "from": "919876543210",
                "id": "wamid.abc123",
                "timestamp": "1732107000",
                "type": "text",
                "text": {
                  "body": "Hi, I need help"
                }
              }
            ]
          },
          "field": "messages"
        }
      ]
    }
  ]
}
```

**Response (200):**
```json
{
  "success": true
}
```

---

### GET /webhook/whatsapp

WhatsApp webhook verification.

**Query Parameters:**
| Parameter | Description |
|-----------|-------------|
| hub.mode | Should be `subscribe` |
| hub.verify_token | Configured verify token |
| hub.challenge | Challenge to return |

**Response (200):**
Returns `hub.challenge` value as plain text.

---

# Backend API Endpoints

Base URL: `/api/v1`

---

## Auth Domain

### POST /auth/login

Staff login with email and password.

**Request:**
```json
{
  "email": "rahul@bnf.com",
  "password": "SecureP@ss123"
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| email | Required, valid email format |
| password | Required, min 8 chars |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "employeeId": "EMP001",
      "email": "rahul@bnf.com",
      "firstName": "Rahul",
      "lastName": "Sharma",
      "role": "AGENT",
      "avatarUrl": null
    },
    "accessToken": "eyJhbGciOiJSUzI1NiIs...",
    "expiresIn": 86400
  }
}
```

**Note:** Refresh token set as httpOnly cookie.

**Error Responses:**
| Code | Scenario |
|------|----------|
| 401 | `INVALID_CREDENTIALS` - Wrong email/password |
| 403 | User account suspended/inactive |

---

### POST /auth/logout

Logout and invalidate tokens.

**Request:** Empty body

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Logged out successfully"
  }
}
```

---

### POST /auth/refresh

Refresh access token using refresh token cookie.

**Request:** Empty body (refresh token in cookie)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJSUzI1NiIs...",
    "expiresIn": 86400
  }
}
```

---

### GET /auth/me

Get current authenticated user.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "employeeId": "EMP001",
    "email": "rahul@bnf.com",
    "firstName": "Rahul",
    "lastName": "Sharma",
    "role": "AGENT",
    "status": "ACTIVE",
    "avatarUrl": null,
    "queues": [
      {
        "id": "queue-uuid-1",
        "code": "EMI_QUEUE",
        "name": "EMI Queue"
      }
    ],
    "permissions": [
      "case:read",
      "case:update",
      "case:pick",
      "case:resolve",
      "case:escalate"
    ],
    "lastLoginAt": "2026-11-20T09:00:00.000Z"
  }
}
```

---

## Case Domain

### GET /cases

List cases with filtering and pagination.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| page | int | Page number (default: 1) |
| pageSize | int | Items per page (default: 20) |
| status | string | Comma-separated statuses |
| priority | string | CRITICAL, HIGH, MEDIUM, LOW |
| categoryId | uuid | Filter by category |
| assignedTo | uuid | Filter by agent |
| queueId | uuid | Filter by queue |
| isEscalated | boolean | Filter escalated cases |
| fromDate | date | Created after |
| toDate | date | Created before |
| search | string | Search case number, customer name/mobile |
| sortBy | string | createdAt, priority, status |
| sortOrder | string | asc, desc |

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "caseNumber": "BNF-2026-00042",
      "customer": {
        "customerId": "CUST001234",
        "name": "Ramesh Kumar",
        "mobile": "+919876543210"
      },
      "category": {
        "id": "cat-uuid",
        "name": "EMI Debit",
        "subcategory": "Duplicate Debit"
      },
      "status": "IN_PROGRESS",
      "priority": "HIGH",
      "channel": "WHATSAPP",
      "assignedTo": {
        "id": "user-uuid",
        "name": "Rahul Sharma"
      },
      "sla": {
        "resolutionDue": "2026-11-21T10:30:00.000Z",
        "state": "GREEN",
        "remainingHours": 18
      },
      "isEscalated": false,
      "isSensitive": false,
      "createdAt": "2026-11-18T10:30:00.000Z",
      "updatedAt": "2026-11-20T14:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 150,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

---

### GET /cases/:id

Get single case with full details.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "customer": {
      "customerId": "CUST001234",
      "name": "Ramesh Kumar",
      "mobile": "+919876543210",
      "email": "ramesh@email.com",
      "loanAccountNumber": "LN0001234567"
    },
    "category": {
      "id": "cat-uuid",
      "code": "EMI_DUPLICATE_DEBIT",
      "name": "EMI Debit",
      "subcategory": "Duplicate Debit"
    },
    "status": "IN_PROGRESS",
    "priority": "HIGH",
    "channel": "WHATSAPP",
    "queue": {
      "id": "queue-uuid",
      "code": "EMI_QUEUE",
      "name": "EMI Queue"
    },
    "assignedTo": {
      "id": "user-uuid",
      "employeeId": "EMP001",
      "name": "Rahul Sharma",
      "email": "rahul@bnf.com"
    },
    "assignedAt": "2026-11-18T11:00:00.000Z",
    "pickedAt": "2026-11-18T11:05:00.000Z",
    "sla": {
      "acknowledgement": {
        "dueTime": "2026-11-18T11:30:00.000Z",
        "completedTime": "2026-11-18T10:32:00.000Z",
        "status": "MET"
      },
      "firstResponse": {
        "dueTime": "2026-11-18T14:30:00.000Z",
        "completedTime": "2026-11-18T11:10:00.000Z",
        "status": "MET"
      },
      "resolution": {
        "dueTime": "2026-11-21T10:30:00.000Z",
        "adjustedDueTime": "2026-11-21T10:30:00.000Z",
        "status": "PENDING",
        "state": "GREEN",
        "remainingHours": 18,
        "totalPausedMinutes": 0
      },
      "regulatory": {
        "dueTime": "2026-12-18T10:30:00.000Z",
        "status": "PENDING",
        "state": "GREEN"
      }
    },
    "escalation": {
      "isEscalated": false,
      "escalationCount": 0,
      "isSensitive": false
    },
    "resolution": null,
    "csat": null,
    "reopenCount": 0,
    "conversationId": "conv-uuid",
    "createdAt": "2026-11-18T10:30:00.000Z",
    "updatedAt": "2026-11-20T14:00:00.000Z"
  }
}
```

---

### POST /cases

Create a new case (manual creation by staff).

**Request:**
```json
{
  "customerId": "CUST001234",
  "customerName": "Ramesh Kumar",
  "customerMobile": "+919876543210",
  "customerEmail": "ramesh@email.com",
  "loanAccountNumber": "LN0001234567",
  "categoryId": "cat-uuid",
  "priority": "HIGH",
  "channel": "EMPLOYEE_PORTAL",
  "description": "Customer called regarding duplicate EMI deduction on 15th November."
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| customerId | Required, max 50 chars |
| customerName | Required, max 200 chars |
| customerMobile | Required, E.164 format |
| customerEmail | Optional, valid email |
| loanAccountNumber | Optional, max 50 chars |
| categoryId | Required, valid UUID |
| priority | Optional, enum (default: MEDIUM) |
| channel | Required, enum |
| description | Required, min 10 chars, max 4000 chars |

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00043",
    "status": "ACKNOWLEDGED",
    "assignedQueue": {
      "id": "queue-uuid",
      "name": "EMI Queue"
    },
    "createdAt": "2026-11-20T14:30:00.000Z"
  }
}
```

---

### PATCH /cases/:id

Update case details.

**Request:**
```json
{
  "categoryId": "new-cat-uuid",
  "priority": "CRITICAL"
}
```

**Allowed Fields:**
| Field | Who Can Update |
|-------|----------------|
| categoryId | Agent, GRO |
| priority | Agent, GRO |
| customerEmail | Agent, GRO |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "IN_PROGRESS",
    "updatedAt": "2026-11-20T14:35:00.000Z"
  }
}
```

---

### POST /cases/:id/pick

Pick an unassigned case from queue.

**Request:** Empty body

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "ASSIGNED",
    "assignedTo": {
      "id": "user-uuid",
      "name": "Rahul Sharma"
    },
    "pickedAt": "2026-11-20T14:30:00.000Z"
  }
}
```

**Error Responses:**
| Code | Scenario |
|------|----------|
| 403 | User not member of case's queue |
| 422 | `CASE_ALREADY_ASSIGNED` - Already picked |

---

### POST /cases/:id/resolve

Submit resolution for a case.

**Request:**
```json
{
  "resolutionSummary": "Verified duplicate debit from bank statement. Initiated refund of Rs 15,000.",
  "resolutionAction": "REFUND_INITIATED",
  "requiresApproval": true,
  "notes": "Refund will reflect in 3-5 business days."
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| resolutionSummary | Required, min 20 chars, max 4000 chars |
| resolutionAction | Required, max 100 chars |
| requiresApproval | Optional, boolean (default: false) |
| notes | Optional, max 2000 chars |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "PENDING_APPROVAL",
    "resolvedAt": "2026-11-20T14:30:00.000Z",
    "message": "Resolution submitted for GRO approval."
  }
}
```

**Note:** Status becomes `RESOLVED` if `requiresApproval: false`, `PENDING_APPROVAL` if `true`.

---

### POST /cases/:id/close

Close a resolved case.

**Request:**
```json
{
  "closureReason": "Customer confirmed satisfaction"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "CLOSED",
    "closedAt": "2026-11-20T14:30:00.000Z"
  }
}
```

**Error Responses:**
| Code | Scenario |
|------|----------|
| 422 | Case not in RESOLVED status |

---

### POST /cases/:id/reopen

Reopen a closed case (by staff).

**Request:**
```json
{
  "reason": "Customer reported issue persists"
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| reason | Required, min 10 chars, max 1000 chars |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "REOPENED",
    "reopenCount": 1,
    "reopenedAt": "2026-11-20T14:30:00.000Z"
  }
}
```

---

### POST /cases/:id/escalate

Escalate case to GRO.

**Request:**
```json
{
  "reasonCode": "NEED_AUTHORITY",
  "reasonText": "Customer requesting full waiver which needs GRO approval.",
  "notes": "Customer has been with BNF for 5 years with good repayment history."
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| reasonCode | Required, enum: `CUSTOMER_DISSATISFIED`, `NEED_AUTHORITY`, `COMPLEX_ISSUE`, `POLICY_EXCEPTION`, `FINANCIAL_ACTION`, `OTHER` |
| reasonText | Required, min 10 chars, max 1000 chars |
| notes | Optional, max 2000 chars |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "ESCALATED",
    "escalatedAt": "2026-11-20T14:30:00.000Z",
    "assignedQueue": {
      "id": "gro-queue-uuid",
      "name": "GRO Queue"
    }
  }
}
```

---

### POST /cases/:id/de-escalate

Send escalated case back to staff (GRO only).

**Request:**
```json
{
  "assignTo": "user-uuid",
  "guidance": "Approve waiver up to Rs 500. Communicate to customer and proceed with closure."
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| assignTo | Required, valid user UUID |
| guidance | Required, min 10 chars, max 2000 chars |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "IN_PROGRESS",
    "assignedTo": {
      "id": "user-uuid",
      "name": "Rahul Sharma"
    },
    "groGuidance": "Approve waiver up to Rs 500. Communicate to customer and proceed with closure."
  }
}
```

---

### POST /cases/:id/reassign

Reassign case to different agent/queue (GRO only).

**Request:**
```json
{
  "assignTo": "user-uuid",
  "queueId": "queue-uuid",
  "reason": "Agent on leave, reassigning to available team member"
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| assignTo | Optional, valid user UUID |
| queueId | Optional, valid queue UUID |
| reason | Required, min 10 chars, max 500 chars |

**Note:** At least one of `assignTo` or `queueId` required.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "assignedTo": {
      "id": "user-uuid",
      "name": "Priya Patel"
    },
    "assignedQueue": {
      "id": "queue-uuid",
      "name": "EMI Queue"
    },
    "reassignedAt": "2026-11-20T14:30:00.000Z"
  }
}
```

---

### POST /cases/:id/request-info

Request additional information from customer.

**Request:**
```json
{
  "infoRequested": "Please share your bank statement showing the duplicate debit transaction.",
  "notifyCustomer": true
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| infoRequested | Required, min 10 chars, max 2000 chars |
| notifyCustomer | Optional, boolean (default: true) |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "status": "AWAIT_CUSTOMER",
    "slaPaused": true,
    "message": "Information request sent to customer."
  }
}
```

---

### GET /cases/:id/history

Get case activity history.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "history-uuid-1",
      "action": "STATUS_CHANGE",
      "fromStatus": "ASSIGNED",
      "toStatus": "IN_PROGRESS",
      "changedBy": {
        "id": "user-uuid",
        "name": "Rahul Sharma"
      },
      "isSystem": false,
      "notes": null,
      "timestamp": "2026-11-18T11:05:00.000Z"
    },
    {
      "id": "history-uuid-2",
      "action": "ASSIGNMENT",
      "assignmentType": "PICK",
      "assignedTo": {
        "id": "user-uuid",
        "name": "Rahul Sharma"
      },
      "isSystem": false,
      "timestamp": "2026-11-18T11:05:00.000Z"
    },
    {
      "id": "history-uuid-3",
      "action": "CREATE",
      "isSystem": true,
      "notes": "Case created from WhatsApp conversation",
      "timestamp": "2026-11-18T10:30:00.000Z"
    }
  ]
}
```

---

### GET /cases/:id/sla

Get detailed SLA status for a case.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "caseId": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "slaRecords": [
      {
        "type": "ACKNOWLEDGEMENT",
        "startTime": "2026-11-18T10:30:00.000Z",
        "dueTime": "2026-11-18T11:30:00.000Z",
        "completedTime": "2026-11-18T10:32:00.000Z",
        "status": "MET",
        "slaMinutes": 60
      },
      {
        "type": "FIRST_RESPONSE",
        "startTime": "2026-11-18T10:30:00.000Z",
        "dueTime": "2026-11-18T14:30:00.000Z",
        "completedTime": "2026-11-18T11:10:00.000Z",
        "status": "MET",
        "slaMinutes": 240
      },
      {
        "type": "RESOLUTION",
        "startTime": "2026-11-18T10:30:00.000Z",
        "originalDueTime": "2026-11-21T10:30:00.000Z",
        "adjustedDueTime": "2026-11-21T10:30:00.000Z",
        "completedTime": null,
        "status": "PENDING",
        "state": "GREEN",
        "remainingMinutes": 1080,
        "totalPausedMinutes": 0,
        "isPaused": false,
        "slaMinutes": 4320
      },
      {
        "type": "REGULATORY",
        "startTime": "2026-11-18T10:30:00.000Z",
        "dueTime": "2026-12-18T10:30:00.000Z",
        "completedTime": null,
        "status": "PENDING",
        "state": "GREEN",
        "remainingMinutes": 40320,
        "slaMinutes": 43200
      }
    ],
    "pauseHistory": []
  }
}
```

---

## Conversation Domain

### GET /cases/:id/conversation

Get conversation history for a case.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| includeInternalNotes | boolean | false | Include internal notes |
| limit | int | 50 | Messages to return |
| before | string | - | Message ID for pagination |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "conversationId": "conv-uuid",
    "caseId": "550e8400-e29b-41d4-a716-446655440000",
    "customer": {
      "customerId": "CUST001234",
      "name": "Ramesh Kumar",
      "mobile": "+919876543210"
    },
    "channel": "WHATSAPP",
    "isAiHandling": false,
    "handledBy": {
      "id": "user-uuid",
      "name": "Rahul Sharma"
    },
    "messages": [
      {
        "id": "msg-uuid-1",
        "senderType": "CUSTOMER",
        "type": "TEXT",
        "content": "Hi, my EMI was deducted twice this month.",
        "timestamp": "2026-11-18T10:28:00.000Z"
      },
      {
        "id": "msg-uuid-2",
        "senderType": "AI",
        "type": "TEXT",
        "content": "I understand you're concerned about a duplicate EMI deduction. Let me help you with that. First, please verify your identity using OTP.",
        "timestamp": "2026-11-18T10:28:01.000Z"
      },
      {
        "id": "msg-uuid-3",
        "senderType": "AGENT",
        "senderId": "user-uuid",
        "senderName": "Rahul Sharma",
        "type": "TEXT",
        "content": "Hello Ramesh, I'm Rahul from BNF support. I can see the duplicate deduction in your account. I'm initiating the refund process.",
        "timestamp": "2026-11-18T11:10:00.000Z"
      }
    ],
    "hasMore": false
  }
}
```

---

### POST /cases/:id/conversation/note

Add internal note to conversation.

**Request:**
```json
{
  "content": "Verified duplicate debit from LMS. Amount: Rs 15,000. Transaction ID: TXN123456."
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| content | Required, min 5 chars, max 4000 chars |

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "msg-uuid",
    "senderType": "AGENT",
    "senderId": "user-uuid",
    "senderName": "Rahul Sharma",
    "type": "TEXT",
    "content": "Verified duplicate debit from LMS. Amount: Rs 15,000. Transaction ID: TXN123456.",
    "isInternalNote": true,
    "timestamp": "2026-11-20T14:30:00.000Z"
  }
}
```

---

## Queue Domain

### GET /queues

List all queues (with case counts).

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "queue-uuid-1",
      "code": "EMI_QUEUE",
      "name": "EMI Queue",
      "description": "EMI and payment related issues",
      "isGroQueue": false,
      "isActive": true,
      "stats": {
        "unassignedCount": 5,
        "inProgressCount": 12,
        "breachedCount": 1,
        "totalCount": 18
      }
    },
    {
      "id": "queue-uuid-2",
      "code": "GRO_QUEUE",
      "name": "GRO Queue",
      "description": "Escalated and sensitive cases",
      "isGroQueue": true,
      "isActive": true,
      "stats": {
        "unassignedCount": 2,
        "inProgressCount": 3,
        "breachedCount": 0,
        "totalCount": 5
      }
    }
  ]
}
```

---

### GET /queues/:id/cases

Get cases in a specific queue.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| status | string | Filter: `unassigned`, `assigned`, `all` |
| page | int | Page number |
| pageSize | int | Items per page |

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "case-uuid",
      "caseNumber": "BNF-2026-00042",
      "customer": {
        "name": "Ramesh Kumar"
      },
      "category": {
        "name": "Duplicate EMI"
      },
      "priority": "HIGH",
      "status": "ASSIGNED",
      "assignedTo": null,
      "sla": {
        "state": "GREEN",
        "remainingHours": 18
      },
      "createdAt": "2026-11-18T10:30:00.000Z"
    }
  ],
  "pagination": { ... }
}
```

---

### GET /queues/my

Get queues assigned to current user.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "queue-uuid-1",
      "code": "EMI_QUEUE",
      "name": "EMI Queue",
      "myStats": {
        "assignedToMe": 3,
        "inProgressByMe": 2
      },
      "queueStats": {
        "unassignedCount": 5
      }
    }
  ]
}
```

---

## User Domain

### GET /users

List users with filtering.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| role | string | Filter by role |
| status | string | Filter by status |
| queueId | uuid | Filter by queue membership |
| search | string | Search name, email, employeeId |

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "user-uuid",
      "employeeId": "EMP001",
      "email": "rahul@bnf.com",
      "firstName": "Rahul",
      "lastName": "Sharma",
      "role": "AGENT",
      "status": "ACTIVE",
      "queues": [
        {
          "id": "queue-uuid",
          "name": "EMI Queue"
        }
      ],
      "stats": {
        "activeCases": 5,
        "resolvedToday": 3
      },
      "lastLoginAt": "2026-11-20T09:00:00.000Z"
    }
  ],
  "pagination": { ... }
}
```

---

### POST /users

Create new staff user.

**Request:**
```json
{
  "employeeId": "EMP042",
  "email": "newuser@bnf.com",
  "firstName": "Amit",
  "lastName": "Patel",
  "mobile": "+919876543210",
  "role": "AGENT",
  "queueIds": ["queue-uuid-1", "queue-uuid-2"]
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| employeeId | Required, unique, max 50 chars |
| email | Required, unique, valid email |
| firstName | Required, max 100 chars |
| lastName | Required, max 100 chars |
| mobile | Optional, E.164 format |
| role | Required, enum |
| queueIds | Optional, array of valid UUIDs |

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "new-user-uuid",
    "employeeId": "EMP042",
    "email": "newuser@bnf.com",
    "firstName": "Amit",
    "lastName": "Patel",
    "role": "AGENT",
    "status": "ACTIVE",
    "temporaryPassword": "TempP@ss123"
  }
}
```

**Note:** Temporary password sent to user's email.

---

### PATCH /users/:id

Update user details.

**Request:**
```json
{
  "firstName": "Amit",
  "lastName": "Kumar Patel",
  "role": "SUPERVISOR",
  "status": "ACTIVE"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "user-uuid",
    "employeeId": "EMP042",
    "email": "newuser@bnf.com",
    "firstName": "Amit",
    "lastName": "Kumar Patel",
    "role": "SUPERVISOR",
    "status": "ACTIVE",
    "updatedAt": "2026-11-20T14:30:00.000Z"
  }
}
```

---

### DELETE /users/:id

Deactivate user (soft delete).

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "user-uuid",
    "status": "INACTIVE",
    "deactivatedAt": "2026-11-20T14:30:00.000Z"
  }
}
```

---

### POST /users/:id/queues

Assign user to queues.

**Request:**
```json
{
  "queueIds": ["queue-uuid-1", "queue-uuid-2"],
  "replace": true
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| queueIds | Required, array of valid UUIDs |
| replace | Optional, boolean (default: false). If true, replaces all assignments. |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "userId": "user-uuid",
    "queues": [
      {
        "id": "queue-uuid-1",
        "name": "EMI Queue"
      },
      {
        "id": "queue-uuid-2",
        "name": "Loan Queue"
      }
    ]
  }
}
```

---

## Notification Domain

### GET /notifications

Get notifications for current user.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| isRead | boolean | Filter by read status |
| type | string | Filter by notification type |
| limit | int | Number to return (default: 20) |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "notif-uuid-1",
        "type": "SLA_BREACH",
        "title": "SLA Breached",
        "message": "Case BNF-2026-00042 has breached resolution SLA",
        "priority": "CRITICAL",
        "caseId": "case-uuid",
        "caseNumber": "BNF-2026-00042",
        "isRead": false,
        "createdAt": "2026-11-20T14:30:00.000Z"
      },
      {
        "id": "notif-uuid-2",
        "type": "ASSIGNMENT",
        "title": "New Case Assigned",
        "message": "Case BNF-2026-00043 has been assigned to your queue",
        "priority": "MEDIUM",
        "caseId": "case-uuid-2",
        "caseNumber": "BNF-2026-00043",
        "isRead": true,
        "readAt": "2026-11-20T14:00:00.000Z",
        "createdAt": "2026-11-20T13:30:00.000Z"
      }
    ],
    "unreadCount": 5
  }
}
```

---

### POST /notifications/:id/read

Mark notification as read.

**Request:** Empty body

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "notif-uuid",
    "isRead": true,
    "readAt": "2026-11-20T14:30:00.000Z"
  }
}
```

---

### POST /notifications/read-all

Mark all notifications as read.

**Request:** Empty body

**Response (200):**
```json
{
  "success": true,
  "data": {
    "markedCount": 5
  }
}
```

---

## Report Domain

### GET /reports/dashboard

Get dashboard statistics.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| fromDate | date | Start date |
| toDate | date | End date |
| queueId | uuid | Filter by queue |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "period": {
      "from": "2026-11-01",
      "to": "2026-11-20"
    },
    "summary": {
      "totalCases": 450,
      "openCases": 85,
      "resolvedCases": 320,
      "closedCases": 300,
      "escalatedCases": 25,
      "avgResolutionTimeHours": 48.5
    },
    "slaMetrics": {
      "ackSlaMetRate": 99.2,
      "responseSlaMetRate": 95.5,
      "resolutionSlaMetRate": 88.3
    },
    "byStatus": [
      { "status": "NEW", "count": 5 },
      { "status": "IN_PROGRESS", "count": 45 },
      { "status": "ESCALATED", "count": 15 },
      { "status": "RESOLVED", "count": 20 }
    ],
    "byPriority": [
      { "priority": "CRITICAL", "count": 10 },
      { "priority": "HIGH", "count": 35 },
      { "priority": "MEDIUM", "count": 30 },
      { "priority": "LOW", "count": 10 }
    ],
    "trend": [
      { "date": "2026-11-18", "created": 25, "resolved": 22 },
      { "date": "2026-11-19", "created": 30, "resolved": 28 },
      { "date": "2026-11-20", "created": 18, "resolved": 15 }
    ]
  }
}
```

---

### GET /reports/sla

Get SLA performance report.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "period": {
      "from": "2026-11-01",
      "to": "2026-11-20"
    },
    "overall": {
      "totalCases": 450,
      "ackSlaMet": 447,
      "ackSlaBreached": 3,
      "responseSlaMet": 430,
      "responseSlaBreached": 20,
      "resolutionSlaMet": 398,
      "resolutionSlaBreached": 52
    },
    "byCategory": [
      {
        "categoryName": "Duplicate EMI",
        "totalCases": 120,
        "resolutionSlaMetRate": 92.5,
        "avgResolutionHours": 36.2
      }
    ],
    "breachedCases": [
      {
        "caseNumber": "BNF-2026-00042",
        "category": "Duplicate EMI",
        "breachedBy": "4 hours",
        "assignedTo": "Rahul Sharma"
      }
    ]
  }
}
```

---

### POST /reports/export

Export report data.

**Request:**
```json
{
  "reportType": "cases",
  "format": "xlsx",
  "filters": {
    "fromDate": "2026-11-01",
    "toDate": "2026-11-20",
    "status": ["RESOLVED", "CLOSED"]
  },
  "columns": ["caseNumber", "customerName", "category", "status", "resolvedAt"]
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "exportId": "export-uuid",
    "status": "PROCESSING",
    "estimatedTime": 30
  }
}
```

**Note:** Download URL sent via WebSocket or polling GET /reports/export/:id

---

## Admin Domain

### GET /admin/categories

List all categories (hierarchical).

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "cat-uuid-1",
      "code": "EMI_DEBIT",
      "name": "EMI Debit",
      "description": "EMI debit related issues",
      "isSensitive": false,
      "defaultQueue": {
        "id": "queue-uuid",
        "name": "EMI Queue"
      },
      "subcategories": [
        {
          "id": "subcat-uuid-1",
          "code": "EMI_DUPLICATE_DEBIT",
          "name": "Duplicate Debit",
          "isSensitive": false
        },
        {
          "id": "subcat-uuid-2",
          "code": "EMI_WRONG_AMOUNT",
          "name": "Wrong Amount",
          "isSensitive": false
        }
      ],
      "isActive": true
    },
    {
      "id": "cat-uuid-sensitive",
      "code": "HARASSMENT",
      "name": "Harassment",
      "isSensitive": true,
      "defaultQueue": {
        "id": "gro-queue-uuid",
        "name": "GRO Queue"
      },
      "subcategories": [],
      "isActive": true
    }
  ]
}
```

---

### POST /admin/categories

Create new category.

**Request:**
```json
{
  "parentId": null,
  "code": "LOAN_DISBURSEMENT",
  "name": "Loan Disbursement",
  "description": "Issues related to loan disbursement",
  "defaultQueueId": "queue-uuid",
  "isSensitive": false,
  "defaultPriority": "MEDIUM"
}
```

**Validation:**
| Field | Rules |
|-------|-------|
| parentId | Optional, valid category UUID |
| code | Required, unique, uppercase with underscores |
| name | Required, max 100 chars |
| description | Optional, max 500 chars |
| defaultQueueId | Required, valid queue UUID |
| isSensitive | Optional, boolean (default: false) |
| defaultPriority | Optional, enum (default: MEDIUM) |

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "new-cat-uuid",
    "code": "LOAN_DISBURSEMENT",
    "name": "Loan Disbursement",
    "isActive": true,
    "createdAt": "2026-11-20T14:30:00.000Z"
  }
}
```

---

### GET /admin/sla-config

List SLA configurations.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "sla-uuid",
      "category": {
        "id": "cat-uuid",
        "code": "EMI_DUPLICATE_DEBIT",
        "name": "Duplicate Debit"
      },
      "priority": "HIGH",
      "ackSlaMinutes": 60,
      "responseSlaMinutes": 240,
      "resolutionSlaMinutes": 4320,
      "regulatorySlaMinutes": 43200,
      "useBusinessHours": true,
      "isActive": true
    }
  ]
}
```

---

### PATCH /admin/sla-config/:id

Update SLA configuration.

**Request:**
```json
{
  "ackSlaMinutes": 30,
  "responseSlaMinutes": 120,
  "resolutionSlaMinutes": 2880
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "sla-uuid",
    "ackSlaMinutes": 30,
    "responseSlaMinutes": 120,
    "resolutionSlaMinutes": 2880,
    "updatedAt": "2026-11-20T14:30:00.000Z"
  }
}
```

**Note:** Changes apply only to new cases.

---

### GET /admin/audit-logs

Get audit logs with filtering.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| userId | uuid | Filter by user |
| action | string | Filter by action type |
| entityType | string | Filter by entity (CASE, USER, etc.) |
| entityId | uuid | Filter by specific entity |
| fromDate | datetime | Logs after |
| toDate | datetime | Logs before |

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "audit-uuid",
      "user": {
        "id": "user-uuid",
        "name": "Rahul Sharma",
        "role": "AGENT"
      },
      "action": "STATUS_CHANGE",
      "entityType": "CASE",
      "entityId": "case-uuid",
      "description": "Changed case status from IN_PROGRESS to RESOLVED",
      "oldValues": { "status": "IN_PROGRESS" },
      "newValues": { "status": "RESOLVED" },
      "ipAddress": "192.168.1.100",
      "createdAt": "2026-11-20T14:30:00.000Z"
    }
  ],
  "pagination": { ... }
}
```

---

# WebSocket Events

## Connection

### Authentication

```javascript
// Client connects with JWT token
const socket = io('wss://api.bnfhelpdesk.com', {
  auth: {
    token: 'eyJhbGciOiJSUzI1NiIs...'
  }
});
```

### Connection Events

```javascript
// Server emits on successful connection
socket.on('connect', () => {
  console.log('Connected to WebSocket');
});

// Server emits on auth failure
socket.on('connect_error', (error) => {
  console.error('Connection failed:', error.message);
});
```

---

## Client-to-Server Events

### message:send

Send message to customer.

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000",
  "content": "Hello, I'm reviewing your complaint now.",
  "type": "TEXT"
}
```

**Acknowledgment:**
```json
{
  "success": true,
  "messageId": "msg-uuid",
  "timestamp": "2026-11-20T14:30:00.000Z"
}
```

---

### typing:start

Indicate agent started typing.

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

### typing:stop

Indicate agent stopped typing.

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

### notification:markRead

Mark notification as read.

**Payload:**
```json
{
  "notificationId": "notif-uuid"
}
```

---

### room:join

Join a case room for real-time updates.

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

### room:leave

Leave a case room.

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

## Server-to-Client Events

### message:receive

New message received (customer or other agent).

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000",
  "caseNumber": "BNF-2026-00042",
  "message": {
    "id": "msg-uuid",
    "senderType": "CUSTOMER",
    "type": "TEXT",
    "content": "Thank you for looking into this.",
    "timestamp": "2026-11-20T14:30:00.000Z"
  }
}
```

---

### case:statusChanged

Case status updated.

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000",
  "caseNumber": "BNF-2026-00042",
  "fromStatus": "IN_PROGRESS",
  "toStatus": "RESOLVED",
  "changedBy": {
    "id": "user-uuid",
    "name": "Rahul Sharma"
  },
  "timestamp": "2026-11-20T14:30:00.000Z"
}
```

---

### case:assigned

Case assigned to user or queue.

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000",
  "caseNumber": "BNF-2026-00042",
  "assignedTo": {
    "id": "user-uuid",
    "name": "Rahul Sharma"
  },
  "queue": {
    "id": "queue-uuid",
    "name": "EMI Queue"
  },
  "timestamp": "2026-11-20T14:30:00.000Z"
}
```

---

### case:newMessage

New message on a case (broadcast to case room).

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000",
  "caseNumber": "BNF-2026-00042",
  "message": {
    "id": "msg-uuid",
    "senderType": "AGENT",
    "senderId": "user-uuid",
    "senderName": "Rahul Sharma",
    "type": "TEXT",
    "content": "I've initiated the refund process.",
    "timestamp": "2026-11-20T14:30:00.000Z"
  }
}
```

---

### queue:caseAdded

New case added to queue.

**Payload:**
```json
{
  "queueId": "queue-uuid",
  "queueName": "EMI Queue",
  "case": {
    "id": "case-uuid",
    "caseNumber": "BNF-2026-00043",
    "customerName": "Suresh Patel",
    "category": "Duplicate EMI",
    "priority": "HIGH",
    "slaState": "GREEN"
  },
  "timestamp": "2026-11-20T14:30:00.000Z"
}
```

---

### queue:statsUpdated

Queue statistics changed.

**Payload:**
```json
{
  "queueId": "queue-uuid",
  "stats": {
    "unassignedCount": 6,
    "inProgressCount": 12,
    "breachedCount": 1
  },
  "timestamp": "2026-11-20T14:30:00.000Z"
}
```

---

### notification:new

New in-app notification.

**Payload:**
```json
{
  "notification": {
    "id": "notif-uuid",
    "type": "SLA_WARNING",
    "title": "SLA At Risk",
    "message": "Case BNF-2026-00042 is at 75% SLA",
    "priority": "HIGH",
    "caseId": "case-uuid",
    "caseNumber": "BNF-2026-00042",
    "createdAt": "2026-11-20T14:30:00.000Z"
  },
  "unreadCount": 6
}
```

---

### sla:warning

SLA warning threshold reached.

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000",
  "caseNumber": "BNF-2026-00042",
  "slaType": "RESOLUTION",
  "threshold": 75,
  "dueTime": "2026-11-21T10:30:00.000Z",
  "remainingMinutes": 270,
  "timestamp": "2026-11-20T14:30:00.000Z"
}
```

---

### sla:breach

SLA breached.

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000",
  "caseNumber": "BNF-2026-00042",
  "slaType": "RESOLUTION",
  "dueTime": "2026-11-21T10:30:00.000Z",
  "breachedAt": "2026-11-21T10:30:01.000Z",
  "breachedByMinutes": 1,
  "timestamp": "2026-11-21T10:30:01.000Z"
}
```

---

### typing:indicator

Typing indicator from customer or agent.

**Payload:**
```json
{
  "caseId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "user-uuid",
  "userName": "Ramesh Kumar",
  "isTyping": true
}
```

---

# AI Service Endpoints (Internal)

Base URL: `/ai/v1` (internal network only)

---

### POST /ai/chat

Process customer message through AI.

**Request:**
```json
{
  "sessionId": "sess_abc123xyz",
  "message": "I want to check my EMI status",
  "context": {
    "customerId": "CUST001234",
    "isAuthenticated": true,
    "conversationHistory": [
      {
        "role": "user",
        "content": "Hi"
      },
      {
        "role": "assistant",
        "content": "Hello! How can I help you today?"
      }
    ]
  }
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "response": "Your next EMI of Rs 15,000 is due on 25th November 2026.",
    "intent": {
      "name": "EMI_STATUS",
      "confidence": 0.95
    },
    "toolsUsed": [
      {
        "tool": "get_emi_schedule",
        "input": { "customerId": "CUST001234" },
        "output": { "nextEmiDate": "2026-11-25", "amount": 15000 }
      }
    ],
    "suggestions": [
      "Pay EMI Now",
      "Download Statement"
    ],
    "requiresHandover": false,
    "handoverReason": null
  }
}
```

---

### POST /ai/classify

Classify complaint category.

**Request:**
```json
{
  "text": "My EMI was deducted twice from my account on 15th",
  "context": {
    "customerId": "CUST001234",
    "loanType": "MSME_LOAN"
  }
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "category": {
      "id": "cat-uuid",
      "code": "EMI_DUPLICATE_DEBIT",
      "name": "Duplicate Debit",
      "parentName": "EMI Debit"
    },
    "confidence": 0.92,
    "suggestedPriority": "HIGH",
    "isSensitive": false,
    "alternativeCategories": [
      {
        "code": "EMI_WRONG_AMOUNT",
        "name": "Wrong Amount",
        "confidence": 0.45
      }
    ]
  }
}
```

---

### GET /ai/knowledge/search

Search knowledge base.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| query | string | Search query |
| limit | int | Max results (default: 5) |
| category | string | Filter by category |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "id": "doc-uuid",
        "title": "EMI Deduction Process",
        "content": "EMI is auto-debited on the due date...",
        "relevanceScore": 0.89,
        "category": "EMI",
        "source": "FAQ"
      }
    ],
    "totalResults": 3
  }
}
```

---

## Summary

| Service | REST Endpoints | WebSocket Events |
|---------|---------------|------------------|
| Chat API | 10 | - |
| Backend API | 42 | 14 |
| AI Service | 4 | - |
| **Total** | **56** | **14** |

---

*Document Version: 1.0*  
*Last Updated: 2026-11-20*  
*Status: Complete*
