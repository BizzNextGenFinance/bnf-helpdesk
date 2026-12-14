export * from './BaseRepository';
export * from './UserRepository';
export * from './QueueRepository';
export * from './QueueMemberRepository';
export * from './CategoryRepository';
export * from './CategoryMemberRepository';
export * from './CaseRepository';
export * from './ConversationRepository';
export * from './MessageRepository';
export * from './CaseSlaRepository';
export * from './SlaConfigRepository';
export * from './NotificationRepository';
export * from './InAppNotificationRepository';
export * from './NotificationTemplateRepository';
export * from './AuditLogRepository';
export * from './SystemSettingRepository';
export * from './HolidayRepository';
export * from './CaseStatusHistoryRepository';
export * from './CaseAssignmentHistoryRepository';
export * from './EscalationHistoryRepository';
export * from './SessionRepository';
export * from './PasswordResetTokenRepository';
export * from './CaseNoteRepository';
export * from './InvestigationNoteRepository';
export * from './AgentPresenceRepository';
export * from './ResponseTemplateRepository';
export * from './AttachmentRepository';
export * from './CustomerRepository';
export * from './DocumentRepository';

import { userRepository } from './UserRepository';
import { queueRepository } from './QueueRepository';
import { queueMemberRepository } from './QueueMemberRepository';
import { categoryRepository } from './CategoryRepository';
import { categoryMemberRepository } from './CategoryMemberRepository';
import { caseRepository } from './CaseRepository';
import { conversationRepository } from './ConversationRepository';
import { messageRepository } from './MessageRepository';
import { caseSlaRepository } from './CaseSlaRepository';
import { slaConfigRepository } from './SlaConfigRepository';
import { notificationRepository } from './NotificationRepository';
import { inAppNotificationRepository } from './InAppNotificationRepository';
import { notificationTemplateRepository } from './NotificationTemplateRepository';
import { auditLogRepository } from './AuditLogRepository';
import { systemSettingRepository } from './SystemSettingRepository';
import { holidayRepository } from './HolidayRepository';
import { caseStatusHistoryRepository } from './CaseStatusHistoryRepository';
import { caseAssignmentHistoryRepository } from './CaseAssignmentHistoryRepository';
import { escalationHistoryRepository } from './EscalationHistoryRepository';
import { sessionRepository } from './SessionRepository';
import { passwordResetTokenRepository } from './PasswordResetTokenRepository';
import { caseNoteRepository } from './CaseNoteRepository';
import { investigationNoteRepository } from './InvestigationNoteRepository';
import { agentPresenceRepository } from './AgentPresenceRepository';
import { responseTemplateRepository } from './ResponseTemplateRepository';
import { attachmentRepository } from './AttachmentRepository';
import { customerRepository } from './CustomerRepository';
import { documentRepository } from './DocumentRepository';

export const repositories = {
    user: userRepository,
    queue: queueRepository,
    queueMember: queueMemberRepository,
    category: categoryRepository,
    categoryMember: categoryMemberRepository,
    case: caseRepository,
    conversation: conversationRepository,
    message: messageRepository,
    caseSla: caseSlaRepository,
    slaConfig: slaConfigRepository,
    notification: notificationRepository,
    inAppNotification: inAppNotificationRepository,
    notificationTemplate: notificationTemplateRepository,
    auditLog: auditLogRepository,
    systemSetting: systemSettingRepository,
    holiday: holidayRepository,
    caseStatusHistory: caseStatusHistoryRepository,
    caseAssignmentHistory: caseAssignmentHistoryRepository,
    escalationHistory: escalationHistoryRepository,
    session: sessionRepository,
    passwordResetToken: passwordResetTokenRepository,
    caseNote: caseNoteRepository,
    investigationNote: investigationNoteRepository,
    agentPresence: agentPresenceRepository,
    responseTemplate: responseTemplateRepository,
    attachment: attachmentRepository,
    customer: customerRepository,
    document: documentRepository,
};
