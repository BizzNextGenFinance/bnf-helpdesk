import { User } from './User';
import { Queue } from './Queue';
import { QueueMember } from './QueueMember';
import { QueueCategory } from './QueueCategory';
import { Category } from './Category';
import { CategoryMember } from './CategoryMember';
import { SlaConfig } from './SlaConfig';
import { Case } from './Case';
import { Conversation } from './Conversation';
import { Message } from './Message';
import { CaseSlaRecord } from './CaseSlaRecord';
import { SlaPauseHistory } from './SlaPauseHistory';
import { CaseStatusHistory } from './CaseStatusHistory';
import { CaseAssignmentHistory } from './CaseAssignmentHistory';
import { EscalationHistory } from './EscalationHistory';
import { NotificationTemplate } from './NotificationTemplate';
import { Notification } from './Notification';
import { InAppNotification } from './InAppNotification';
import { Attachment } from './Attachment';
import { AuditLog } from './AuditLog';
import { Session } from './Session';
import { PasswordResetToken } from './PasswordResetToken';
import { CaseNote } from './CaseNote';
import { InvestigationNote } from './InvestigationNote';
import { AgentPresence } from './AgentPresence';
import { Document } from './Document';

export function setupAssociations(): void {
    // User <-> Queue (Many-to-Many through QueueMember)
    User.belongsToMany(Queue, {
        through: QueueMember,
        foreignKey: 'userId',
        otherKey: 'queueId',
        as: 'queues',
    });
    Queue.belongsToMany(User, {
        through: QueueMember,
        foreignKey: 'queueId',
        otherKey: 'userId',
        as: 'members',
    });

    // QueueMember associations
    QueueMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    QueueMember.belongsTo(Queue, { foreignKey: 'queueId', as: 'queue' });
    QueueMember.belongsTo(User, { foreignKey: 'addedBy', as: 'addedByUser' });

    // Queue <-> Category (Many-to-Many through QueueCategory)
    Queue.belongsToMany(Category, {
        through: QueueCategory,
        foreignKey: 'queueId',
        otherKey: 'categoryId',
        as: 'categories',
    });
    Category.belongsToMany(Queue, {
        through: QueueCategory,
        foreignKey: 'categoryId',
        otherKey: 'queueId',
        as: 'queues',
    });
    QueueCategory.belongsTo(Queue, { foreignKey: 'queueId', as: 'queue' });
    QueueCategory.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

    // Category self-reference (parent-child)
    Category.belongsTo(Category, { foreignKey: 'parentId', as: 'parent' });
    Category.hasMany(Category, { foreignKey: 'parentId', as: 'subcategories' });
    Category.belongsTo(Queue, { foreignKey: 'defaultQueueId', as: 'defaultQueue' });

    // Category <-> User (Many-to-Many through CategoryMember)
    // Agents are assigned to parent categories
    Category.belongsToMany(User, {
        through: CategoryMember,
        foreignKey: 'categoryId',
        otherKey: 'userId',
        as: 'assignedAgents',
    });
    User.belongsToMany(Category, {
        through: CategoryMember,
        foreignKey: 'userId',
        otherKey: 'categoryId',
        as: 'assignedCategories',
    });
    CategoryMember.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
    CategoryMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    CategoryMember.belongsTo(User, { foreignKey: 'addedBy', as: 'addedByUser' });

    // SlaConfig -> Category
    SlaConfig.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
    Category.hasMany(SlaConfig, { foreignKey: 'categoryId', as: 'slaConfigs' });

    // Case associations
    Case.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
    Case.belongsTo(Queue, { foreignKey: 'assignedQueueId', as: 'assignedQueue' });
    Case.belongsTo(User, { foreignKey: 'assignedTo', as: 'assignee' });
    Case.belongsTo(User, { foreignKey: 'escalatedBy', as: 'escalatedByUser' });
    Case.belongsTo(User, { foreignKey: 'resolvedBy', as: 'resolvedByUser' });
    Case.belongsTo(User, { foreignKey: 'closedBy', as: 'closedByUser' });
    Case.belongsTo(User, { foreignKey: 'resolutionSubmittedBy', as: 'resolutionSubmittedByUser' });
    Case.belongsTo(User, { foreignKey: 'approvedBy', as: 'approvedByUser' });

    Category.hasMany(Case, { foreignKey: 'categoryId', as: 'cases' });
    Queue.hasMany(Case, { foreignKey: 'assignedQueueId', as: 'cases' });
    User.hasMany(Case, { foreignKey: 'assignedTo', as: 'assignedCases' });

    // Conversation associations
    Conversation.belongsTo(Case, { foreignKey: 'caseId', as: 'case' });
    Conversation.belongsTo(User, { foreignKey: 'handledBy', as: 'handler' });
    Case.hasOne(Conversation, { foreignKey: 'caseId', as: 'conversation' });
    User.hasMany(Conversation, { foreignKey: 'handledBy', as: 'handledConversations' });

    // Message associations
    Message.belongsTo(Conversation, { foreignKey: 'conversationId', as: 'conversation' });
    Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
    Message.belongsTo(NotificationTemplate, { foreignKey: 'templateId', as: 'template' });
    Conversation.hasMany(Message, { foreignKey: 'conversationId', as: 'messages' });

    // CaseSlaRecord associations
    CaseSlaRecord.belongsTo(Case, { foreignKey: 'caseId', as: 'case' });
    Case.hasMany(CaseSlaRecord, { foreignKey: 'caseId', as: 'slaRecords' });

    // SlaPauseHistory associations
    SlaPauseHistory.belongsTo(CaseSlaRecord, { foreignKey: 'caseSlaId', as: 'caseSla' });
    SlaPauseHistory.belongsTo(User, { foreignKey: 'pausedBy', as: 'pausedByUser' });
    SlaPauseHistory.belongsTo(User, { foreignKey: 'resumedBy', as: 'resumedByUser' });
    CaseSlaRecord.hasMany(SlaPauseHistory, { foreignKey: 'caseSlaId', as: 'pauseHistory' });

    // CaseStatusHistory associations
    CaseStatusHistory.belongsTo(Case, { foreignKey: 'caseId', as: 'case' });
    CaseStatusHistory.belongsTo(User, { foreignKey: 'changedBy', as: 'changedByUser' });
    Case.hasMany(CaseStatusHistory, { foreignKey: 'caseId', as: 'statusHistory' });

    // CaseAssignmentHistory associations
    CaseAssignmentHistory.belongsTo(Case, { foreignKey: 'caseId', as: 'case' });
    CaseAssignmentHistory.belongsTo(Queue, { foreignKey: 'fromQueueId', as: 'fromQueue' });
    CaseAssignmentHistory.belongsTo(Queue, { foreignKey: 'toQueueId', as: 'toQueue' });
    CaseAssignmentHistory.belongsTo(User, { foreignKey: 'fromUserId', as: 'fromUser' });
    CaseAssignmentHistory.belongsTo(User, { foreignKey: 'toUserId', as: 'toUser' });
    CaseAssignmentHistory.belongsTo(User, { foreignKey: 'assignedBy', as: 'assignedByUser' });
    Case.hasMany(CaseAssignmentHistory, { foreignKey: 'caseId', as: 'assignmentHistory' });

    // EscalationHistory associations
    EscalationHistory.belongsTo(Case, { foreignKey: 'caseId', as: 'case' });
    EscalationHistory.belongsTo(User, { foreignKey: 'fromUserId', as: 'fromUser' });
    EscalationHistory.belongsTo(User, { foreignKey: 'toUserId', as: 'toUser' });
    Case.hasMany(EscalationHistory, { foreignKey: 'caseId', as: 'escalationHistory' });

    // Notification associations
    Notification.belongsTo(NotificationTemplate, { foreignKey: 'templateId', as: 'template' });
    Notification.belongsTo(Case, { foreignKey: 'caseId', as: 'case' });
    Case.hasMany(Notification, { foreignKey: 'caseId', as: 'notifications' });

    // InAppNotification associations
    InAppNotification.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    InAppNotification.belongsTo(Case, { foreignKey: 'caseId', as: 'case' });
    User.hasMany(InAppNotification, { foreignKey: 'userId', as: 'inAppNotifications' });

    // Attachment associations
    Attachment.belongsTo(Case, { foreignKey: 'caseId', as: 'case' });
    Attachment.belongsTo(Message, { foreignKey: 'messageId', as: 'message' });
    Attachment.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader' });
    Case.hasMany(Attachment, { foreignKey: 'caseId', as: 'attachments' });
    Message.hasMany(Attachment, { foreignKey: 'messageId', as: 'attachments' });

    // AuditLog associations
    AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    User.hasMany(AuditLog, { foreignKey: 'userId', as: 'auditLogs' });

    // Session associations
    Session.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    User.hasMany(Session, { foreignKey: 'userId', as: 'sessions' });

    // PasswordResetToken associations
    PasswordResetToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    User.hasMany(PasswordResetToken, { foreignKey: 'userId', as: 'passwordResetTokens' });

    // CaseNote associations
    CaseNote.belongsTo(Case, { foreignKey: 'caseId', as: 'case' });
    CaseNote.belongsTo(User, { foreignKey: 'createdBy', as: 'createdByUser' });
    Case.hasMany(CaseNote, { foreignKey: 'caseId', as: 'notes' });
    User.hasMany(CaseNote, { foreignKey: 'createdBy', as: 'caseNotes' });

    // InvestigationNote associations
    InvestigationNote.belongsTo(Case, { foreignKey: 'caseId', as: 'case' });
    InvestigationNote.belongsTo(User, { foreignKey: 'createdBy', as: 'createdByUser' });
    InvestigationNote.belongsTo(User, { foreignKey: 'updatedBy', as: 'updatedByUser' });
    InvestigationNote.belongsTo(User, { foreignKey: 'approvedBy', as: 'approvedByUser' });
    Case.hasMany(InvestigationNote, { foreignKey: 'caseId', as: 'investigationNotes' });
    User.hasMany(InvestigationNote, { foreignKey: 'createdBy', as: 'createdInvestigationNotes' });

    // AgentPresence associations
    AgentPresence.belongsTo(User, { foreignKey: 'userId', as: 'user' });
    User.hasOne(AgentPresence, { foreignKey: 'userId', as: 'presence' });

    // Document associations
    Document.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader' });
    User.hasMany(Document, { foreignKey: 'uploadedBy', as: 'documents' });
}
