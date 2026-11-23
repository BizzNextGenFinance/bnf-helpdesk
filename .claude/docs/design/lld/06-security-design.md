# Low-Level Design: Security Design

## Overview

This document defines the comprehensive security specifications for BNF Helpdesk, covering authentication, authorization, data protection, API security, and compliance requirements.

**Security Principles:**
- Defense in depth (multiple security layers)
- Least privilege (minimal necessary access)
- Zero trust (verify everything)
- Secure by default (safe configurations out of the box)

**Compliance Context:**
- RBI Guidelines on Customer Grievance Redressal
- IT Act 2000 (India)
- Data Protection considerations (pending DPDP Act)

---

## 1. Authentication

### 1.1 Staff Authentication (JWT + RS256)

Staff users (Admin, GRO, Supervisor, Agent) authenticate via email/password with JWT tokens.

```
┌─────────┐         ┌──────────┐         ┌─────────┐         ┌───────┐
│  Staff  │         │ Backend  │         │  Redis  │         │  DB   │
│  User   │         │   API    │         │ (Tokens)│         │       │
└────┬────┘         └────┬─────┘         └────┬────┘         └───┬───┘
     │                   │                    │                  │
     │ POST /auth/login  │                    │                  │
     │ {email, password} │                    │                  │
     │──────────────────>│                    │                  │
     │                   │                    │    Find user     │
     │                   │────────────────────────────────────-->│
     │                   │                    │    User record   │
     │                   │<──────────────────────────────────────│
     │                   │                    │                  │
     │                   │ Verify password    │                  │
     │                   │ (bcrypt compare)   │                  │
     │                   │                    │                  │
     │                   │ Generate tokens    │                  │
     │                   │ (RS256 signing)    │                  │
     │                   │                    │                  │
     │                   │ Store refresh token│                  │
     │                   │───────────────────>│                  │
     │                   │                    │                  │
     │ {accessToken,     │                    │                  │
     │  refreshToken,    │                    │                  │
     │  expiresIn}       │                    │                  │
     │<──────────────────│                    │                  │
     │                   │                    │                  │
```

**Token Structure:**

```typescript
// Access Token Payload (JWT)
interface IAccessTokenPayload {
  sub: string;          // User ID (UUID)
  email: string;
  role: UserRole;       // ADMIN | GRO | SUPERVISOR | AGENT
  queueIds: string[];   // Assigned queue IDs
  iat: number;          // Issued at
  exp: number;          // Expiration
  jti: string;          // Token ID (for revocation)
}

// Token Configuration
const TOKEN_CONFIG = {
  accessToken: {
    algorithm: 'RS256',
    expiresIn: '15m',        // 15 minutes
    issuer: 'bnf-helpdesk',
    audience: 'bnf-helpdesk-api',
  },
  refreshToken: {
    expiresIn: '7d',         // 7 days
    length: 64,              // bytes (crypto random)
  },
};
```

**Key Management:**
- RS256 (asymmetric) for JWT signing
- Private key: Signs tokens (Backend API only)
- Public key: Verifies tokens (all services)
- Keys stored in AWS Secrets Manager
- Key rotation: Every 90 days (overlap period for validation)

### 1.2 Customer Authentication (OTP)

Customers authenticate via mobile OTP (no passwords stored).

```
┌──────────┐       ┌──────────┐       ┌───────┐       ┌─────────┐       ┌─────────┐
│ Customer │       │ Chat API │       │ Redis │       │ Synoriq │       │SMS Gate │
└────┬─────┘       └────┬─────┘       └───┬───┘       └────┬────┘       └────┬────┘
     │                  │                 │                │                 │
     │ Request OTP      │                 │                │                 │
     │ {phone}          │                 │                │                 │
     │─────────────────>│                 │                │                 │
     │                  │                 │                │                 │
     │                  │ Check rate limit│                │                 │
     │                  │────────────────>│                │                 │
     │                  │                 │                │                 │
     │                  │ Verify customer │                │                 │
     │                  │────────────────────────────────->│                 │
     │                  │                 │   Customer OK  │                 │
     │                  │<─────────────────────────────────│                 │
     │                  │                 │                │                 │
     │                  │ Generate OTP    │                │                 │
     │                  │ (6-digit)       │                │                 │
     │                  │                 │                │                 │
     │                  │ Store OTP+hash  │                │                 │
     │                  │────────────────>│                │                 │
     │                  │                 │                │                 │
     │                  │ Send OTP via SMS│                │                 │
     │                  │───────────────────────────────────────────────────>│
     │                  │                 │                │                 │
     │ OTP sent         │                 │                │                 │
     │<─────────────────│                 │                │                 │
     │                  │                 │                │                 │
     │ Verify OTP       │                 │                │                 │
     │ {phone, otp}     │                 │                │                 │
     │─────────────────>│                 │                │                 │
     │                  │ Verify OTP hash │                │                 │
     │                  │────────────────>│                │                 │
     │                  │                 │                │                 │
     │                  │ Issue session   │                │                 │
     │                  │────────────────>│                │                 │
     │                  │                 │                │                 │
     │ {sessionToken,   │                 │                │                 │
     │  customer}       │                 │                │                 │
     │<─────────────────│                 │                │                 │
```

**OTP Configuration:**

```typescript
const OTP_CONFIG = {
  length: 6,                    // 6 digits
  ttl: 300,                     // 5 minutes validity
  maxAttempts: 3,               // Max wrong attempts
  cooldownMinutes: 15,          // After max attempts
  requestLimit: 5,              // Max OTP requests per hour
  hashAlgorithm: 'sha256',      // OTP stored as hash in Redis
};
```

**OTP Storage (Redis):**
```
Key: otp:{phone}
Value: {
  hash: "sha256_hash_of_otp",
  attempts: 0,
  createdAt: timestamp
}
TTL: 300 seconds
```

### 1.3 Token Refresh Flow

```
┌─────────┐         ┌──────────┐         ┌─────────┐
│  Client │         │ Backend  │         │  Redis  │
└────┬────┘         └────┬─────┘         └────┬────┘
     │                   │                    │
     │ POST /auth/refresh│                    │
     │ {refreshToken}    │                    │
     │──────────────────>│                    │
     │                   │                    │
     │                   │ Lookup token       │
     │                   │───────────────────>│
     │                   │                    │
     │                   │ Token valid?       │
     │                   │<───────────────────│
     │                   │                    │
     │                   │ Delete old token   │
     │                   │───────────────────>│
     │                   │                    │
     │                   │ Store new refresh  │
     │                   │───────────────────>│
     │                   │                    │
     │ {accessToken,     │                    │
     │  refreshToken}    │                    │
     │<──────────────────│                    │
```

**Refresh Token Storage (Redis):**
```
Key: refresh:{tokenHash}
Value: {
  userId: "uuid",
  userAgent: "browser info",
  ip: "client ip",
  createdAt: timestamp
}
TTL: 7 days
```

### 1.4 Session Invalidation

Tokens are invalidated on:
- Explicit logout (user-initiated)
- Password change (all sessions)
- Account deactivation (admin action)
- Security concern (admin force-logout)

```typescript
// Logout current session
DELETE /auth/logout
→ Delete refresh token from Redis

// Logout all sessions (password change)
DELETE /auth/logout-all
→ Delete all refresh tokens for user
→ Add user to token blacklist (short TTL = access token TTL)
```

---

## 2. Authorization (RBAC)

### 2.1 Role Definitions

| Role | Description | User Count (Typical) |
|------|-------------|---------------------|
| **ADMIN** | System configuration, user management | 1-2 |
| **GRO** | Grievance Redressal Officer, handles escalations | 1-2 |
| **SUPERVISOR** | Team lead, monitors SLA, approves resolutions | 3-5 |
| **AGENT** | Frontline support, handles cases | 10-50 |
| **CUSTOMER** | External, authenticated via OTP | N/A (external) |

### 2.2 Permission Matrix

#### Case Permissions

| Permission | Admin | GRO | Supervisor | Agent |
|------------|:-----:|:---:|:----------:|:-----:|
| View all cases | ✓ | ✓ | Queue only | Queue only |
| View own cases | ✓ | ✓ | ✓ | ✓ |
| Create case (internal) | ✓ | ✓ | ✓ | ✓ |
| Pick case from queue | - | ✓ | ✓ | ✓ |
| Assign case to agent | ✓ | ✓ | ✓ | - |
| Update case details | ✓ | ✓ | Own/Queue | Own only |
| Change case status | ✓ | ✓ | Own/Queue | Own only |
| Resolve case | ✓ | ✓ | ✓ | ✓ |
| Resolve (approval required) | ✓ | ✓ | ✓ | Submit |
| Escalate case | ✓ | ✓ | ✓ | ✓ |
| De-escalate case | ✓ | ✓ | - | - |
| Approve withdrawal | ✓ | ✓ | ✓ | - |
| View case history | ✓ | ✓ | ✓ | Own only |

#### User Management Permissions

| Permission | Admin | GRO | Supervisor | Agent |
|------------|:-----:|:---:|:----------:|:-----:|
| View all users | ✓ | - | Queue members | - |
| Create user | ✓ | - | - | - |
| Update user | ✓ | - | - | - |
| Deactivate user | ✓ | - | - | - |
| Reset password | ✓ | - | - | - |
| Manage roles | ✓ | - | - | - |
| View own profile | ✓ | ✓ | ✓ | ✓ |
| Update own profile | ✓ | ✓ | ✓ | ✓ |

#### Queue Permissions

| Permission | Admin | GRO | Supervisor | Agent |
|------------|:-----:|:---:|:----------:|:-----:|
| View all queues | ✓ | ✓ | ✓ | ✓ |
| Create queue | ✓ | - | - | - |
| Update queue | ✓ | - | - | - |
| Delete queue | ✓ | - | - | - |
| Add queue member | ✓ | - | Own queue | - |
| Remove queue member | ✓ | - | Own queue | - |
| View queue cases | ✓ | ✓ | Own queue | Own queue |

#### Configuration Permissions

| Permission | Admin | GRO | Supervisor | Agent |
|------------|:-----:|:---:|:----------:|:-----:|
| Manage categories | ✓ | - | - | - |
| Manage SLA configs | ✓ | - | - | - |
| Manage templates | ✓ | - | - | - |
| Manage holidays | ✓ | - | - | - |
| System settings | ✓ | - | - | - |
| View audit logs | ✓ | ✓ | - | - |
| View dashboards | ✓ | ✓ | ✓ | Own stats |

#### SLA Permissions

| Permission | Admin | GRO | Supervisor | Agent |
|------------|:-----:|:---:|:----------:|:-----:|
| View SLA status | ✓ | ✓ | ✓ | Own cases |
| Pause internal SLA | ✓ | ✓ | ✓ | - |
| Resume SLA | ✓ | ✓ | ✓ | - |
| View SLA reports | ✓ | ✓ | ✓ | - |

### 2.3 Permission Codes

```typescript
enum Permission {
  // Cases
  CASE_VIEW_ALL = 'case:view:all',
  CASE_VIEW_QUEUE = 'case:view:queue',
  CASE_VIEW_OWN = 'case:view:own',
  CASE_CREATE = 'case:create',
  CASE_UPDATE_ANY = 'case:update:any',
  CASE_UPDATE_QUEUE = 'case:update:queue',
  CASE_UPDATE_OWN = 'case:update:own',
  CASE_PICK = 'case:pick',
  CASE_ASSIGN = 'case:assign',
  CASE_ESCALATE = 'case:escalate',
  CASE_DEESCALATE = 'case:deescalate',
  CASE_RESOLVE = 'case:resolve',
  CASE_APPROVE_RESOLUTION = 'case:approve:resolution',
  CASE_APPROVE_WITHDRAWAL = 'case:approve:withdrawal',
  
  // Users
  USER_VIEW_ALL = 'user:view:all',
  USER_VIEW_QUEUE = 'user:view:queue',
  USER_CREATE = 'user:create',
  USER_UPDATE = 'user:update',
  USER_DEACTIVATE = 'user:deactivate',
  USER_RESET_PASSWORD = 'user:reset-password',
  
  // Queues
  QUEUE_CREATE = 'queue:create',
  QUEUE_UPDATE = 'queue:update',
  QUEUE_DELETE = 'queue:delete',
  QUEUE_MANAGE_MEMBERS = 'queue:manage-members',
  
  // Configuration
  CONFIG_CATEGORIES = 'config:categories',
  CONFIG_SLA = 'config:sla',
  CONFIG_TEMPLATES = 'config:templates',
  CONFIG_HOLIDAYS = 'config:holidays',
  CONFIG_SYSTEM = 'config:system',
  
  // SLA
  SLA_PAUSE = 'sla:pause',
  SLA_RESUME = 'sla:resume',
  SLA_VIEW_REPORTS = 'sla:view-reports',
  
  // Audit
  AUDIT_VIEW = 'audit:view',
  
  // Dashboard
  DASHBOARD_VIEW_ALL = 'dashboard:view:all',
  DASHBOARD_VIEW_QUEUE = 'dashboard:view:queue',
  DASHBOARD_VIEW_OWN = 'dashboard:view:own',
}
```

### 2.4 Role → Permission Mapping

```typescript
const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  ADMIN: [
    // All permissions
    ...Object.values(Permission),
  ],
  
  GRO: [
    Permission.CASE_VIEW_ALL,
    Permission.CASE_CREATE,
    Permission.CASE_UPDATE_ANY,
    Permission.CASE_PICK,
    Permission.CASE_ASSIGN,
    Permission.CASE_ESCALATE,
    Permission.CASE_DEESCALATE,
    Permission.CASE_RESOLVE,
    Permission.CASE_APPROVE_RESOLUTION,
    Permission.CASE_APPROVE_WITHDRAWAL,
    Permission.SLA_PAUSE,
    Permission.SLA_RESUME,
    Permission.SLA_VIEW_REPORTS,
    Permission.AUDIT_VIEW,
    Permission.DASHBOARD_VIEW_ALL,
  ],
  
  SUPERVISOR: [
    Permission.CASE_VIEW_QUEUE,
    Permission.CASE_VIEW_OWN,
    Permission.CASE_CREATE,
    Permission.CASE_UPDATE_QUEUE,
    Permission.CASE_PICK,
    Permission.CASE_ASSIGN,
    Permission.CASE_ESCALATE,
    Permission.CASE_RESOLVE,
    Permission.CASE_APPROVE_RESOLUTION,
    Permission.CASE_APPROVE_WITHDRAWAL,
    Permission.USER_VIEW_QUEUE,
    Permission.QUEUE_MANAGE_MEMBERS,
    Permission.SLA_PAUSE,
    Permission.SLA_RESUME,
    Permission.SLA_VIEW_REPORTS,
    Permission.DASHBOARD_VIEW_QUEUE,
  ],
  
  AGENT: [
    Permission.CASE_VIEW_QUEUE,
    Permission.CASE_VIEW_OWN,
    Permission.CASE_CREATE,
    Permission.CASE_UPDATE_OWN,
    Permission.CASE_PICK,
    Permission.CASE_ESCALATE,
    Permission.CASE_RESOLVE,
    Permission.DASHBOARD_VIEW_OWN,
  ],
};
```

### 2.5 Resource-Level Authorization

Beyond role permissions, check resource ownership:

```typescript
interface IAuthorizationContext {
  user: {
    id: string;
    role: UserRole;
    queueIds: string[];
  };
  resource: {
    type: 'case' | 'conversation' | 'user' | 'queue';
    id: string;
    ownerId?: string;      // For cases: assignedTo
    queueId?: string;      // For cases: queueId
  };
  action: Permission;
}

// Authorization checks
function canAccessCase(ctx: IAuthorizationContext): boolean {
  const { user, resource } = ctx;
  
  // Admin/GRO: Access all
  if (['ADMIN', 'GRO'].includes(user.role)) return true;
  
  // Supervisor/Agent: Must be in same queue OR own the case
  if (resource.queueId && user.queueIds.includes(resource.queueId)) return true;
  if (resource.ownerId === user.id) return true;
  
  return false;
}
```

### 2.6 API Endpoint → Permission Mapping

| Endpoint | Method | Required Permission | Additional Check |
|----------|--------|---------------------|------------------|
| `/cases` | GET | CASE_VIEW_* | Filter by role |
| `/cases` | POST | CASE_CREATE | - |
| `/cases/:id` | GET | CASE_VIEW_* | Resource access |
| `/cases/:id` | PATCH | CASE_UPDATE_* | Resource access |
| `/cases/:id/pick` | POST | CASE_PICK | Queue membership |
| `/cases/:id/assign` | POST | CASE_ASSIGN | - |
| `/cases/:id/escalate` | POST | CASE_ESCALATE | Resource access |
| `/cases/:id/resolve` | POST | CASE_RESOLVE | Resource access |
| `/users` | GET | USER_VIEW_* | Filter by role |
| `/users` | POST | USER_CREATE | - |
| `/users/:id` | PATCH | USER_UPDATE | - |
| `/queues` | POST | QUEUE_CREATE | - |
| `/queues/:id/members` | POST | QUEUE_MANAGE_MEMBERS | Own queue (supervisor) |
| `/config/categories` | * | CONFIG_CATEGORIES | - |
| `/config/sla` | * | CONFIG_SLA | - |
| `/audit-logs` | GET | AUDIT_VIEW | - |

---

## 3. Data Security

### 3.1 Data Classification

| Classification | Description | Examples | Protection |
|----------------|-------------|----------|------------|
| **PII** | Personally Identifiable Information | Name, phone, email, address, Aadhaar | Encrypted, masked in logs, access audited |
| **Sensitive** | Business-sensitive data | Loan details, account numbers, case content | Encrypted at rest, TLS in transit |
| **Internal** | Operational data | Case status, SLA metrics, queue assignments | Standard protection |
| **Public** | Non-sensitive | FAQ content, category names | No special protection |

### 3.2 PII Fields by Table

| Table | PII Fields |
|-------|-----------|
| `users` | name, email, phone |
| `cases` | customer_name, customer_phone, customer_email, description |
| `messages` | content (may contain PII) |
| `conversations` | customer_phone |
| `audit_logs` | old_values, new_values (may contain PII) |
| `attachments` | original_filename |

### 3.3 Encryption at Rest

**AWS RDS (PostgreSQL):**
- Encryption: AES-256
- Key: AWS KMS (Customer Managed Key)
- Automatic encryption of storage, backups, snapshots, replicas

**AWS S3 (Attachments):**
- Encryption: SSE-S3 (AES-256) or SSE-KMS
- Bucket policy enforces encryption on upload

**Redis (ElastiCache):**
- Encryption at rest: Enabled
- Encryption in transit: TLS enabled

### 3.4 Encryption in Transit

All communication uses TLS 1.2+:

| Connection | Protocol | Certificate |
|------------|----------|-------------|
| Client → ALB | HTTPS (TLS 1.2+) | ACM managed |
| ALB → ECS | HTTPS | Self-signed or ACM |
| ECS → RDS | TLS | RDS CA certificate |
| ECS → Redis | TLS | ElastiCache certificate |
| ECS → External APIs | HTTPS | CA verified |

### 3.5 Field-Level Encryption (Optional Enhancement)

For highly sensitive fields, application-level encryption:

```typescript
// Fields to encrypt at application level (if required)
const ENCRYPTED_FIELDS = {
  cases: ['customer_phone'],  // Aadhaar if ever stored
};

// Using AWS KMS for envelope encryption
interface IEncryptedField {
  ciphertext: string;        // Base64 encoded
  dataKeyEncrypted: string;  // KMS-encrypted data key
  iv: string;                // Initialization vector
}
```

**Note:** For MVP, database-level encryption (RDS) is sufficient. Field-level encryption adds complexity and is recommended only if storing highly sensitive data like Aadhaar.

---

## 4. API Security

### 4.1 Rate Limiting Strategy

**Global Limits:**

| Tier | Rate | Window | Applies To |
|------|------|--------|------------|
| Anonymous | 20 req | 1 min | IP-based |
| Authenticated | 100 req | 1 min | User-based |
| Premium | 300 req | 1 min | Service accounts |

**Endpoint-Specific Limits:**

| Endpoint | Limit | Window | Reason |
|----------|-------|--------|--------|
| `POST /auth/login` | 5 | 15 min | Brute force prevention |
| `POST /auth/otp/request` | 5 | 1 hour | SMS cost, abuse prevention |
| `POST /auth/otp/verify` | 3 | 5 min | OTP brute force |
| `POST /chat/messages` | 30 | 1 min | Message flood |
| `POST /upload` | 10 | 1 min | Storage abuse |
| `GET /cases` | 60 | 1 min | Query load |

**Implementation:**
```typescript
// Redis-based sliding window rate limiter
const rateLimitConfig = {
  keyPrefix: 'ratelimit',
  points: 100,           // Requests allowed
  duration: 60,          // Per 60 seconds
  blockDuration: 60,     // Block for 60 seconds if exceeded
};

// Response headers
'X-RateLimit-Limit': '100',
'X-RateLimit-Remaining': '95',
'X-RateLimit-Reset': '1732113060',
'Retry-After': '60'  // Only when rate limited
```

**Use Cases & Rationale:**

Rate limiting acts as a "traffic police" for your API - controlling how many requests someone can make in a time period. Here's why each limit exists:

| Use Case | Problem Without Limit | Our Solution |
|----------|----------------------|--------------|
| **Login Attacks** | Hacker tries 1000 passwords per minute to guess credentials | 5 login attempts per 15 minutes per IP |
| **OTP Abuse** | Someone triggers 100 OTPs = huge SMS bill (₹50-100 per OTP) | 5 OTP requests per hour per phone number |
| **API Overload** | One user/bot sends 1000 requests/second, server crashes for everyone | 100 requests per minute per authenticated user |
| **Message Spam** | Bot floods chat with 500 messages, fills database, overwhelms AI | 30 messages per minute per session |
| **File Upload Abuse** | Attacker uploads 1000 large files, fills S3 storage (costly) | 10 uploads per minute per user |
| **Data Scraping** | Competitor scrapes all case data via repeated API calls | 60 case queries per minute per user |

**What happens when limit exceeded:**
- HTTP Status: `429 Too Many Requests`
- User sees: "Too many attempts. Try again in X minutes."
- Headers indicate when to retry (`Retry-After`)

**Simple Rule:** "If someone can abuse it by doing it too many times, put a rate limit on it."

### 4.2 Input Validation & Sanitization

**Validation Layers:**

1. **Schema Validation** (Joi/Zod)
   - Type checking
   - Required fields
   - Format validation (email, UUID, phone)
   - Length limits
   - Enum values

2. **Sanitization**
   - HTML encoding for text fields
   - SQL parameter binding (Sequelize handles)
   - Path traversal prevention for file names

3. **Content Validation**
   - File type verification (magic bytes, not just extension)
   - File size limits
   - Virus scanning (AWS integration)

```typescript
// Validation middleware pattern
const createCaseSchema = Joi.object({
  categoryId: Joi.string().uuid().required(),
  priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'CRITICAL').required(),
  description: Joi.string().min(10).max(4000).required(),
  customerPhone: Joi.string().pattern(/^[6-9]\d{9}$/).required(),
  customerEmail: Joi.string().email().optional(),
});
```

### 4.3 CORS Configuration

```typescript
const corsOptions = {
  origin: [
    'https://helpdesk.bnf.co.in',         // Production portal
    'https://www.bnf.co.in',              // Website (webchat widget)
    'https://staging-helpdesk.bnf.co.in', // Staging
  ],
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Request-ID',
    'X-Channel',
  ],
  exposedHeaders: [
    'X-RateLimit-Limit',
    'X-RateLimit-Remaining',
    'X-RateLimit-Reset',
  ],
  credentials: true,
  maxAge: 86400,  // 24 hours preflight cache
};
```

### 4.4 Request Validation Checklist

| Check | Implementation |
|-------|---------------|
| Content-Type | Must be `application/json` (except file upload) |
| Request size | Max 10MB (configurable) |
| JSON depth | Max 10 levels nested |
| Array length | Max 100 items |
| String length | Max 10,000 chars (field-specific limits) |
| Query params | Whitelist allowed params |
| UUID format | Validate all ID parameters |

---

## 5. Audit & Compliance

### 5.1 Audit Log Specification

**What Gets Logged:**

| Category | Events |
|----------|--------|
| **Authentication** | Login success/failure, logout, password change, OTP request/verify |
| **Authorization** | Permission denied attempts |
| **Case Lifecycle** | Create, status change, assign, escalate, resolve, close |
| **Data Access** | View case details, export data |
| **Data Modification** | Update case, update user, configuration changes |
| **Admin Actions** | User create/deactivate, role changes, system config |

**Audit Log Schema:**

```typescript
interface IAuditLog {
  id: string;
  timestamp: Date;
  
  // Actor
  actorType: 'STAFF' | 'CUSTOMER' | 'SYSTEM';
  actorId: string | null;
  actorRole: UserRole | null;
  actorIp: string;
  actorUserAgent: string;
  
  // Action
  action: AuditAction;
  resource: string;          // 'case', 'user', 'queue', etc.
  resourceId: string | null;
  
  // Details
  oldValues: Record<string, unknown> | null;  // PII masked
  newValues: Record<string, unknown> | null;  // PII masked
  metadata: Record<string, unknown> | null;
  
  // Request context
  requestId: string;
  sessionId: string | null;
}

enum AuditAction {
  // Auth
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILURE = 'LOGIN_FAILURE',
  LOGOUT = 'LOGOUT',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  OTP_REQUEST = 'OTP_REQUEST',
  OTP_VERIFY_SUCCESS = 'OTP_VERIFY_SUCCESS',
  OTP_VERIFY_FAILURE = 'OTP_VERIFY_FAILURE',
  
  // Case
  CASE_CREATE = 'CASE_CREATE',
  CASE_VIEW = 'CASE_VIEW',
  CASE_UPDATE = 'CASE_UPDATE',
  CASE_STATUS_CHANGE = 'CASE_STATUS_CHANGE',
  CASE_ASSIGN = 'CASE_ASSIGN',
  CASE_PICK = 'CASE_PICK',
  CASE_ESCALATE = 'CASE_ESCALATE',
  CASE_RESOLVE = 'CASE_RESOLVE',
  CASE_CLOSE = 'CASE_CLOSE',
  
  // User
  USER_CREATE = 'USER_CREATE',
  USER_UPDATE = 'USER_UPDATE',
  USER_DEACTIVATE = 'USER_DEACTIVATE',
  USER_ROLE_CHANGE = 'USER_ROLE_CHANGE',
  
  // Config
  CONFIG_UPDATE = 'CONFIG_UPDATE',
  
  // Security
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
}
```

### 5.2 PII Masking in Logs

```typescript
// Fields to mask in audit logs and application logs
const PII_FIELDS = [
  'password',
  'otp',
  'accessToken',
  'refreshToken',
  'customerPhone',
  'customerEmail',
  'phone',
  'email',
  'aadhaar',
];

// Masking function
function maskPII(value: string, field: string): string {
  if (field.includes('phone')) {
    return value.slice(0, 2) + '****' + value.slice(-2);  // 91****90
  }
  if (field.includes('email')) {
    const [local, domain] = value.split('@');
    return local[0] + '***@' + domain;  // j***@example.com
  }
  return '****';
}

// Example masked audit log
{
  "action": "CASE_CREATE",
  "actorId": "uuid",
  "newValues": {
    "customerPhone": "91****90",
    "customerEmail": "j***@gmail.com",
    "description": "[CONTENT_REDACTED]"
  }
}
```

### 5.3 Data Retention Policies

| Data Type | Retention | Reason |
|-----------|-----------|--------|
| Active cases | Indefinite | Business need |
| Closed cases | 8 years | RBI requirement (7 years + 1 buffer) |
| Audit logs | 8 years | Compliance |
| Chat messages | 8 years | Case context |
| Session/tokens | 30 days after expiry | Security |
| OTP attempts | 24 hours | Rate limiting |
| Application logs | 90 days | Debugging |
| Attachments | Same as case | Case evidence |

**Archival Strategy:**
- Cases closed > 2 years → Move to cold storage (S3 Glacier)
- Maintain searchable index in primary DB
- Restore on-demand for compliance requests

### 5.4 RBI Compliance Considerations

| Requirement | Implementation |
|-------------|----------------|
| Case acknowledgment within 24 hours | SLA tracking, auto-acknowledgment |
| Resolution within 30 days (T+30) | Regulatory SLA (never pauses) |
| Escalation path defined | L1 → L2 → L3 (GRO) escalation |
| Case tracking number | Auto-generated, yearly reset |
| Customer communication | SMS/Email at each status change |
| Audit trail | Complete case history maintained |
| Data retention | 7+ years for case records |

---

## 6. Security Headers & Best Practices

### 6.1 HTTP Security Headers

```typescript
// Helmet.js configuration
const securityHeaders = {
  // Prevent clickjacking
  frameguard: { action: 'deny' },
  
  // Prevent MIME sniffing
  noSniff: true,
  
  // XSS protection (legacy browsers)
  xssFilter: true,
  
  // HSTS (HTTPS only)
  hsts: {
    maxAge: 31536000,        // 1 year
    includeSubDomains: true,
    preload: true,
  },
  
  // Content Security Policy
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'wss://helpdesk.bnf.co.in'],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
    },
  },
  
  // Referrer policy
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  
  // Permissions policy
  permittedCrossDomainPolicies: { policy: 'none' },
};

// Additional headers
'X-Content-Type-Options': 'nosniff',
'X-Frame-Options': 'DENY',
'X-XSS-Protection': '1; mode=block',
'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
'Cache-Control': 'no-store, no-cache, must-revalidate',
'Pragma': 'no-cache',
```

### 6.2 Password Policy

```typescript
const PASSWORD_POLICY = {
  minLength: 12,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecial: true,
  specialCharacters: '!@#$%^&*()_+-=[]{}|;:,.<>?',
  
  // History
  preventReuse: 5,           // Cannot reuse last 5 passwords
  
  // Expiry
  maxAgeDays: 90,            // Force change every 90 days
  warningDays: 14,           // Warn 14 days before expiry
  
  // Lockout
  maxFailedAttempts: 5,
  lockoutMinutes: 30,
  
  // Hashing
  algorithm: 'bcrypt',
  saltRounds: 12,
};

// Password validation regex
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]).{12,128}$/;
```

### 6.3 Secret Management

**AWS Secrets Manager:**

| Secret | Rotation | Access |
|--------|----------|--------|
| JWT private key | 90 days | Backend API only |
| JWT public key | 90 days | All services |
| Database credentials | 30 days | Backend API, AI Service |
| Redis password | 30 days | All services |
| Synoriq API key | Manual | Backend API |
| WhatsApp API token | Manual | Chat API |
| SMS gateway credentials | Manual | Chat API |
| AWS access keys | Manual (prefer IAM roles) | N/A |

**Secret Access Pattern:**
```typescript
// Secrets cached in memory, refreshed periodically
const secretsManager = new SecretsManager();

async function getSecret(secretId: string): Promise<string> {
  // Check cache first
  const cached = secretsCache.get(secretId);
  if (cached && !isExpired(cached)) {
    return cached.value;
  }
  
  // Fetch from Secrets Manager
  const secret = await secretsManager.getSecretValue({ SecretId: secretId });
  secretsCache.set(secretId, { value: secret, fetchedAt: Date.now() });
  
  return secret;
}
```

### 6.4 Security Checklist

| Category | Check | Status |
|----------|-------|--------|
| **Authentication** | | |
| | JWT with RS256 | Required |
| | Refresh token rotation | Required |
| | Password hashing (bcrypt) | Required |
| | Account lockout | Required |
| | Session invalidation on password change | Required |
| **Authorization** | | |
| | RBAC implemented | Required |
| | Resource-level checks | Required |
| | Permission denied logging | Required |
| **Data** | | |
| | TLS 1.2+ everywhere | Required |
| | Database encryption at rest | Required |
| | PII masking in logs | Required |
| | Secrets in Secrets Manager | Required |
| **API** | | |
| | Rate limiting | Required |
| | Input validation | Required |
| | CORS configured | Required |
| | Security headers | Required |
| **Audit** | | |
| | Comprehensive audit logging | Required |
| | 8-year retention | Required |
| | Tamper-evident logs | Recommended |
| **Infrastructure** | | |
| | VPC isolation | Required |
| | Security groups | Required |
| | WAF | Recommended |
| | DDoS protection (Shield) | Recommended |

---

## 7. Security Incident Response

### 7.1 Security Events to Monitor

| Event | Severity | Alert | Response |
|-------|----------|-------|----------|
| Multiple login failures (>10/min) | High | PagerDuty | Block IP, investigate |
| JWT with invalid signature | High | Alert | Log, monitor |
| Permission denied spike | Medium | Alert | Investigate |
| Rate limit exceeded (persistent) | Medium | Alert | Block if malicious |
| Unusual data export | High | PagerDuty | Review, possibly suspend |
| Admin action outside hours | Medium | Alert | Verify with admin |
| New admin user created | High | Alert | Verify authorization |

### 7.2 Incident Response Steps

1. **Detect** - Automated monitoring and alerts
2. **Contain** - Block suspicious IP/user
3. **Investigate** - Review audit logs
4. **Remediate** - Fix vulnerability
5. **Recover** - Restore service
6. **Document** - Post-incident report

---

## Summary

| Security Domain | Key Controls |
|-----------------|--------------|
| Authentication | JWT/RS256, OTP, token rotation |
| Authorization | RBAC, resource-level checks |
| Data Protection | TLS, encryption at rest, PII masking |
| API Security | Rate limiting, validation, CORS |
| Audit | Comprehensive logging, 8-year retention |
| Compliance | RBI guidelines adherence |

---

*Document Version: 1.0*  
*Last Updated: 2026-11-21*  
*Status: Complete*
