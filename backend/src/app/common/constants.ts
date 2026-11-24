export const USER_ROLES = {
    CUSTOMER: 'customer',
    AGENT: 'agent',
    SUPERVISOR: 'supervisor',
    GRO: 'gro',
    ADMIN: 'admin',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const CASE_STATUS = {
    NEW: 'new',
    OPEN: 'open',
    IN_PROGRESS: 'in_progress',
    PENDING_CUSTOMER: 'pending_customer',
    PENDING_INTERNAL: 'pending_internal',
    ESCALATED: 'escalated',
    RESOLVED: 'resolved',
    CLOSED: 'closed',
    WITHDRAWN: 'withdrawn',
} as const;

export type CaseStatus = (typeof CASE_STATUS)[keyof typeof CASE_STATUS];

export const CASE_PRIORITY = {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    CRITICAL: 'critical',
} as const;

export type CasePriority = (typeof CASE_PRIORITY)[keyof typeof CASE_PRIORITY];

export const ESCALATION_LEVEL = {
    LEVEL_0: 0,
    LEVEL_1: 1,
    LEVEL_2: 2,
    LEVEL_3: 3,
} as const;

export type EscalationLevel = (typeof ESCALATION_LEVEL)[keyof typeof ESCALATION_LEVEL];

export const CHANNEL = {
    WEB: 'web',
    WHATSAPP: 'whatsapp',
    PORTAL: 'portal',
} as const;

export type Channel = (typeof CHANNEL)[keyof typeof CHANNEL];

export const CONVERSATION_STATUS = {
    ACTIVE: 'active',
    AI_HANDLING: 'ai_handling',
    HUMAN_HANDLING: 'human_handling',
    HANDOVER_PENDING: 'handover_pending',
    CLOSED: 'closed',
} as const;

export type ConversationStatus = (typeof CONVERSATION_STATUS)[keyof typeof CONVERSATION_STATUS];

export const MESSAGE_TYPE = {
    TEXT: 'text',
    IMAGE: 'image',
    DOCUMENT: 'document',
    SYSTEM: 'system',
    QUICK_REPLY: 'quick_reply',
} as const;

export type MessageType = (typeof MESSAGE_TYPE)[keyof typeof MESSAGE_TYPE];

export const SENDER_TYPE = {
    CUSTOMER: 'customer',
    AI: 'ai',
    AGENT: 'agent',
    SYSTEM: 'system',
} as const;

export type SenderType = (typeof SENDER_TYPE)[keyof typeof SENDER_TYPE];

export const SLA_TYPE = {
    RESPONSE: 'response',
    RESOLUTION: 'resolution',
} as const;

export type SlaType = (typeof SLA_TYPE)[keyof typeof SLA_TYPE];

export const SLA_STATUS = {
    NOT_STARTED: 'not_started',
    RUNNING: 'running',
    PAUSED: 'paused',
    WARNING: 'warning',
    BREACHED: 'breached',
    MET: 'met',
} as const;

export type SlaStatus = (typeof SLA_STATUS)[keyof typeof SLA_STATUS];

export const NOTIFICATION_TYPE = {
    SMS: 'sms',
    EMAIL: 'email',
    IN_APP: 'in_app',
    PUSH: 'push',
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];

export const AUDIT_ACTION = {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LOGIN: 'login',
    LOGOUT: 'logout',
    STATUS_CHANGE: 'status_change',
    ASSIGNMENT: 'assignment',
    ESCALATION: 'escalation',
} as const;

export type AuditAction = (typeof AUDIT_ACTION)[keyof typeof AUDIT_ACTION];

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export const AUTH_CONFIG = {
    BCRYPT_ROUNDS: 12,
    PASSWORD_RESET_EXPIRY_HOURS: 1,
    MAX_PASSWORD_RESET_REQUESTS_PER_HOUR: 3,
} as const;
