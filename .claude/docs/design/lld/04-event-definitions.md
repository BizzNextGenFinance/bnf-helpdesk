# Low-Level Design: Event Definitions

## Overview

This document defines all domain events for BNF Helpdesk's event-driven architecture. Events enable loose coupling between services and handle cross-cutting concerns like SLA tracking, notifications, and audit logging.

**Event Bus:** Redis Pub/Sub (MVP) / AWS EventBridge (Post-MVP)  
**Pattern:** Domain Events with eventual consistency

---

## Event-Driven Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              EVENT FLOW                                          │
└─────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────┐         ┌─────────────┐         ┌─────────────────────────┐
    │ CaseService │────────►│  Event Bus  │────────►│ Subscribers:            │
    │             │ emit    │ (Redis/SQS) │ deliver │ • SlaService            │
    └─────────────┘         └─────────────┘         │ • NotificationService   │
                                                    │ • AuditService          │
                                                    │ • WebSocketService      │
                                                    │ • ReportService         │
                                                    └─────────────────────────┘

    Event Flow Example:
    
    1. Agent resolves case
    2. CaseService emits CaseResolved event
    3. Event Bus delivers to all subscribers:
       • SlaService → marks resolution SLA as complete
       • NotificationService → sends customer notification
       • AuditService → logs the resolution
       • WebSocketService → pushes real-time update
```

---

## Base Event Interfaces

### IDomainEvent

```typescript
interface IDomainEvent {
  // Event metadata
  eventId: string;           // UUID - unique event identifier
  eventType: string;         // Event name (e.g., 'case.created')
  eventVersion: string;      // Schema version (e.g., '1.0')
  timestamp: Date;           // When event occurred
  
  // Source
  source: string;            // Service that emitted (e.g., 'case-service')
  correlationId?: string;    // For tracing across services
  causationId?: string;      // ID of event that caused this event
  
  // Actor
  actor: {
    type: 'USER' | 'SYSTEM' | 'CUSTOMER';
    id?: string;             // User ID or Customer ID
    name?: string;
  };
  
  // Payload
  payload: Record<string, unknown>;
}
```

### Base Event Class

```typescript
abstract class BaseDomainEvent implements IDomainEvent {
  eventId: string;
  eventType: string;
  eventVersion: string;
  timestamp: Date;
  source: string;
  correlationId?: string;
  causationId?: string;
  actor: {
    type: 'USER' | 'SYSTEM' | 'CUSTOMER';
    id?: string;
    name?: string;
  };
  abstract payload: Record<string, unknown>;
  
  constructor(
    eventType: string,
    actor: { type: 'USER' | 'SYSTEM' | 'CUSTOMER'; id?: string; name?: string },
    options?: { correlationId?: string; causationId?: string }
  ) {
    this.eventId = generateUUID();
    this.eventType = eventType;
    this.eventVersion = '1.0';
    this.timestamp = new Date();
    this.source = process.env.SERVICE_NAME || 'backend-api';
    this.actor = actor;
    this.correlationId = options?.correlationId;
    this.causationId = options?.causationId;
  }
}
```

---

## Event Bus Interface

```typescript
interface IEventBus {
  // Publishing
  publish<T extends IDomainEvent>(event: T): Promise<void>;
  publishBatch<T extends IDomainEvent>(events: T[]): Promise<void>;
  
  // Subscribing
  subscribe<T extends IDomainEvent>(
    eventType: string,
    handler: IEventHandler<T>
  ): void;
  
  subscribeToMultiple(
    eventTypes: string[],
    handler: IEventHandler<IDomainEvent>
  ): void;
  
  // Unsubscribing
  unsubscribe(eventType: string, handlerId: string): void;
}

interface IEventHandler<T extends IDomainEvent> {
  handlerId: string;
  handle(event: T): Promise<void>;
  onError?(event: T, error: Error): Promise<void>;
}
```

### Event Handler Base Class

```typescript
abstract class BaseEventHandler<T extends IDomainEvent> implements IEventHandler<T> {
  handlerId: string;
  
  constructor(handlerId: string) {
    this.handlerId = handlerId;
  }
  
  abstract handle(event: T): Promise<void>;
  
  async onError(event: T, error: Error): Promise<void> {
    console.error(`Event handler ${this.handlerId} failed for event ${event.eventId}:`, error);
    // Optionally: send to dead letter queue, retry, alert
  }
}
```

---

## Event Naming Convention

```
<domain>.<action>

Examples:
- case.created
- case.status_changed
- sla.breached
- notification.sent
```

---

# Case Events

## case.created

Emitted when a new case is created.

```typescript
interface CaseCreatedEvent extends IDomainEvent {
  eventType: 'case.created';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // Customer
    customer: {
      customerId: string;
      name: string;
      mobile: string;
      email?: string;
    };
    
    // Classification
    category: {
      id: string;
      code: string;
      name: string;
      isSensitive: boolean;
    };
    priority: CasePriority;
    channel: ChannelType;
    
    // Assignment
    assignedQueueId: string;
    assignedQueueName: string;
    
    // Context
    conversationId?: string;
    description?: string;
    
    createdAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Case created via API, AI handover, or manual creation |
| **Emitted By** | CaseService.create() |
| **Subscribers** | SlaService, NotificationService, AuditService, WebSocketService |

**Subscriber Actions:**
| Subscriber | Action |
|------------|--------|
| SlaService | Create SLA records for the case |
| NotificationService | Send acknowledgement to customer |
| AuditService | Log case creation |
| WebSocketService | Push `queue:caseAdded` to staff |

**Example Payload:**
```json
{
  "eventId": "evt_abc123",
  "eventType": "case.created",
  "eventVersion": "1.0",
  "timestamp": "2026-11-21T10:30:00.000Z",
  "source": "backend-api",
  "actor": {
    "type": "SYSTEM",
    "id": null,
    "name": "AI Handover"
  },
  "payload": {
    "caseId": "550e8400-e29b-41d4-a716-446655440000",
    "caseNumber": "BNF-2026-00042",
    "customer": {
      "customerId": "CUST001234",
      "name": "Ramesh Kumar",
      "mobile": "+919876543210",
      "email": "ramesh@email.com"
    },
    "category": {
      "id": "cat-uuid",
      "code": "EMI_DUPLICATE_DEBIT",
      "name": "Duplicate Debit",
      "isSensitive": false
    },
    "priority": "HIGH",
    "channel": "WHATSAPP",
    "assignedQueueId": "queue-uuid",
    "assignedQueueName": "EMI Queue",
    "conversationId": "conv-uuid",
    "description": "Customer reports duplicate EMI deduction",
    "createdAt": "2026-11-21T10:30:00.000Z"
  }
}
```

---

## case.status_changed

Emitted when case status transitions.

```typescript
interface CaseStatusChangedEvent extends IDomainEvent {
  eventType: 'case.status_changed';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // Status change
    fromStatus: CaseStatus | null;
    toStatus: CaseStatus;
    
    // Context
    reason?: string;
    notes?: string;
    
    // Assignment (if changed)
    assignedTo?: {
      id: string;
      name: string;
    };
    
    // Timestamps
    changedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Any status transition (pick, resolve, escalate, etc.) |
| **Emitted By** | CaseService (various methods) |
| **Subscribers** | SlaService, NotificationService, AuditService, WebSocketService |

**Subscriber Actions by Status:**

| To Status | SlaService | NotificationService |
|-----------|------------|---------------------|
| ASSIGNED | - | Notify assigned queue |
| IN_PROGRESS | Mark first response complete | - |
| AWAIT_CUSTOMER | Pause internal SLA | Notify customer (info request) |
| AWAIT_INTERNAL/EXTERNAL | Pause internal SLA | - |
| ESCALATED | Continue SLA | Notify GRO |
| RESOLVED | Mark resolution complete | Notify customer (resolution) |
| CLOSED | Stop all SLAs | Notify customer (closure) |
| REOPENED | Create new SLA records | Notify assigned team |

---

## case.assigned

Emitted when case is assigned to a queue or user.

```typescript
interface CaseAssignedEvent extends IDomainEvent {
  eventType: 'case.assigned';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // Assignment details
    assignmentType: 'INITIAL' | 'PICK' | 'REASSIGN' | 'ESCALATE' | 'DE_ESCALATE';
    
    // From
    fromQueue?: {
      id: string;
      name: string;
    };
    fromUser?: {
      id: string;
      name: string;
    };
    
    // To
    toQueue: {
      id: string;
      name: string;
    };
    toUser?: {
      id: string;
      name: string;
    };
    
    // Context
    reason?: string;
    
    assignedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Initial routing, agent pick, GRO reassign, escalation |
| **Emitted By** | CaseService.pick(), reassign(), escalate(), deEscalate() |
| **Subscribers** | NotificationService, AuditService, WebSocketService |

---

## case.picked

Emitted when an agent picks a case from queue.

```typescript
interface CasePickedEvent extends IDomainEvent {
  eventType: 'case.picked';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // Agent
    pickedBy: {
      id: string;
      name: string;
      employeeId: string;
    };
    
    // Queue
    queue: {
      id: string;
      name: string;
    };
    
    pickedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Agent clicks "Pick Case" |
| **Emitted By** | CaseService.pick() |
| **Subscribers** | AuditService, WebSocketService |

---

## case.escalated

Emitted when case is escalated to GRO.

```typescript
interface CaseEscalatedEvent extends IDomainEvent {
  eventType: 'case.escalated';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // Escalation details
    trigger: EscalationTrigger; // MANUAL, SLA_BREACH, SENSITIVE_CASE, REPEATED_REOPEN
    reasonCode?: string;
    reasonText?: string;
    
    // From
    fromUser?: {
      id: string;
      name: string;
    };
    fromQueue?: {
      id: string;
      name: string;
    };
    
    // Escalation count
    escalationCount: number;
    
    escalatedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Manual escalation by agent, SLA breach, sensitive case detection |
| **Emitted By** | CaseService.escalate(), SlaService (auto-escalate) |
| **Subscribers** | NotificationService, AuditService, WebSocketService |

**Subscriber Actions:**
| Subscriber | Action |
|------------|--------|
| NotificationService | Send urgent notification to GRO (in-app + email) |
| AuditService | Log escalation with reason |
| WebSocketService | Push `case:escalated` to GRO dashboard |

---

## case.de_escalated

Emitted when GRO sends case back to staff.

```typescript
interface CaseDeEscalatedEvent extends IDomainEvent {
  eventType: 'case.de_escalated';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // GRO guidance
    guidance: string;
    
    // Assignment
    assignedTo: {
      id: string;
      name: string;
    };
    assignedQueue: {
      id: string;
      name: string;
    };
    
    // GRO who de-escalated
    deEscalatedBy: {
      id: string;
      name: string;
    };
    
    deEscalatedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | GRO clicks "Send Back" with guidance |
| **Emitted By** | CaseService.deEscalate() |
| **Subscribers** | NotificationService, AuditService, WebSocketService |

---

## case.resolved

Emitted when case is resolved.

```typescript
interface CaseResolvedEvent extends IDomainEvent {
  eventType: 'case.resolved';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // Resolution
    resolutionSummary: string;
    resolutionAction: string;
    requiresApproval: boolean;
    
    // Customer
    customer: {
      customerId: string;
      name: string;
      mobile: string;
      email?: string;
    };
    channel: ChannelType;
    
    // Resolver
    resolvedBy: {
      id: string;
      name: string;
    };
    
    // SLA
    wasWithinSla: boolean;
    resolutionTimeMinutes: number;
    
    resolvedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Agent submits resolution |
| **Emitted By** | CaseService.resolve() |
| **Subscribers** | SlaService, NotificationService, AuditService, WebSocketService, ReportService |

**Subscriber Actions:**
| Subscriber | Action |
|------------|--------|
| SlaService | Mark resolution SLA as MET or BREACHED |
| NotificationService | Send resolution notification to customer |
| AuditService | Log resolution details |
| ReportService | Update resolution metrics |

---

## case.closed

Emitted when case is closed.

```typescript
interface CaseClosedEvent extends IDomainEvent {
  eventType: 'case.closed';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // Closure
    closureReason: string;
    
    // Customer
    customer: {
      customerId: string;
      name: string;
      mobile: string;
      email?: string;
    };
    
    // Closed by
    closedBy: {
      id: string;
      name: string;
    };
    
    // Duration
    totalDurationMinutes: number;
    
    closedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Customer confirms satisfaction, GRO closes |
| **Emitted By** | CaseService.close() |
| **Subscribers** | SlaService, NotificationService, AuditService, ReportService |

---

## case.reopened

Emitted when a closed case is reopened.

```typescript
interface CaseReopenedEvent extends IDomainEvent {
  eventType: 'case.reopened';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // Reopen details
    reason: string;
    reopenCount: number;
    
    // Auto-escalate check
    autoEscalated: boolean; // true if reopenCount >= 2
    
    // Original resolution
    originalResolution: {
      summary: string;
      resolvedAt: Date;
      resolvedBy: string;
    };
    
    reopenedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Customer reopens via chat, staff reopens |
| **Emitted By** | CaseService.reopen() |
| **Subscribers** | SlaService, NotificationService, AuditService |

**Subscriber Actions:**
| Subscriber | Action |
|------------|--------|
| SlaService | Create new SLA records |
| NotificationService | Notify assigned team |
| CaseService | Auto-escalate if reopenCount >= 2 |

---

## case.withdrawal_requested

Emitted when customer requests withdrawal.

```typescript
interface CaseWithdrawalRequestedEvent extends IDomainEvent {
  eventType: 'case.withdrawal_requested';
  payload: {
    caseId: string;
    caseNumber: string;
    reason: string;
    requestedAt: Date;
  };
}
```

---

## case.withdrawn

Emitted when withdrawal is approved.

```typescript
interface CaseWithdrawnEvent extends IDomainEvent {
  eventType: 'case.withdrawn';
  payload: {
    caseId: string;
    caseNumber: string;
    reason: string;
    approvedBy: {
      id: string;
      name: string;
    };
    withdrawnAt: Date;
  };
}
```

---

# SLA Events

## sla.created

Emitted when SLA records are created for a case.

```typescript
interface SlaCreatedEvent extends IDomainEvent {
  eventType: 'sla.created';
  payload: {
    caseId: string;
    caseNumber: string;
    
    slaRecords: Array<{
      slaType: SlaType;
      startTime: Date;
      dueTime: Date;
      slaMinutes: number;
      useBusinessHours: boolean;
    }>;
    
    createdAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Case created |
| **Emitted By** | SlaService.createSlaRecords() |
| **Subscribers** | AuditService |

---

## sla.warning

Emitted when SLA reaches warning threshold (e.g., 75% elapsed).

```typescript
interface SlaWarningEvent extends IDomainEvent {
  eventType: 'sla.warning';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // SLA details
    slaType: SlaType;
    thresholdPercent: number; // e.g., 75
    
    // Times
    dueTime: Date;
    remainingMinutes: number;
    
    // Assignment
    assignedTo?: {
      id: string;
      name: string;
      email: string;
    };
    queue: {
      id: string;
      name: string;
    };
    
    warningAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | SLA check job detects threshold reached |
| **Emitted By** | SlaService.checkAllPendingSlas() |
| **Subscribers** | NotificationService, WebSocketService |

**Subscriber Actions:**
| Subscriber | Action |
|------------|--------|
| NotificationService | Send warning to owner + supervisor (in-app + email at 75%) |
| WebSocketService | Push `sla:warning` to dashboard |

---

## sla.breached

Emitted when SLA deadline is missed.

```typescript
interface SlaBreachedEvent extends IDomainEvent {
  eventType: 'sla.breached';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // SLA details
    slaType: SlaType;
    dueTime: Date;
    breachedAt: Date;
    breachedByMinutes: number;
    
    // Assignment
    assignedTo?: {
      id: string;
      name: string;
      email: string;
    };
    queue: {
      id: string;
      name: string;
    };
    
    // Auto-escalation
    willAutoEscalate: boolean;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | SLA check job detects deadline passed |
| **Emitted By** | SlaService.checkAllPendingSlas() |
| **Subscribers** | NotificationService, CaseService, AuditService, WebSocketService |

**Subscriber Actions:**
| Subscriber | Action |
|------------|--------|
| NotificationService | Send breach alert to owner + supervisor + GRO |
| CaseService | Auto-escalate case to GRO |
| AuditService | Log SLA breach |
| WebSocketService | Push `sla:breach` with visual alert |

---

## sla.paused

Emitted when SLA timer is paused.

```typescript
interface SlaPausedEvent extends IDomainEvent {
  eventType: 'sla.paused';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // Which SLAs paused
    pausedSlaTypes: SlaType[]; // e.g., [RESOLUTION] - regulatory never pauses
    
    // Pause details
    pauseReason: string; // AWAIT_CUSTOMER, AWAIT_EXTERNAL
    
    pausedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Status change to AWAIT_CUSTOMER or AWAIT_EXTERNAL |
| **Emitted By** | SlaService.pauseSla() |
| **Subscribers** | AuditService |

---

## sla.resumed

Emitted when SLA timer resumes.

```typescript
interface SlaResumedEvent extends IDomainEvent {
  eventType: 'sla.resumed';
  payload: {
    caseId: string;
    caseNumber: string;
    
    // Resume details
    resumedSlaTypes: SlaType[];
    totalPausedMinutes: number;
    
    // New due times
    adjustedDueTimes: Array<{
      slaType: SlaType;
      originalDueTime: Date;
      adjustedDueTime: Date;
    }>;
    
    resumedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Status returns to IN_PROGRESS from waiting state |
| **Emitted By** | SlaService.resumeSla() |
| **Subscribers** | AuditService |

---

## sla.completed

Emitted when SLA is met.

```typescript
interface SlaCompletedEvent extends IDomainEvent {
  eventType: 'sla.completed';
  payload: {
    caseId: string;
    caseNumber: string;
    
    slaType: SlaType;
    status: 'MET' | 'BREACHED';
    
    // Times
    startTime: Date;
    dueTime: Date;
    completedTime: Date;
    
    // Duration
    actualMinutes: number;
    targetMinutes: number;
    
    completedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Acknowledgement sent, first response, resolution submitted |
| **Emitted By** | SlaService.markXxxComplete() methods |
| **Subscribers** | AuditService, ReportService |

---

# Conversation Events

## conversation.started

Emitted when a new conversation begins.

```typescript
interface ConversationStartedEvent extends IDomainEvent {
  eventType: 'conversation.started';
  payload: {
    conversationId: string;
    sessionId: string;
    channel: ChannelType;
    
    customer: {
      mobile: string;
      name?: string;
    };
    
    isAuthenticated: boolean;
    
    startedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | First message from customer |
| **Emitted By** | ConversationService.getOrCreateConversation() |
| **Subscribers** | AuditService |

---

## conversation.message_received

Emitted when a message is received from customer.

```typescript
interface MessageReceivedEvent extends IDomainEvent {
  eventType: 'conversation.message_received';
  payload: {
    conversationId: string;
    caseId?: string;
    
    message: {
      id: string;
      type: MessageType;
      content: string;
      mediaUrl?: string;
    };
    
    customer: {
      mobile: string;
      name?: string;
    };
    
    channel: ChannelType;
    
    receivedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Customer sends message |
| **Emitted By** | ConversationService.addMessage() |
| **Subscribers** | WebSocketService, AuditService |

**Subscriber Actions:**
| Subscriber | Action |
|------------|--------|
| WebSocketService | Push `message:receive` to handling agent |
| CaseService | Resume from AWAIT_CUSTOMER if applicable |

---

## conversation.message_sent

Emitted when a message is sent to customer.

```typescript
interface MessageSentEvent extends IDomainEvent {
  eventType: 'conversation.message_sent';
  payload: {
    conversationId: string;
    caseId?: string;
    
    message: {
      id: string;
      type: MessageType;
      content: string;
    };
    
    sender: {
      type: SenderType; // AGENT, AI, SYSTEM
      id?: string;
      name?: string;
    };
    
    channel: ChannelType;
    
    sentAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Agent/AI sends reply |
| **Emitted By** | ConversationService.addMessage() |
| **Subscribers** | SlaService, AuditService |

**Subscriber Actions:**
| Subscriber | Action |
|------------|--------|
| SlaService | Mark first response SLA complete (if first agent message) |

---

## conversation.handover_requested

Emitted when handover from AI to human is requested.

```typescript
interface HandoverRequestedEvent extends IDomainEvent {
  eventType: 'conversation.handover_requested';
  payload: {
    conversationId: string;
    sessionId: string;
    
    customer: {
      customerId?: string;
      name?: string;
      mobile: string;
    };
    
    reason: string;
    
    // AI context
    lastIntent?: string;
    conversationSummary?: string;
    
    requestedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Customer requests human, AI determines handover needed |
| **Emitted By** | ConversationService.handoverToAgent() |
| **Subscribers** | CaseService, NotificationService |

---

## conversation.handover_completed

Emitted when handover is complete and case created.

```typescript
interface HandoverCompletedEvent extends IDomainEvent {
  eventType: 'conversation.handover_completed';
  payload: {
    conversationId: string;
    caseId: string;
    caseNumber: string;
    
    assignedQueue: {
      id: string;
      name: string;
    };
    
    completedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Case created from conversation |
| **Emitted By** | ConversationService.handoverToAgent() |
| **Subscribers** | WebSocketService |

---

## conversation.ended

Emitted when conversation ends.

```typescript
interface ConversationEndedEvent extends IDomainEvent {
  eventType: 'conversation.ended';
  payload: {
    conversationId: string;
    caseId?: string;
    
    // Stats
    messageCount: number;
    durationMinutes: number;
    wasAuthenticated: boolean;
    wasHandedOver: boolean;
    
    endedAt: Date;
  };
}
```

---

# Notification Events

## notification.queued

Emitted when notification is queued for delivery.

```typescript
interface NotificationQueuedEvent extends IDomainEvent {
  eventType: 'notification.queued';
  payload: {
    notificationId: string;
    
    channel: NotificationChannel;
    recipientType: 'CUSTOMER' | 'STAFF';
    recipientId: string;
    
    templateCode: string;
    caseId?: string;
    
    queuedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Notification created |
| **Emitted By** | NotificationService.sendNotification() |
| **Subscribers** | AuditService |

---

## notification.sent

Emitted when notification is successfully delivered.

```typescript
interface NotificationSentEvent extends IDomainEvent {
  eventType: 'notification.sent';
  payload: {
    notificationId: string;
    
    channel: NotificationChannel;
    recipientType: 'CUSTOMER' | 'STAFF';
    recipientId: string;
    
    // Delivery details
    externalId?: string; // Provider message ID
    
    sentAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Email/WhatsApp/SMS delivered |
| **Emitted By** | NotificationService (after provider confirms) |
| **Subscribers** | AuditService |

---

## notification.failed

Emitted when notification delivery fails after all retries.

```typescript
interface NotificationFailedEvent extends IDomainEvent {
  eventType: 'notification.failed';
  payload: {
    notificationId: string;
    
    channel: NotificationChannel;
    recipientType: 'CUSTOMER' | 'STAFF';
    recipientId: string;
    
    // Failure details
    attempts: number;
    lastError: string;
    
    caseId?: string;
    
    failedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | All retry attempts exhausted |
| **Emitted By** | NotificationService.retryFailedNotifications() |
| **Subscribers** | AuditService, AlertService |

**Subscriber Actions:**
| Subscriber | Action |
|------------|--------|
| AlertService | Alert ops team about delivery failure |

---

# User Events

## user.created

Emitted when new staff user is created.

```typescript
interface UserCreatedEvent extends IDomainEvent {
  eventType: 'user.created';
  payload: {
    userId: string;
    employeeId: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    
    queueIds: string[];
    
    createdAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Admin creates user |
| **Emitted By** | UserService.create() |
| **Subscribers** | NotificationService, AuditService |

---

## user.updated

Emitted when user profile is updated.

```typescript
interface UserUpdatedEvent extends IDomainEvent {
  eventType: 'user.updated';
  payload: {
    userId: string;
    
    changes: {
      field: string;
      oldValue: unknown;
      newValue: unknown;
    }[];
    
    updatedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | User profile update |
| **Emitted By** | UserService.update() |
| **Subscribers** | AuditService |

---

## user.deactivated

Emitted when user is deactivated.

```typescript
interface UserDeactivatedEvent extends IDomainEvent {
  eventType: 'user.deactivated';
  payload: {
    userId: string;
    employeeId: string;
    email: string;
    
    // Reassignment needed
    activeCasesCount: number;
    
    deactivatedAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Admin deactivates user |
| **Emitted By** | UserService.deactivate() |
| **Subscribers** | CaseService, AuditService |

**Subscriber Actions:**
| Subscriber | Action |
|------------|--------|
| CaseService | Alert GRO if user has active cases |

---

## user.logged_in

Emitted when user logs in.

```typescript
interface UserLoggedInEvent extends IDomainEvent {
  eventType: 'user.logged_in';
  payload: {
    userId: string;
    employeeId: string;
    email: string;
    
    loginMethod: 'PASSWORD' | 'SSO';
    ipAddress: string;
    userAgent: string;
    
    loggedInAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Successful login |
| **Emitted By** | AuthService.login() |
| **Subscribers** | AuditService |

---

## user.logged_out

Emitted when user logs out.

```typescript
interface UserLoggedOutEvent extends IDomainEvent {
  eventType: 'user.logged_out';
  payload: {
    userId: string;
    
    loggedOutAt: Date;
  };
}
```

---

# Customer Session Events

## customer.otp_requested

Emitted when OTP is requested.

```typescript
interface OtpRequestedEvent extends IDomainEvent {
  eventType: 'customer.otp_requested';
  payload: {
    sessionId: string;
    mobile: string;
    channel: ChannelType;
    
    requestedAt: Date;
  };
}
```

---

## customer.authenticated

Emitted when customer successfully authenticates.

```typescript
interface CustomerAuthenticatedEvent extends IDomainEvent {
  eventType: 'customer.authenticated';
  payload: {
    sessionId: string;
    customerId: string;
    customerName: string;
    mobile: string;
    channel: ChannelType;
    
    authenticatedAt: Date;
  };
}
```

---

## customer.auth_failed

Emitted when authentication fails (wrong OTP, max attempts).

```typescript
interface CustomerAuthFailedEvent extends IDomainEvent {
  eventType: 'customer.auth_failed';
  payload: {
    sessionId: string;
    mobile: string;
    failureReason: 'INVALID_OTP' | 'EXPIRED_OTP' | 'MAX_ATTEMPTS';
    attemptCount: number;
    
    failedAt: Date;
  };
}
```

---

# Queue Events

## queue.threshold_exceeded

Emitted when queue has too many unassigned cases.

```typescript
interface QueueThresholdExceededEvent extends IDomainEvent {
  eventType: 'queue.threshold_exceeded';
  payload: {
    queueId: string;
    queueName: string;
    
    threshold: 'WARNING' | 'CRITICAL';
    unassignedCount: number;
    thresholdValue: number;
    
    exceededAt: Date;
  };
}
```

| Aspect | Details |
|--------|---------|
| **Trigger** | Queue monitoring job |
| **Emitted By** | QueueService (scheduled check) |
| **Subscribers** | NotificationService |

---

# Event Subscription Matrix

| Event | SlaService | NotifyService | AuditService | WebSocket | ReportService |
|-------|------------|---------------|--------------|-----------|---------------|
| case.created | ✓ | ✓ | ✓ | ✓ | |
| case.status_changed | ✓ | ✓ | ✓ | ✓ | |
| case.assigned | | ✓ | ✓ | ✓ | |
| case.picked | | | ✓ | ✓ | |
| case.escalated | | ✓ | ✓ | ✓ | |
| case.de_escalated | | ✓ | ✓ | ✓ | |
| case.resolved | ✓ | ✓ | ✓ | ✓ | ✓ |
| case.closed | ✓ | ✓ | ✓ | | ✓ |
| case.reopened | ✓ | ✓ | ✓ | | |
| sla.warning | | ✓ | | ✓ | |
| sla.breached | | ✓ | ✓ | ✓ | |
| sla.completed | | | ✓ | | ✓ |
| conversation.message_received | | | ✓ | ✓ | |
| conversation.message_sent | ✓ | | ✓ | | |
| notification.sent | | | ✓ | | |
| notification.failed | | | ✓ | | |
| user.created | | ✓ | ✓ | | |
| user.logged_in | | | ✓ | | |

---

## Summary

| Category | Events | Purpose |
|----------|--------|---------|
| **Case** | 10 | Track case lifecycle |
| **SLA** | 6 | SLA monitoring and alerts |
| **Conversation** | 6 | Chat flow tracking |
| **Notification** | 3 | Delivery tracking |
| **User** | 5 | User activity tracking |
| **Customer** | 3 | Authentication tracking |
| **Queue** | 1 | Capacity monitoring |
| **Total** | **34** | |

**Key Design Decisions:**
1. All events extend `IDomainEvent` base interface
2. Events are immutable once created
3. Async processing via event bus (fire and forget)
4. Each event has clear trigger and subscriber list
5. Events include all context needed by subscribers (avoid lookups)

---

*Document Version: 1.0*  
*Last Updated: 2026-11-21*  
*Status: Complete*
