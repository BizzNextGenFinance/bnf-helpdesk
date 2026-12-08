import {
    UserRole,
    SenderType,
    MessageType,
    CaseStatus,
    CasePriority,
    ChannelType,
} from '../models';

export enum AgentStatus {
    AVAILABLE = 'AVAILABLE',
    BUSY = 'BUSY',
    AWAY = 'AWAY',
    OFFLINE = 'OFFLINE',
}

export interface SocketUser {
    id: string;
    email: string;
    role: UserRole;
    name: string;
}

export interface ChatMessagePayload {
    caseId: string;
    conversationId?: string;
    content: string;
    type: MessageType;
    isInternal?: boolean;
}

export interface ChatMessageEvent {
    id: string;
    caseId: string;
    conversationId: string;
    content: string;
    type: MessageType;
    sender: {
        id: string | null;
        name: string;
        type: SenderType;
    };
    isInternal: boolean;
    createdAt: Date;
}

export interface MessageNewEvent {
    id: string;
    caseId: string;
    conversationId: string;
    content: string;
    messageType: MessageType;
    senderType: SenderType;
    senderName: string;
    timestamp: Date;
    attachments?: {
        id: string;
        fileName: string;
        sizeBytes: number;
        downloadUrl: string;
    }[];
}

export interface TypingEvent {
    caseId: string;
    conversationId: string;
    userId: string;
    userName: string;
    isTyping: boolean;
}

export interface ReadReceiptEvent {
    caseId: string;
    conversationId: string;
    messageId: string;
    userId: string;
    readAt: Date;
}

export interface AIResponseEvent {
    caseId: string;
    conversationId: string;
    messageId: string;
    content: string;
    isComplete: boolean;
    intent?: string;
    confidence?: number;
    requiresHandover?: boolean;
    handoverReason?: string;
}

export interface CaseBasicInfo {
    id: string;
    caseNumber: string;
    customerName: string;
    status: CaseStatus;
    priority: CasePriority;
}

export interface CaseEvent {
    caseId: string;
    caseNumber: string;
    customerId: string;
    customerName: string;
    customerMobile: string;
    status: CaseStatus;
    priority: CasePriority;
    channel: ChannelType;
    queueId: string | null;
    queueName: string | null;
    agentId: string | null;
    agentName: string | null;
    categoryId: string | null;
    categoryName: string | null;
    isEscalated: boolean;
    isSensitive: boolean;
    updatedAt: Date;
}

export interface CaseAssignmentEvent {
    caseId: string;
    caseNumber: string;
    agentId: string;
    agentName: string;
    previousAgentId: string | null;
    previousAgentName: string | null;
    assignedBy: string;
    assignedByName: string;
    timestamp: Date;
}

export interface CaseEscalationEvent {
    caseId: string;
    caseNumber: string;
    escalatedBy: string;
    escalatedByName: string;
    escalateTo: 'GRO';
    reason: string;
    newAgentId: string | null;
    newAgentName: string | null;
    newQueueId: string | null;
    newQueueName: string | null;
    escalationCount: number;
    timestamp: Date;
}

export interface CaseNoteEvent {
    caseId: string;
    caseNumber: string;
    noteId: string;
    content: string;
    isInternal: boolean;
    createdBy: string;
    createdByName: string;
    timestamp: Date;
}

export interface QueueCaseEvent {
    queueId: string;
    queueName: string;
    caseId: string;
    caseNumber: string;
    customerName: string;
    status: CaseStatus;
    priority: CasePriority;
    channel: ChannelType;
    createdAt: Date;
}

export interface QueueStatsEvent {
    queueId: string;
    queueName: string;
    totalCases: number;
    newCases: number;
    inProgressCases: number;
    escalatedCases: number;
    avgWaitTimeMinutes: number;
    onlineAgents: number;
    availableAgents: number;
}

export interface PresenceEvent {
    userId: string;
    userName: string;
    role: UserRole;
    status: AgentStatus;
    activeCaseCount?: number;
    lastSeen?: Date;
}

export interface SLAWarningEvent {
    caseId: string;
    caseNumber: string;
    slaType: 'ACKNOWLEDGEMENT' | 'FIRST_RESPONSE' | 'RESOLUTION' | 'REGULATORY';
    dueAt: Date;
    remainingMinutes: number;
    agentId: string | null;
    agentName: string | null;
    groId: string | null;
}

export interface SLABreachEvent {
    caseId: string;
    caseNumber: string;
    slaType: 'ACKNOWLEDGEMENT' | 'FIRST_RESPONSE' | 'RESOLUTION' | 'REGULATORY';
    dueAt: Date;
    breachedAt: Date;
    agentId: string | null;
    agentName: string | null;
    queueId: string | null;
}

export interface SocketError {
    code: string;
    message: string;
    details?: Record<string, unknown>;
}

export interface ChatHistoryRequest {
    caseId: string;
    beforeId?: string;
    limit?: number;
}

export interface ChatHistoryResponse {
    caseId: string;
    messages: ChatMessageEvent[];
    hasMore: boolean;
    oldestId: string | null;
}

export interface CaseDetailEvent {
    caseId: string;
    caseNumber: string;
    customerId: string;
    customerName: string;
    customerMobile: string;
    customerEmail: string | null;
    loanAccountNumber: string | null;
    status: CaseStatus;
    priority: CasePriority;
    channel: ChannelType;
    isEscalated: boolean;
    isSensitive: boolean;
    escalationCount: number;
    reopenCount: number;
    category: { id: string; code: string; name: string } | null;
    assignedQueue: { id: string; code: string; name: string } | null;
    assignedAgent: { id: string; name: string; email: string } | null;
    resolutionSummary: string | null;
    resolutionAction: string | null;
    resolvedAt: Date | null;
    closedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface OnlineAgentsResponse {
    agents: PresenceEvent[];
    queueId?: string;
}

export interface ClientToServerEvents {
    'chat:join': (data: { caseId: string }) => void;
    'chat:leave': (data: { caseId: string }) => void;
    'chat:message': (
        data: ChatMessagePayload,
        callback?: (response: { success: boolean; messageId?: string; error?: string }) => void
    ) => void;
    'chat:typing': (data: { caseId: string; conversationId?: string; isTyping: boolean }) => void;
    'chat:read': (data: { caseId: string; conversationId: string; messageId: string }) => void;
    'chat:history': (
        data: ChatHistoryRequest,
        callback?: (response: ChatHistoryResponse | { error: string }) => void
    ) => void;

    'case:subscribe': (data: { caseId: string }) => void;
    'case:unsubscribe': (data: { caseId: string }) => void;
    'case:get-details': (
        data: { caseId: string },
        callback?: (response: CaseDetailEvent | { error: string }) => void
    ) => void;

    'presence:status': (data: { status: AgentStatus }) => void;
    'presence:heartbeat': () => void;
    'presence:get-online': (
        data: { queueId?: string },
        callback?: (response: OnlineAgentsResponse | { error: string }) => void
    ) => void;

    'queue:join': (data: { queueId: string }) => void;
    'queue:leave': (data: { queueId: string }) => void;
    'queue:get-stats': (
        data: { queueId: string },
        callback?: (response: QueueStatsEvent | { error: string }) => void
    ) => void;

    'join:document': (data: { documentId: string }) => void;
    'leave:document': (data: { documentId: string }) => void;
}

export interface ServerToClientEvents {
    'chat:message': (data: ChatMessageEvent) => void;
    'chat:typing': (data: TypingEvent) => void;
    'chat:read': (data: ReadReceiptEvent) => void;
    'chat:ai-response': (data: AIResponseEvent) => void;
    'chat:history': (data: ChatHistoryResponse) => void;

    'message:new': (data: MessageNewEvent) => void;

    'case:created': (data: CaseEvent) => void;
    'case:updated': (data: CaseEvent) => void;
    'case:assigned': (data: CaseAssignmentEvent) => void;
    'case:escalated': (data: CaseEscalationEvent) => void;
    'case:note-added': (data: CaseNoteEvent) => void;
    'case:details': (data: CaseDetailEvent) => void;

    'queue:case-added': (data: QueueCaseEvent) => void;
    'queue:case-removed': (data: QueueCaseEvent) => void;
    'queue:stats-updated': (data: QueueStatsEvent) => void;

    'presence:user-online': (data: PresenceEvent) => void;
    'presence:user-offline': (data: PresenceEvent) => void;
    'presence:status-changed': (data: PresenceEvent) => void;
    'presence:online-list': (data: OnlineAgentsResponse) => void;

    'notification:sla-warning': (data: SLAWarningEvent) => void;
    'notification:sla-breach': (data: SLABreachEvent) => void;

    'document:status': (data: {
        documentId: string;
        status: 'PROCESSING' | 'COMPLETED' | 'FAILED';
        chunkCount: number | null;
        errorMessage: string | null;
        processedAt: string;
    }) => void;

    error: (data: SocketError) => void;
}

export interface InterServerEvents {
    ping: () => void;
}

export interface SocketData {
    user: SocketUser;
    joinedRooms: Set<string>;
    connectedAt: Date;
    lastHeartbeat: Date;
}

export const ROOM_PREFIX = {
    CASE: 'case:',
    QUEUE: 'queue:',
    USER: 'user:',
    ROLE: 'role:',
    DOCUMENT: 'document:',
} as const;

export const PRESENCE_TIMEOUT_MS = 5 * 60 * 1000;
export const HEARTBEAT_INTERVAL_MS = 30 * 1000;
