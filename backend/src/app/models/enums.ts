/**
 * Database Enums for BNF Helpdesk
 * Maps directly to PostgreSQL ENUM types
 */

export enum UserRole {
    ADMIN = 'ADMIN',
    SUPERVISOR = 'SUPERVISOR',
    GRO = 'GRO',
    AGENT = 'AGENT',
}

export enum UserStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    SUSPENDED = 'SUSPENDED',
    PENDING_INVITATION = 'PENDING_INVITATION',
}

export enum CaseStatus {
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
    WITHDRAWN = 'WITHDRAWN',
}

export enum CasePriority {
    CRITICAL = 'CRITICAL',
    HIGH = 'HIGH',
    MEDIUM = 'MEDIUM',
    LOW = 'LOW',
}

export enum ChannelType {
    WHATSAPP = 'WHATSAPP',
    WEB_CHAT = 'WEB_CHAT',
    EMPLOYEE_PORTAL = 'EMPLOYEE_PORTAL',
}

export enum SenderType {
    CUSTOMER = 'CUSTOMER',
    AGENT = 'AGENT',
    SYSTEM = 'SYSTEM',
    AI = 'AI',
}

export enum MessageType {
    TEXT = 'TEXT',
    IMAGE = 'IMAGE',
    DOCUMENT = 'DOCUMENT',
    TEMPLATE = 'TEMPLATE',
}

export enum SlaType {
    ACKNOWLEDGEMENT = 'ACKNOWLEDGEMENT',
    FIRST_RESPONSE = 'FIRST_RESPONSE',
    RESOLUTION = 'RESOLUTION',
    REGULATORY = 'REGULATORY',
}

export enum SlaStatus {
    PENDING = 'PENDING',
    MET = 'MET',
    BREACHED = 'BREACHED',
}

export enum SlaState {
    GREEN = 'GREEN',
    YELLOW = 'YELLOW',
    RED = 'RED',
}

export enum NotificationChannel {
    EMAIL = 'EMAIL',
    WHATSAPP = 'WHATSAPP',
    SMS = 'SMS',
    IN_APP = 'IN_APP',
}

export enum NotificationStatus {
    PENDING = 'PENDING',
    SENT = 'SENT',
    DELIVERED = 'DELIVERED',
    FAILED = 'FAILED',
}

export enum EscalationType {
    ESCALATION = 'ESCALATION',
    DE_ESCALATION = 'DE_ESCALATION',
}

export enum EscalationTrigger {
    MANUAL = 'MANUAL',
    SLA_BREACH = 'SLA_BREACH',
    SENSITIVE_CASE = 'SENSITIVE_CASE',
    REPEATED_REOPEN = 'REPEATED_REOPEN',
}

export enum AuditAction {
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
    MESSAGE_SENT = 'MESSAGE_SENT',
    SETTING_CHANGE = 'SETTING_CHANGE',
}

export enum AssignmentType {
    QUEUE_ASSIGNMENT = 'QUEUE_ASSIGNMENT',
    USER_ASSIGNMENT = 'USER_ASSIGNMENT',
    REASSIGNMENT = 'REASSIGNMENT',
    AUTO_ASSIGNMENT = 'AUTO_ASSIGNMENT',
    ESCALATION_TRANSFER = 'ESCALATION_TRANSFER',
    DE_ESCALATION_TRANSFER = 'DE_ESCALATION_TRANSFER',
}

export enum NotificationPriority {
    CRITICAL = 'CRITICAL',
    HIGH = 'HIGH',
    MEDIUM = 'MEDIUM',
    LOW = 'LOW',
}

export enum SettingDataType {
    STRING = 'STRING',
    NUMBER = 'NUMBER',
    BOOLEAN = 'BOOLEAN',
    JSON = 'JSON',
}

export enum UploaderType {
    CUSTOMER = 'CUSTOMER',
    AGENT = 'AGENT',
    SYSTEM = 'SYSTEM',
}

export enum AttachmentSourceChannel {
    WEB_CHAT = 'WEB_CHAT',
    WHATSAPP = 'WHATSAPP',
    EMAIL = 'EMAIL',
    EMPLOYEE_PORTAL = 'EMPLOYEE_PORTAL',
}

/**
 * Investigation Finding Types for structured investigation notes
 * Used for audit trail and regulatory reporting
 */
export enum InvestigationFindingType {
    ROOT_CAUSE = 'ROOT_CAUSE', // What caused the issue
    EVIDENCE = 'EVIDENCE', // Evidence collected (transaction IDs, screenshots, etc.)
    ACTION_TAKEN = 'ACTION_TAKEN', // What action was taken to resolve
    INTERNAL_COORDINATION = 'INTERNAL_COORDINATION', // Which internal team helped
    CUSTOMER_COMMUNICATION = 'CUSTOMER_COMMUNICATION', // Communication with customer
    APPROVAL = 'APPROVAL', // Approval from supervisor/manager
    FOLLOW_UP = 'FOLLOW_UP', // Follow-up notes
    GENERAL = 'GENERAL', // General investigation notes
}

/**
 * Conversation Resolution Types for Executive Analytics
 * Tracks how a conversation was resolved
 */
export enum ConversationResolutionType {
    AI_RESOLVED = 'AI_RESOLVED', // Fully handled by AI, no human intervention
    AGENT_RESOLVED = 'AGENT_RESOLVED', // Handed over to and resolved by agent
    ESCALATED = 'ESCALATED', // Escalated to GRO/supervisor
    ABANDONED = 'ABANDONED', // Customer left without resolution
    ONGOING = 'ONGOING', // Still active
}
