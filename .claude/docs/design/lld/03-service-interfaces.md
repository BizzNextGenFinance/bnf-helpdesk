# Low-Level Design: Service Interfaces

## Overview

This document defines the service and repository interfaces for BNF Helpdesk, following Clean Architecture and Repository Pattern principles.

**Architecture Layers:**
```
┌─────────────────────────────────────────────────────────────────────┐
│                        PRESENTATION LAYER                           │
│                   (Controllers, WebSocket Handlers)                 │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        APPLICATION LAYER                            │
│                    (Services - Business Logic)                      │
│   ICaseService, IAuthService, ISlaService, INotificationService    │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         DOMAIN LAYER                                │
│              (Entities, Value Objects, Domain Events)               │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      INFRASTRUCTURE LAYER                           │
│                 (Repositories, External Services)                   │
│   ICaseRepository, IUserRepository, ISynoriqClient, IEmailService  │
└─────────────────────────────────────────────────────────────────────┘
```

**Design Principles:**
1. **Depend on Abstractions** - Services depend on interfaces, not concrete classes
2. **Single Responsibility** - Each service/repository has one clear purpose
3. **No Direct ORM in Services** - All data access through repositories
4. **DTOs at Boundaries** - Use DTOs for input/output, entities internally

---

## Common Types

### Base Types

```typescript
// Unique identifiers
type UUID = string;
type CaseNumber = string; // BNF-YYYY-NNNNN

// Pagination
interface PaginationParams {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

// Date range filter
interface DateRangeFilter {
  fromDate?: Date;
  toDate?: Date;
}

// Audit context
interface AuditContext {
  userId: UUID;
  userName: string;
  userRole: UserRole;
  ipAddress?: string;
  userAgent?: string;
}
```

### Enums

```typescript
enum UserRole {
  ADMIN = 'ADMIN',
  GRO = 'GRO',
  SUPERVISOR = 'SUPERVISOR',
  AGENT = 'AGENT'
}

enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED'
}

enum CaseStatus {
  NEW = 'NEW',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  AWAIT_CUSTOMER = 'AWAIT_CUSTOMER',
  AWAIT_INTERNAL = 'AWAIT_INTERNAL',
  AWAIT_EXTERNAL = 'AWAIT_EXTERNAL',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  ESCALATED = 'ESCALATED',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
  REOPENED = 'REOPENED',
  WITHDRAW_REQUESTED = 'WITHDRAW_REQUESTED',
  WITHDRAWN = 'WITHDRAWN'
}

enum CasePriority {
  CRITICAL = 'CRITICAL',
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW'
}

enum ChannelType {
  WHATSAPP = 'WHATSAPP',
  WEB_CHAT = 'WEB_CHAT',
  EMPLOYEE_PORTAL = 'EMPLOYEE_PORTAL'
}

enum SenderType {
  CUSTOMER = 'CUSTOMER',
  AGENT = 'AGENT',
  SYSTEM = 'SYSTEM',
  AI = 'AI'
}

enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  DOCUMENT = 'DOCUMENT',
  TEMPLATE = 'TEMPLATE'
  // AUDIO deferred to Release 3 (Voice AI/IVR)
}

enum SlaType {
  ACKNOWLEDGEMENT = 'ACKNOWLEDGEMENT',
  FIRST_RESPONSE = 'FIRST_RESPONSE',
  RESOLUTION = 'RESOLUTION',
  REGULATORY = 'REGULATORY'
}

enum SlaStatus {
  PENDING = 'PENDING',
  MET = 'MET',
  BREACHED = 'BREACHED'
}

enum SlaState {
  GREEN = 'GREEN',
  YELLOW = 'YELLOW',
  RED = 'RED'
}

enum NotificationChannel {
  EMAIL = 'EMAIL',
  WHATSAPP = 'WHATSAPP',
  SMS = 'SMS',
  IN_APP = 'IN_APP'
}

enum EscalationTrigger {
  MANUAL = 'MANUAL',
  SLA_BREACH = 'SLA_BREACH',
  SENSITIVE_CASE = 'SENSITIVE_CASE',
  REPEATED_REOPEN = 'REPEATED_REOPEN'
}

enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  STATUS_CHANGE = 'STATUS_CHANGE',
  ASSIGNMENT = 'ASSIGNMENT',
  ESCALATION = 'ESCALATION',
  DE_ESCALATION = 'DE_ESCALATION',
  RESOLVE = 'RESOLVE',
  CLOSE = 'CLOSE',
  REOPEN = 'REOPEN',
  WITHDRAW = 'WITHDRAW',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  PICK_CASE = 'PICK_CASE',
  MESSAGE_SENT = 'MESSAGE_SENT'
}
```

---

## Entity Interfaces

### User Entity

```typescript
interface User {
  id: UUID;
  employeeId: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  mobile?: string;
  role: UserRole;
  status: UserStatus;
  avatarUrl?: string;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}
```

### Case Entity

```typescript
interface Case {
  id: UUID;
  caseNumber: CaseNumber;
  
  // Customer
  customerId: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string;
  loanAccountNumber?: string;
  
  // Classification
  categoryId: UUID;
  priority: CasePriority;
  channel: ChannelType;
  
  // Status
  status: CaseStatus;
  
  // Assignment
  assignedQueueId?: UUID;
  assignedTo?: UUID;
  assignedAt?: Date;
  pickedAt?: Date;
  
  // Escalation
  isEscalated: boolean;
  isSensitive: boolean;
  escalationCount: number;
  escalatedAt?: Date;
  escalatedBy?: UUID;
  escalationReason?: string;
  
  // Resolution
  resolutionSummary?: string;
  resolutionAction?: string;
  resolvedAt?: Date;
  resolvedBy?: UUID;
  
  // Closure
  closedAt?: Date;
  closedBy?: UUID;
  closureReason?: string;
  
  // Reopen
  reopenCount: number;
  lastReopenedAt?: Date;
  
  // CSAT
  csatScore?: number;
  csatFeedback?: string;
  csatSubmittedAt?: Date;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}
```

### Conversation Entity

```typescript
interface Conversation {
  id: UUID;
  caseId?: UUID;
  sessionId: string;
  channel: ChannelType;
  
  // Customer
  customerId?: string;
  customerMobile: string;
  customerName?: string;
  
  // Authentication
  isAuthenticated: boolean;
  authenticatedAt?: Date;
  
  // Handling
  isAiHandling: boolean;
  aiHandoverAt?: Date;
  handoverReason?: string;
  handledBy?: UUID;
  
  // Status
  isActive: boolean;
  endedAt?: Date;
  lastMessageAt?: Date;
  
  createdAt: Date;
  updatedAt: Date;
}
```

### Message Entity

```typescript
interface Message {
  id: UUID;
  conversationId: UUID;
  
  // Sender
  senderType: SenderType;
  senderId?: UUID;
  
  // Content
  messageType: MessageType;
  content: string;
  
  // Media
  mediaUrl?: string;
  mediaMimeType?: string;
  mediaSizeBytes?: number;
  
  // Template
  templateId?: UUID;
  templateData?: Record<string, unknown>;
  
  // Flags
  isInternalNote: boolean;
  
  // Delivery
  isDelivered?: boolean;
  deliveredAt?: Date;
  isRead?: boolean;
  readAt?: Date;
  
  // External
  externalId?: string;
  
  createdAt: Date;
}
```

### SLA Record Entity

```typescript
interface CaseSlaRecord {
  id: UUID;
  caseId: UUID;
  slaType: SlaType;
  
  // Times
  startTime: Date;
  originalDueTime: Date;
  adjustedDueTime: Date;
  completedTime?: Date;
  
  // Status
  status: SlaStatus;
  state: SlaState;
  breachTime?: Date;
  
  // Pause
  totalPausedMinutes: number;
  isPaused: boolean;
  
  // Config snapshot
  slaMinutes: number;
  usedBusinessHours: boolean;
  
  createdAt: Date;
  updatedAt: Date;
}
```

---

## DTOs (Data Transfer Objects)

### Case DTOs

```typescript
// Input: Create case
interface CreateCaseDto {
  customerId: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string;
  loanAccountNumber?: string;
  categoryId: UUID;
  priority?: CasePriority;
  channel: ChannelType;
  description: string;
}

// Input: Update case
interface UpdateCaseDto {
  categoryId?: UUID;
  priority?: CasePriority;
  customerEmail?: string;
}

// Input: Resolve case
interface ResolveCaseDto {
  resolutionSummary: string;
  resolutionAction: string;
  requiresApproval?: boolean;
  notes?: string;
}

// Input: Escalate case
interface EscalateCaseDto {
  reasonCode: string;
  reasonText: string;
  notes?: string;
}

// Input: De-escalate case
interface DeEscalateCaseDto {
  assignTo: UUID;
  guidance: string;
}

// Input: Reassign case
interface ReassignCaseDto {
  assignTo?: UUID;
  queueId?: UUID;
  reason: string;
}

// Input: Request info
interface RequestInfoDto {
  infoRequested: string;
  notifyCustomer?: boolean;
}

// Output: Case summary (list view)
interface CaseSummaryDto {
  id: UUID;
  caseNumber: CaseNumber;
  customer: {
    customerId: string;
    name: string;
    mobile: string;
  };
  category: {
    id: UUID;
    name: string;
    subcategory?: string;
  };
  status: CaseStatus;
  priority: CasePriority;
  channel: ChannelType;
  assignedTo?: {
    id: UUID;
    name: string;
  };
  sla: {
    state: SlaState;
    remainingHours?: number;
    dueTime?: Date;
  };
  isEscalated: boolean;
  isSensitive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Output: Case detail (full view)
interface CaseDetailDto extends CaseSummaryDto {
  customerEmail?: string;
  loanAccountNumber?: string;
  queue?: {
    id: UUID;
    code: string;
    name: string;
  };
  assignedAt?: Date;
  pickedAt?: Date;
  slaDetails: {
    acknowledgement: SlaRecordDto;
    firstResponse: SlaRecordDto;
    resolution: SlaRecordDto;
    regulatory?: SlaRecordDto;
  };
  escalation: {
    isEscalated: boolean;
    escalationCount: number;
    escalatedAt?: Date;
    escalationReason?: string;
  };
  resolution?: {
    summary: string;
    action: string;
    resolvedAt: Date;
    resolvedBy: { id: UUID; name: string };
  };
  csat?: {
    score: number;
    feedback?: string;
    submittedAt: Date;
  };
  reopenCount: number;
  conversationId?: UUID;
}

// Filter: Case list
interface CaseFilterDto extends DateRangeFilter {
  status?: CaseStatus[];
  priority?: CasePriority[];
  categoryId?: UUID;
  assignedTo?: UUID;
  queueId?: UUID;
  isEscalated?: boolean;
  isSensitive?: boolean;
  search?: string;
}
```

### User DTOs

```typescript
// Input: Create user
interface CreateUserDto {
  employeeId: string;
  email: string;
  firstName: string;
  lastName: string;
  mobile?: string;
  role: UserRole;
  queueIds?: UUID[];
}

// Input: Update user
interface UpdateUserDto {
  firstName?: string;
  lastName?: string;
  mobile?: string;
  role?: UserRole;
  status?: UserStatus;
}

// Output: User summary
interface UserSummaryDto {
  id: UUID;
  employeeId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: UserStatus;
  queues: Array<{ id: UUID; name: string }>;
  stats?: {
    activeCases: number;
    resolvedToday: number;
  };
  lastLoginAt?: Date;
}

// Output: Current user (with permissions)
interface CurrentUserDto extends UserSummaryDto {
  permissions: string[];
}

// Filter: User list
interface UserFilterDto {
  role?: UserRole;
  status?: UserStatus;
  queueId?: UUID;
  search?: string;
}
```

### Conversation DTOs

```typescript
// Input: Send message
interface SendMessageDto {
  conversationId: UUID;
  content: string;
  messageType?: MessageType;
  isInternalNote?: boolean;
}

// Output: Message
interface MessageDto {
  id: UUID;
  senderType: SenderType;
  senderId?: UUID;
  senderName?: string;
  messageType: MessageType;
  content: string;
  isInternalNote: boolean;
  timestamp: Date;
  mediaUrl?: string;
}

// Output: Conversation
interface ConversationDto {
  id: UUID;
  caseId?: UUID;
  customer: {
    customerId?: string;
    name?: string;
    mobile: string;
  };
  channel: ChannelType;
  isAiHandling: boolean;
  handledBy?: {
    id: UUID;
    name: string;
  };
  messages: MessageDto[];
  hasMore: boolean;
}
```

### SLA DTOs

```typescript
// Output: SLA record
interface SlaRecordDto {
  type: SlaType;
  startTime: Date;
  dueTime: Date;
  adjustedDueTime?: Date;
  completedTime?: Date;
  status: SlaStatus;
  state: SlaState;
  remainingMinutes?: number;
  totalPausedMinutes: number;
  isPaused: boolean;
  slaMinutes: number;
}

// Output: Case SLA summary
interface CaseSlaDto {
  caseId: UUID;
  caseNumber: CaseNumber;
  slaRecords: SlaRecordDto[];
  pauseHistory: Array<{
    reason: string;
    pauseStart: Date;
    pauseEnd?: Date;
    pausedMinutes?: number;
  }>;
}
```

### Notification DTOs

```typescript
// Input: Send notification
interface SendNotificationDto {
  channel: NotificationChannel;
  recipientType: 'CUSTOMER' | 'STAFF';
  recipientId: string;
  recipientEmail?: string;
  recipientMobile?: string;
  templateCode: string;
  templateData: Record<string, unknown>;
  caseId?: UUID;
}

// Output: In-app notification
interface InAppNotificationDto {
  id: UUID;
  type: string;
  title: string;
  message: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  caseId?: UUID;
  caseNumber?: CaseNumber;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
}
```

### Queue DTOs

```typescript
// Output: Queue with stats
interface QueueDto {
  id: UUID;
  code: string;
  name: string;
  description?: string;
  isGroQueue: boolean;
  isActive: boolean;
  stats: {
    unassignedCount: number;
    inProgressCount: number;
    breachedCount: number;
    totalCount: number;
  };
}

// Output: User's queue
interface MyQueueDto {
  id: UUID;
  code: string;
  name: string;
  myStats: {
    assignedToMe: number;
    inProgressByMe: number;
  };
  queueStats: {
    unassignedCount: number;
  };
}
```

### Auth DTOs

```typescript
// Input: Staff login
interface LoginDto {
  email: string;
  password: string;
}

// Output: Login result
interface LoginResultDto {
  user: CurrentUserDto;
  accessToken: string;
  expiresIn: number;
}

// Input: OTP request
interface SendOtpDto {
  mobile: string;
  channel: ChannelType;
}

// Output: OTP sent
interface OtpSentDto {
  sessionId: string;
  expiresIn: number;
  maskedMobile: string;
}

// Input: Verify OTP
interface VerifyOtpDto {
  sessionId: string;
  otp: string;
}

// Output: OTP verified
interface OtpVerifiedDto {
  authenticated: boolean;
  customer: {
    customerId: string;
    name: string;
    mobile: string;
    email?: string;
    hasActiveLoan: boolean;
  };
  sessionToken: string;
}
```

### Report DTOs

```typescript
// Output: Dashboard stats
interface DashboardStatsDto {
  period: { from: Date; to: Date };
  summary: {
    totalCases: number;
    openCases: number;
    resolvedCases: number;
    closedCases: number;
    escalatedCases: number;
    avgResolutionTimeHours: number;
  };
  slaMetrics: {
    ackSlaMetRate: number;
    responseSlaMetRate: number;
    resolutionSlaMetRate: number;
  };
  byStatus: Array<{ status: CaseStatus; count: number }>;
  byPriority: Array<{ priority: CasePriority; count: number }>;
  trend: Array<{ date: string; created: number; resolved: number }>;
}
```

### Audit DTOs

```typescript
// Input: Create audit log
interface CreateAuditLogDto {
  action: AuditAction;
  entityType: string;
  entityId: UUID;
  description: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

// Output: Audit log entry
interface AuditLogDto {
  id: UUID;
  user?: {
    id: UUID;
    name: string;
    role: UserRole;
  };
  action: AuditAction;
  entityType: string;
  entityId: UUID;
  description: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: Date;
}

// Filter: Audit logs
interface AuditLogFilterDto extends DateRangeFilter {
  userId?: UUID;
  action?: AuditAction;
  entityType?: string;
  entityId?: UUID;
}
```

---

## Repository Interfaces

### Base Repository

```typescript
interface IBaseRepository<T, ID = UUID> {
  findById(id: ID): Promise<T | null>;
  findAll(options?: { includeDeleted?: boolean }): Promise<T[]>;
  create(entity: Partial<T>): Promise<T>;
  update(id: ID, entity: Partial<T>): Promise<T>;
  delete(id: ID): Promise<void>; // Soft delete
  hardDelete(id: ID): Promise<void>; // Permanent delete (use with caution)
}
```

---

### ICaseRepository

```typescript
interface ICaseRepository extends IBaseRepository<Case> {
  // Find operations
  findByCaseNumber(caseNumber: CaseNumber): Promise<Case | null>;
  findByCustomerId(customerId: string): Promise<Case[]>;
  findByCustomerMobile(mobile: string): Promise<Case[]>;
  
  // List with filters
  findWithFilters(
    filters: CaseFilterDto,
    pagination: PaginationParams
  ): Promise<PaginatedResult<Case>>;
  
  // Queue operations
  findByQueue(
    queueId: UUID,
    options?: { unassignedOnly?: boolean }
  ): Promise<Case[]>;
  
  findUnassignedByQueue(
    queueId: UUID,
    pagination: PaginationParams
  ): Promise<PaginatedResult<Case>>;
  
  // Agent operations
  findByAssignedUser(
    userId: UUID,
    statuses?: CaseStatus[]
  ): Promise<Case[]>;
  
  countByAssignedUser(
    userId: UUID,
    statuses?: CaseStatus[]
  ): Promise<number>;
  
  // Status operations
  findByStatus(statuses: CaseStatus[]): Promise<Case[]>;
  
  // Escalation operations
  findEscalated(): Promise<Case[]>;
  findSensitive(): Promise<Case[]>;
  
  // SLA operations
  findWithBreachedSla(): Promise<Case[]>;
  findWithAtRiskSla(thresholdPercent: number): Promise<Case[]>;
  
  // Statistics
  countByStatus(): Promise<Record<CaseStatus, number>>;
  countByPriority(): Promise<Record<CasePriority, number>>;
  countByCategory(categoryId: UUID): Promise<number>;
  
  // Case number generation
  generateCaseNumber(): Promise<CaseNumber>;
  
  // Bulk operations
  updateStatus(
    ids: UUID[],
    status: CaseStatus,
    auditContext: AuditContext
  ): Promise<void>;
}
```

**Implementation Notes:**
- `generateCaseNumber()` uses the `case_number_counters` table for yearly reset
- All write operations should emit domain events
- Soft delete sets `deleted_at`, doesn't remove record

---

### IUserRepository

```typescript
interface IUserRepository extends IBaseRepository<User> {
  // Find operations
  findByEmail(email: string): Promise<User | null>;
  findByEmployeeId(employeeId: string): Promise<User | null>;
  
  // List with filters
  findWithFilters(
    filters: UserFilterDto,
    pagination: PaginationParams
  ): Promise<PaginatedResult<User>>;
  
  // Role operations
  findByRole(role: UserRole): Promise<User[]>;
  findActiveByRole(role: UserRole): Promise<User[]>;
  
  // Queue membership
  findByQueue(queueId: UUID): Promise<User[]>;
  findQueuesByUser(userId: UUID): Promise<Queue[]>;
  
  // Authentication
  updateLastLogin(userId: UUID): Promise<void>;
  updatePassword(userId: UUID, passwordHash: string): Promise<void>;
  
  // Status
  activate(userId: UUID): Promise<void>;
  deactivate(userId: UUID): Promise<void>;
  suspend(userId: UUID): Promise<void>;
}
```

---

### IQueueRepository

```typescript
interface IQueueRepository extends IBaseRepository<Queue> {
  // Find operations
  findByCode(code: string): Promise<Queue | null>;
  findActive(): Promise<Queue[]>;
  findGroQueue(): Promise<Queue | null>;
  
  // Stats
  getQueueStats(queueId: UUID): Promise<{
    unassignedCount: number;
    inProgressCount: number;
    breachedCount: number;
    totalCount: number;
  }>;
  
  getAllQueuesWithStats(): Promise<Array<Queue & {
    stats: {
      unassignedCount: number;
      inProgressCount: number;
      breachedCount: number;
      totalCount: number;
    };
  }>>;
}

interface IQueueMemberRepository {
  // Membership operations
  addMember(queueId: UUID, userId: UUID, addedBy: UUID): Promise<void>;
  removeMember(queueId: UUID, userId: UUID, removedBy: UUID): Promise<void>;
  
  // Queries
  findMembersByQueue(queueId: UUID): Promise<User[]>;
  findQueuesByMember(userId: UUID): Promise<Queue[]>;
  
  isMember(queueId: UUID, userId: UUID): Promise<boolean>;
  
  // Bulk operations
  setMemberships(
    userId: UUID,
    queueIds: UUID[],
    addedBy: UUID
  ): Promise<void>;
}
```

---

### IConversationRepository

```typescript
interface IConversationRepository extends IBaseRepository<Conversation> {
  // Find operations
  findBySessionId(sessionId: string): Promise<Conversation | null>;
  findByCaseId(caseId: UUID): Promise<Conversation | null>;
  findByCustomerMobile(mobile: string): Promise<Conversation[]>;
  
  // Active conversations
  findActive(): Promise<Conversation[]>;
  findActiveByHandler(userId: UUID): Promise<Conversation[]>;
  
  // Session management
  findOrCreateBySession(
    sessionId: string,
    channel: ChannelType,
    customerMobile: string
  ): Promise<Conversation>;
  
  // Status updates
  markAuthenticated(
    conversationId: UUID,
    customerId: string,
    customerName: string
  ): Promise<void>;
  
  markHandoverToAgent(
    conversationId: UUID,
    agentId: UUID,
    reason: string
  ): Promise<void>;
  
  markEnded(conversationId: UUID): Promise<void>;
  
  // Link to case
  linkToCase(conversationId: UUID, caseId: UUID): Promise<void>;
}
```

---

### IMessageRepository

```typescript
interface IMessageRepository extends IBaseRepository<Message> {
  // Find operations
  findByConversation(
    conversationId: UUID,
    options?: {
      includeInternalNotes?: boolean;
      limit?: number;
      before?: UUID;
    }
  ): Promise<Message[]>;
  
  // Create message
  createMessage(
    conversationId: UUID,
    senderType: SenderType,
    content: string,
    options?: {
      senderId?: UUID;
      messageType?: MessageType;
      isInternalNote?: boolean;
      externalId?: string;
      templateId?: UUID;
      templateData?: Record<string, unknown>;
    }
  ): Promise<Message>;
  
  // Delivery tracking
  markDelivered(messageId: UUID): Promise<void>;
  markRead(messageId: UUID): Promise<void>;
  
  // Count
  countByConversation(conversationId: UUID): Promise<number>;
}
```

---

### ISlaRepository

```typescript
interface ICaseSlaRepository extends IBaseRepository<CaseSlaRecord> {
  // Find operations
  findByCaseId(caseId: UUID): Promise<CaseSlaRecord[]>;
  findByCaseAndType(caseId: UUID, slaType: SlaType): Promise<CaseSlaRecord | null>;
  
  // Create SLA records
  createSlaRecords(
    caseId: UUID,
    categoryId: UUID,
    priority: CasePriority
  ): Promise<CaseSlaRecord[]>;
  
  // Status updates
  markCompleted(caseId: UUID, slaType: SlaType): Promise<void>;
  markBreached(caseId: UUID, slaType: SlaType): Promise<void>;
  updateState(caseId: UUID, slaType: SlaType, state: SlaState): Promise<void>;
  
  // Pause operations
  pause(
    caseId: UUID,
    reason: string,
    pausedBy: UUID,
    excludeTypes?: SlaType[]
  ): Promise<void>;
  
  resume(caseId: UUID, resumedBy: UUID): Promise<void>;
  
  // Queries for monitoring
  findPending(): Promise<CaseSlaRecord[]>;
  findAtRisk(thresholdPercent: number): Promise<CaseSlaRecord[]>;
  findBreached(): Promise<CaseSlaRecord[]>;
  findDueBefore(dueTime: Date): Promise<CaseSlaRecord[]>;
}

interface ISlaConfigRepository extends IBaseRepository<SlaConfig> {
  findByCategoryAndPriority(
    categoryId: UUID,
    priority: CasePriority
  ): Promise<SlaConfig | null>;
  
  findByCategory(categoryId: UUID): Promise<SlaConfig[]>;
  findActive(): Promise<SlaConfig[]>;
}

interface ISlaPauseHistoryRepository {
  create(
    caseSlaId: UUID,
    reason: string,
    pausedBy: UUID
  ): Promise<SlaPauseHistory>;
  
  endPause(
    caseSlaId: UUID,
    resumedBy: UUID
  ): Promise<void>;
  
  findByCaseSla(caseSlaId: UUID): Promise<SlaPauseHistory[]>;
  findActivePause(caseSlaId: UUID): Promise<SlaPauseHistory | null>;
}
```

---

### INotificationRepository

```typescript
interface INotificationRepository extends IBaseRepository<Notification> {
  // Find operations
  findPending(): Promise<Notification[]>;
  findFailed(): Promise<Notification[]>;
  findByCase(caseId: UUID): Promise<Notification[]>;
  
  // Status updates
  markSent(notificationId: UUID, externalId?: string): Promise<void>;
  markDelivered(notificationId: UUID): Promise<void>;
  markFailed(notificationId: UUID, error: string): Promise<void>;
  
  // Retry
  incrementAttempt(notificationId: UUID): Promise<void>;
  findForRetry(maxAttempts: number): Promise<Notification[]>;
}

interface IInAppNotificationRepository extends IBaseRepository<InAppNotification> {
  // Find operations
  findByUser(
    userId: UUID,
    options?: { unreadOnly?: boolean; limit?: number }
  ): Promise<InAppNotification[]>;
  
  // Create
  createForUser(
    userId: UUID,
    type: string,
    title: string,
    message: string,
    options?: {
      priority?: string;
      caseId?: UUID;
      linkUrl?: string;
    }
  ): Promise<InAppNotification>;
  
  // Status updates
  markRead(notificationId: UUID): Promise<void>;
  markAllRead(userId: UUID): Promise<number>;
  
  // Count
  countUnread(userId: UUID): Promise<number>;
}

interface INotificationTemplateRepository extends IBaseRepository<NotificationTemplate> {
  findByCode(code: string): Promise<NotificationTemplate | null>;
  findByChannel(channel: NotificationChannel): Promise<NotificationTemplate[]>;
  findActive(): Promise<NotificationTemplate[]>;
}
```

---

### ICategoryRepository

```typescript
interface ICategoryRepository extends IBaseRepository<Category> {
  // Find operations
  findByCode(code: string): Promise<Category | null>;
  findByParentId(parentId: UUID | null): Promise<Category[]>;
  findActive(): Promise<Category[]>;
  findSensitive(): Promise<Category[]>;
  
  // Hierarchical
  findWithSubcategories(): Promise<Array<Category & { subcategories: Category[] }>>;
  findParent(categoryId: UUID): Promise<Category | null>;
  
  // Queue mapping
  getDefaultQueue(categoryId: UUID): Promise<Queue | null>;
}
```

---

### IAuditLogRepository

```typescript
interface IAuditLogRepository {
  // Create (no update/delete for audit logs)
  create(
    log: CreateAuditLogDto,
    context: AuditContext
  ): Promise<AuditLog>;
  
  // Find operations
  findById(id: UUID): Promise<AuditLog | null>;
  
  findWithFilters(
    filters: AuditLogFilterDto,
    pagination: PaginationParams
  ): Promise<PaginatedResult<AuditLog>>;
  
  findByEntity(
    entityType: string,
    entityId: UUID
  ): Promise<AuditLog[]>;
  
  findByUser(
    userId: UUID,
    pagination: PaginationParams
  ): Promise<PaginatedResult<AuditLog>>;
}
```

---

### IEscalationHistoryRepository

```typescript
interface IEscalationHistoryRepository {
  create(
    caseId: UUID,
    type: 'ESCALATION' | 'DE_ESCALATION',
    trigger: EscalationTrigger,
    fromUserId: UUID | null,
    toUserId: UUID,
    options?: {
      reasonCode?: string;
      reasonText?: string;
      guidance?: string;
    }
  ): Promise<EscalationHistory>;
  
  findByCase(caseId: UUID): Promise<EscalationHistory[]>;
  findLatestByCase(caseId: UUID): Promise<EscalationHistory | null>;
  
  markAcknowledged(historyId: UUID): Promise<void>;
}
```

---

### ICaseStatusHistoryRepository

```typescript
interface ICaseStatusHistoryRepository {
  create(
    caseId: UUID,
    fromStatus: CaseStatus | null,
    toStatus: CaseStatus,
    changedBy: UUID | null,
    options?: {
      isSystem?: boolean;
      reason?: string;
      notes?: string;
    }
  ): Promise<CaseStatusHistory>;
  
  findByCase(caseId: UUID): Promise<CaseStatusHistory[]>;
}
```

---

### ICaseAssignmentHistoryRepository

```typescript
interface ICaseAssignmentHistoryRepository {
  create(
    caseId: UUID,
    assignmentType: string,
    options: {
      fromQueueId?: UUID;
      toQueueId?: UUID;
      fromUserId?: UUID;
      toUserId?: UUID;
      reason?: string;
      assignedBy?: UUID;
      isSystem?: boolean;
    }
  ): Promise<CaseAssignmentHistory>;
  
  findByCase(caseId: UUID): Promise<CaseAssignmentHistory[]>;
  findByUser(userId: UUID): Promise<CaseAssignmentHistory[]>;
}
```

---

## Service Interfaces

### ICaseService

```typescript
interface ICaseService {
  // CRUD
  create(dto: CreateCaseDto, context: AuditContext): Promise<CaseDetailDto>;
  getById(caseId: UUID): Promise<CaseDetailDto>;
  getByCaseNumber(caseNumber: CaseNumber): Promise<CaseDetailDto>;
  update(caseId: UUID, dto: UpdateCaseDto, context: AuditContext): Promise<CaseDetailDto>;
  
  // List
  list(
    filters: CaseFilterDto,
    pagination: PaginationParams
  ): Promise<PaginatedResult<CaseSummaryDto>>;
  
  // Assignment
  pick(caseId: UUID, context: AuditContext): Promise<CaseDetailDto>;
  reassign(caseId: UUID, dto: ReassignCaseDto, context: AuditContext): Promise<CaseDetailDto>;
  
  // Status transitions
  startProgress(caseId: UUID, context: AuditContext): Promise<CaseDetailDto>;
  requestInfo(caseId: UUID, dto: RequestInfoDto, context: AuditContext): Promise<CaseDetailDto>;
  markAwaitingInternal(caseId: UUID, reason: string, context: AuditContext): Promise<CaseDetailDto>;
  markAwaitingExternal(caseId: UUID, reason: string, context: AuditContext): Promise<CaseDetailDto>;
  resumeFromWaiting(caseId: UUID, context: AuditContext): Promise<CaseDetailDto>;
  
  // Resolution
  resolve(caseId: UUID, dto: ResolveCaseDto, context: AuditContext): Promise<CaseDetailDto>;
  approveResolution(caseId: UUID, context: AuditContext): Promise<CaseDetailDto>;
  rejectResolution(caseId: UUID, reason: string, context: AuditContext): Promise<CaseDetailDto>;
  close(caseId: UUID, reason: string, context: AuditContext): Promise<CaseDetailDto>;
  reopen(caseId: UUID, reason: string, context: AuditContext): Promise<CaseDetailDto>;
  
  // Escalation
  escalate(caseId: UUID, dto: EscalateCaseDto, context: AuditContext): Promise<CaseDetailDto>;
  deEscalate(caseId: UUID, dto: DeEscalateCaseDto, context: AuditContext): Promise<CaseDetailDto>;
  
  // Withdrawal
  requestWithdrawal(caseId: UUID, reason: string, context: AuditContext): Promise<CaseDetailDto>;
  approveWithdrawal(caseId: UUID, context: AuditContext): Promise<CaseDetailDto>;
  rejectWithdrawal(caseId: UUID, reason: string, context: AuditContext): Promise<CaseDetailDto>;
  
  // History
  getHistory(caseId: UUID): Promise<CaseHistoryDto[]>;
  getSla(caseId: UUID): Promise<CaseSlaDto>;
  
  // Validation
  canTransitionTo(caseId: UUID, newStatus: CaseStatus): Promise<boolean>;
  canUserAccess(caseId: UUID, userId: UUID): Promise<boolean>;
}
```

**Dependencies:**
- `ICaseRepository`
- `ICaseStatusHistoryRepository`
- `ICaseAssignmentHistoryRepository`
- `IEscalationHistoryRepository`
- `ISlaService`
- `INotificationService`
- `IQueueService`
- `IAuditLogRepository`

---

### IAuthService

```typescript
interface IAuthService {
  // Staff authentication
  login(dto: LoginDto): Promise<LoginResultDto>;
  logout(userId: UUID): Promise<void>;
  refreshToken(refreshToken: string): Promise<{ accessToken: string; expiresIn: number }>;
  
  // Token management
  generateAccessToken(user: User): string;
  generateRefreshToken(user: User): string;
  verifyAccessToken(token: string): TokenPayload;
  verifyRefreshToken(token: string): TokenPayload;
  revokeToken(userId: UUID): Promise<void>;
  
  // Password management
  hashPassword(password: string): Promise<string>;
  verifyPassword(password: string, hash: string): Promise<boolean>;
  changePassword(userId: UUID, oldPassword: string, newPassword: string): Promise<void>;
  resetPassword(userId: UUID): Promise<string>; // Returns temporary password
  
  // Session validation
  validateSession(userId: UUID): Promise<boolean>;
  getCurrentUser(userId: UUID): Promise<CurrentUserDto>;
}

interface ICustomerAuthService {
  // OTP flow
  sendOtp(dto: SendOtpDto): Promise<OtpSentDto>;
  verifyOtp(dto: VerifyOtpDto): Promise<OtpVerifiedDto>;
  
  // Session management
  createSession(mobile: string, channel: ChannelType): Promise<string>; // Returns sessionId
  getSession(sessionId: string): Promise<CustomerSession | null>;
  invalidateSession(sessionId: string): Promise<void>;
  
  // Customer lookup
  lookupCustomer(mobile: string): Promise<CustomerInfo | null>;
}
```

**Dependencies:**
- `IUserRepository`
- `ICustomerSessionRepository` (Redis-backed)
- `ISynoriqClient` (for customer lookup)
- `IOtpService` (for OTP generation/sending)

---

### IConversationService

```typescript
interface IConversationService {
  // Session management
  getOrCreateConversation(
    sessionId: string,
    channel: ChannelType,
    customerMobile: string
  ): Promise<ConversationDto>;
  
  getBySessionId(sessionId: string): Promise<ConversationDto | null>;
  getByCaseId(caseId: UUID): Promise<ConversationDto | null>;
  
  // Messages
  addMessage(
    conversationId: UUID,
    senderType: SenderType,
    content: string,
    options?: {
      senderId?: UUID;
      messageType?: MessageType;
      isInternalNote?: boolean;
    }
  ): Promise<MessageDto>;
  
  getMessages(
    conversationId: UUID,
    options?: {
      includeInternalNotes?: boolean;
      limit?: number;
      before?: UUID;
    }
  ): Promise<{ messages: MessageDto[]; hasMore: boolean }>;
  
  // Internal notes
  addInternalNote(
    caseId: UUID,
    content: string,
    addedBy: UUID
  ): Promise<MessageDto>;
  
  // Handover
  handoverToAgent(
    conversationId: UUID,
    reason: string
  ): Promise<{ caseId: UUID; caseNumber: CaseNumber }>;
  
  // Authentication
  markAuthenticated(
    conversationId: UUID,
    customerId: string,
    customerName: string
  ): Promise<void>;
  
  // End conversation
  endConversation(conversationId: UUID): Promise<void>;
}
```

**Dependencies:**
- `IConversationRepository`
- `IMessageRepository`
- `ICaseService` (for case creation on handover)
- `ICustomerAuthService` (for authentication)

---

### ISlaService

```typescript
interface ISlaService {
  // SLA creation
  createSlaRecords(caseId: UUID, categoryId: UUID, priority: CasePriority): Promise<void>;
  
  // SLA status
  getSlaStatus(caseId: UUID): Promise<CaseSlaDto>;
  checkSlaState(caseId: UUID): Promise<void>; // Updates state based on current time
  
  // SLA completion
  markAcknowledgementComplete(caseId: UUID): Promise<void>;
  markFirstResponseComplete(caseId: UUID): Promise<void>;
  markResolutionComplete(caseId: UUID): Promise<void>;
  
  // Pause/Resume
  pauseSla(
    caseId: UUID,
    reason: string,
    pausedBy: UUID,
    excludeRegulatory?: boolean
  ): Promise<void>;
  resumeSla(caseId: UUID, resumedBy: UUID): Promise<void>;
  
  // Time calculations
  calculateDueTime(
    startTime: Date,
    slaMinutes: number,
    useBusinessHours: boolean
  ): Date;
  calculateRemainingMinutes(caseSlaRecord: CaseSlaRecord): number;
  calculateSlaState(caseSlaRecord: CaseSlaRecord): SlaState;
  
  // Monitoring (called by scheduler)
  checkAllPendingSlas(): Promise<void>;
  findAtRiskCases(thresholdPercent: number): Promise<CaseSlaRecord[]>;
  findBreachedCases(): Promise<CaseSlaRecord[]>;
  
  // Configuration
  getSlaConfig(categoryId: UUID, priority: CasePriority): Promise<SlaConfig>;
}
```

**Dependencies:**
- `ICaseSlaRepository`
- `ISlaConfigRepository`
- `ISlaPauseHistoryRepository`
- `IHolidayRepository` (for business hours calculation)
- `ISystemSettingsRepository` (for business hours config)
- `INotificationService` (for SLA alerts)

---

### INotificationService

```typescript
interface INotificationService {
  // Send notifications
  sendNotification(dto: SendNotificationDto): Promise<void>;
  
  // Template-based notifications
  sendCaseAcknowledgement(caseId: UUID): Promise<void>;
  sendCaseResolution(caseId: UUID): Promise<void>;
  sendCaseClosure(caseId: UUID): Promise<void>;
  sendInfoRequest(caseId: UUID, infoRequested: string): Promise<void>;
  
  // Staff notifications
  sendSlaWarning(caseId: UUID, slaType: SlaType, thresholdPercent: number): Promise<void>;
  sendSlaBreach(caseId: UUID, slaType: SlaType): Promise<void>;
  sendEscalationNotification(caseId: UUID, escalatedTo: UUID): Promise<void>;
  sendAssignmentNotification(caseId: UUID, assignedTo: UUID): Promise<void>;
  
  // In-app notifications
  createInAppNotification(
    userId: UUID,
    type: string,
    title: string,
    message: string,
    options?: { priority?: string; caseId?: UUID; linkUrl?: string }
  ): Promise<InAppNotificationDto>;
  
  getInAppNotifications(
    userId: UUID,
    options?: { unreadOnly?: boolean; limit?: number }
  ): Promise<{ notifications: InAppNotificationDto[]; unreadCount: number }>;
  
  markNotificationRead(notificationId: UUID): Promise<void>;
  markAllNotificationsRead(userId: UUID): Promise<number>;
  
  // Retry failed notifications
  retryFailedNotifications(): Promise<void>;
}
```

**Dependencies:**
- `INotificationRepository`
- `IInAppNotificationRepository`
- `INotificationTemplateRepository`
- `ICaseRepository`
- `IUserRepository`
- `IEmailService` (external)
- `IWhatsAppService` (external)
- `ISmsService` (external)

---

### IQueueService

```typescript
interface IQueueService {
  // Queue operations
  getAll(): Promise<QueueDto[]>;
  getById(queueId: UUID): Promise<QueueDto>;
  getByCode(code: string): Promise<QueueDto>;
  
  // User's queues
  getMyQueues(userId: UUID): Promise<MyQueueDto[]>;
  
  // Queue cases
  getCasesInQueue(
    queueId: UUID,
    options?: { unassignedOnly?: boolean },
    pagination?: PaginationParams
  ): Promise<PaginatedResult<CaseSummaryDto>>;
  
  // Routing
  routeCase(caseId: UUID, categoryId: UUID): Promise<UUID>; // Returns queueId
  getDefaultQueueForCategory(categoryId: UUID): Promise<UUID>;
  
  // Membership
  getQueueMembers(queueId: UUID): Promise<UserSummaryDto[]>;
  isUserInQueue(userId: UUID, queueId: UUID): Promise<boolean>;
  
  // Admin operations
  addMember(queueId: UUID, userId: UUID, addedBy: UUID): Promise<void>;
  removeMember(queueId: UUID, userId: UUID, removedBy: UUID): Promise<void>;
  setUserQueues(userId: UUID, queueIds: UUID[], setBy: UUID): Promise<void>;
}
```

**Dependencies:**
- `IQueueRepository`
- `IQueueMemberRepository`
- `ICategoryRepository`
- `ICaseRepository`

---

### IUserService

```typescript
interface IUserService {
  // CRUD
  create(dto: CreateUserDto, context: AuditContext): Promise<UserSummaryDto>;
  getById(userId: UUID): Promise<UserSummaryDto>;
  update(userId: UUID, dto: UpdateUserDto, context: AuditContext): Promise<UserSummaryDto>;
  deactivate(userId: UUID, context: AuditContext): Promise<void>;
  
  // List
  list(
    filters: UserFilterDto,
    pagination: PaginationParams
  ): Promise<PaginatedResult<UserSummaryDto>>;
  
  // Role/Status
  changeRole(userId: UUID, newRole: UserRole, context: AuditContext): Promise<void>;
  changeStatus(userId: UUID, newStatus: UserStatus, context: AuditContext): Promise<void>;
  
  // Queue management
  assignToQueues(userId: UUID, queueIds: UUID[], context: AuditContext): Promise<void>;
  removeFromQueues(userId: UUID, queueIds: UUID[], context: AuditContext): Promise<void>;
  
  // Stats
  getUserStats(userId: UUID): Promise<{
    activeCases: number;
    resolvedToday: number;
    resolvedThisWeek: number;
    avgResolutionTime: number;
  }>;
  
  // Permissions
  getPermissions(userId: UUID): Promise<string[]>;
  hasPermission(userId: UUID, permission: string): Promise<boolean>;
}
```

**Dependencies:**
- `IUserRepository`
- `IQueueMemberRepository`
- `ICaseRepository`
- `IAuditLogRepository`
- `IAuthService` (for password generation)

---

### IReportService

```typescript
interface IReportService {
  // Dashboard
  getDashboardStats(
    filters?: { fromDate?: Date; toDate?: Date; queueId?: UUID }
  ): Promise<DashboardStatsDto>;
  
  // SLA Reports
  getSlaReport(
    filters?: { fromDate?: Date; toDate?: Date; categoryId?: UUID }
  ): Promise<SlaReportDto>;
  
  // Agent Performance
  getAgentPerformance(
    filters?: { fromDate?: Date; toDate?: Date; userId?: UUID }
  ): Promise<AgentPerformanceDto[]>;
  
  // Category-wise
  getCategoryWiseReport(
    filters?: { fromDate?: Date; toDate?: Date }
  ): Promise<CategoryReportDto[]>;
  
  // Escalation Report
  getEscalationReport(
    filters?: { fromDate?: Date; toDate?: Date }
  ): Promise<EscalationReportDto>;
  
  // Export
  exportReport(
    reportType: string,
    format: 'csv' | 'xlsx',
    filters: Record<string, unknown>,
    columns?: string[]
  ): Promise<{ exportId: UUID; status: string }>;
  
  getExportStatus(exportId: UUID): Promise<{
    status: string;
    downloadUrl?: string;
    error?: string;
  }>;
}
```

**Dependencies:**
- `ICaseRepository`
- `ICaseSlaRepository`
- `IUserRepository`
- `ICategoryRepository`
- `IEscalationHistoryRepository`

---

### IAuditService

```typescript
interface IAuditService {
  // Log creation
  log(
    action: AuditAction,
    entityType: string,
    entityId: UUID,
    description: string,
    context: AuditContext,
    options?: {
      oldValues?: Record<string, unknown>;
      newValues?: Record<string, unknown>;
      metadata?: Record<string, unknown>;
    }
  ): Promise<void>;
  
  // Query
  getAuditLogs(
    filters: AuditLogFilterDto,
    pagination: PaginationParams
  ): Promise<PaginatedResult<AuditLogDto>>;
  
  getEntityHistory(
    entityType: string,
    entityId: UUID
  ): Promise<AuditLogDto[]>;
  
  getUserActivity(
    userId: UUID,
    pagination: PaginationParams
  ): Promise<PaginatedResult<AuditLogDto>>;
}
```

**Dependencies:**
- `IAuditLogRepository`

---

### ICategoryService

```typescript
interface ICategoryService {
  // CRUD
  create(dto: CreateCategoryDto, context: AuditContext): Promise<CategoryDto>;
  getById(categoryId: UUID): Promise<CategoryDto>;
  update(categoryId: UUID, dto: UpdateCategoryDto, context: AuditContext): Promise<CategoryDto>;
  deactivate(categoryId: UUID, context: AuditContext): Promise<void>;
  
  // List
  getAll(): Promise<CategoryWithSubcategoriesDto[]>;
  getActive(): Promise<CategoryWithSubcategoriesDto[]>;
  
  // Hierarchy
  getSubcategories(categoryId: UUID): Promise<CategoryDto[]>;
  
  // Classification
  getSensitiveCategories(): Promise<CategoryDto[]>;
  isSensitive(categoryId: UUID): Promise<boolean>;
}
```

**Dependencies:**
- `ICategoryRepository`
- `IAuditLogRepository`

---

## External Service Interfaces

### ISynoriqClient

```typescript
interface ISynoriqClient {
  // Customer lookup
  getCustomerByMobile(mobile: string): Promise<SynoriqCustomer | null>;
  getCustomerById(customerId: string): Promise<SynoriqCustomer | null>;
  
  // Loan information
  getLoanDetails(loanAccountNumber: string): Promise<SynoriqLoanDetails | null>;
  getEmiSchedule(loanAccountNumber: string): Promise<SynoriqEmiSchedule[]>;
  getPaymentHistory(loanAccountNumber: string): Promise<SynoriqPayment[]>;
  getLoanStatus(loanAccountNumber: string): Promise<SynoriqLoanStatus>;
  
  // Account
  getAccountStatus(customerId: string): Promise<SynoriqAccountStatus>;
}
```

**Note:** Read-only client. All data fetched on-demand, never stored.

---

### IEmailService

```typescript
interface IEmailService {
  send(
    to: string,
    subject: string,
    body: string,
    options?: {
      cc?: string[];
      bcc?: string[];
      attachments?: Array<{ filename: string; content: Buffer }>;
      replyTo?: string;
    }
  ): Promise<{ messageId: string; success: boolean }>;
  
  sendTemplate(
    to: string,
    templateId: string,
    data: Record<string, unknown>
  ): Promise<{ messageId: string; success: boolean }>;
}
```

---

### IWhatsAppService

```typescript
interface IWhatsAppService {
  sendText(
    to: string,
    message: string
  ): Promise<{ messageId: string; success: boolean }>;
  
  sendTemplate(
    to: string,
    templateName: string,
    templateData: Record<string, unknown>
  ): Promise<{ messageId: string; success: boolean }>;
  
  sendMedia(
    to: string,
    mediaUrl: string,
    mediaType: 'image' | 'document',
    caption?: string
  ): Promise<{ messageId: string; success: boolean }>;
}
```

---

### ISmsService

```typescript
interface ISmsService {
  send(
    to: string,
    message: string
  ): Promise<{ messageId: string; success: boolean }>;
  
  sendTemplate(
    to: string,
    templateId: string,
    data: Record<string, unknown>
  ): Promise<{ messageId: string; success: boolean }>;
}
```

---

### IAiService

```typescript
interface IAiService {
  // Chat processing
  processMessage(
    sessionId: string,
    message: string,
    context: {
      customerId?: string;
      isAuthenticated: boolean;
      conversationHistory: Array<{ role: string; content: string }>;
    }
  ): Promise<{
    response: string;
    intent: { name: string; confidence: number };
    suggestions?: string[];
    requiresHandover: boolean;
    handoverReason?: string;
  }>;
  
  // Classification
  classifyComplaint(
    text: string,
    context?: { customerId?: string; loanType?: string }
  ): Promise<{
    categoryId: UUID;
    categoryCode: string;
    confidence: number;
    suggestedPriority: CasePriority;
    isSensitive: boolean;
  }>;
  
  // Knowledge search
  searchKnowledge(
    query: string,
    options?: { limit?: number; category?: string }
  ): Promise<Array<{
    id: string;
    title: string;
    content: string;
    relevanceScore: number;
  }>>;
}
```

---

## Service Dependencies Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              SERVICE LAYER                                       │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ CaseService │────►│  SlaService │────►│NotifyService│────►│AuditService │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │                   │
       ▼                   ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│QueueService │     │CategoryServ │     │ UserService │     │ReportService│
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │                   │
       └───────────────────┴───────────────────┴───────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                            REPOSITORY LAYER                                      │
└─────────────────────────────────────────────────────────────────────────────────┘

┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐
│   Case     │  │    User    │  │   Queue    │  │    SLA     │  │   Audit    │
│ Repository │  │ Repository │  │ Repository │  │ Repository │  │ Repository │
└────────────┘  └────────────┘  └────────────┘  └────────────┘  └────────────┘

┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐
│Conversation│  │  Message   │  │  Category  │  │Notification│  │ Escalation │
│ Repository │  │ Repository │  │ Repository │  │ Repository │  │ Repository │
└────────────┘  └────────────┘  └────────────┘  └────────────┘  └────────────┘

                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           EXTERNAL SERVICES                                      │
└─────────────────────────────────────────────────────────────────────────────────┘

┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐
│  Synoriq   │  │   Email    │  │  WhatsApp  │  │    SMS     │  │     AI     │
│   Client   │  │  Service   │  │  Service   │  │  Service   │  │  Service   │
└────────────┘  └────────────┘  └────────────┘  └────────────┘  └────────────┘
```

---

## Dependency Injection Configuration

```typescript
// Example DI container setup (using tsyringe or similar)

// Repositories
container.register<ICaseRepository>('ICaseRepository', CaseRepository);
container.register<IUserRepository>('IUserRepository', UserRepository);
container.register<IQueueRepository>('IQueueRepository', QueueRepository);
container.register<IConversationRepository>('IConversationRepository', ConversationRepository);
container.register<IMessageRepository>('IMessageRepository', MessageRepository);
container.register<ICaseSlaRepository>('ICaseSlaRepository', CaseSlaRepository);
container.register<INotificationRepository>('INotificationRepository', NotificationRepository);
container.register<IAuditLogRepository>('IAuditLogRepository', AuditLogRepository);
container.register<ICategoryRepository>('ICategoryRepository', CategoryRepository);

// Services
container.register<ICaseService>('ICaseService', CaseService);
container.register<IAuthService>('IAuthService', AuthService);
container.register<IConversationService>('IConversationService', ConversationService);
container.register<ISlaService>('ISlaService', SlaService);
container.register<INotificationService>('INotificationService', NotificationService);
container.register<IQueueService>('IQueueService', QueueService);
container.register<IUserService>('IUserService', UserService);
container.register<IReportService>('IReportService', ReportService);
container.register<IAuditService>('IAuditService', AuditService);

// External Services
container.register<ISynoriqClient>('ISynoriqClient', SynoriqClient);
container.register<IEmailService>('IEmailService', AwsSesEmailService);
container.register<IWhatsAppService>('IWhatsAppService', MetaWhatsAppService);
container.register<IAiService>('IAiService', BedrockAiService);
```

---

## Summary

| Layer | Interfaces | Purpose |
|-------|------------|---------|
| **Repositories** | 15 | Data access abstraction |
| **Services** | 10 | Business logic |
| **External** | 6 | Third-party integrations |
| **Total** | **31** | |

**Key Design Decisions:**
1. All services depend on repository interfaces, not concrete implementations
2. DTOs used at service boundaries, entities used internally
3. AuditContext passed to all write operations for audit logging
4. External services abstracted behind interfaces for testability
5. No circular dependencies between services

---

*Document Version: 1.0*  
*Last Updated: 2026-11-21*  
*Status: Complete*
