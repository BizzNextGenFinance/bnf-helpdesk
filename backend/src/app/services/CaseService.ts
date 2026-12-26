import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import {
    Case,
    CaseStatus,
    CasePriority,
    ChannelType,
    AssignmentType,
    EscalationType,
    EscalationTrigger,
    UserRole,
    UserStatus,
    Category,
    Queue,
    User,
    Conversation,
    Message,
    SenderType,
    MessageType,
    Attachment,
    UploaderType,
    AttachmentSourceChannel,
    CaseSlaRecord,
    SlaStatus,
    SlaState,
    SlaType,
    AgentPresence,
    AgentPresenceStatus,
    InvestigationFindingType,
} from '../models';
import {
    caseRepository,
    categoryRepository,
    queueRepository,
    queueMemberRepository,
    categoryMemberRepository,
    caseStatusHistoryRepository,
    caseAssignmentHistoryRepository,
    escalationHistoryRepository,
    caseNoteRepository,
    investigationNoteRepository,
    userRepository,
    attachmentRepository,
    conversationRepository,
    messageRepository,
    caseSlaRepository,
    PaginatedResult,
    PaginationParams,
    CaseFilterDto as RepoFilterDto,
} from '../repositories';
import { NotFound, BusinessError, Forbidden } from '../common/error';
import {
    isValidTransition,
    getValidTransitions,
    isTerminalStatus,
    isClosedStatus,
    ACTIVE_STATUSES,
} from '../common/utils/caseStateMachine';
import { UPLOAD_DIR, UploadedFile, validateUploadedFile } from '../common/utils/fileUtils';
import { Op } from 'sequelize';
import { sequelize } from '../connections/database';
import { redis } from '../connections/redis';
import logger from '../common/logger';
import { socketService } from './SocketService';
import { channelRouter, OutboundMessage } from '../channels';
import {
    CaseEvent,
    CaseAssignmentEvent,
    CaseEscalationEvent,
    CaseNoteEvent,
} from '../websocket/types';
import { emitNotificationEvent } from '../events/notificationEvents';
import { aiService } from './AIService';

export interface CreateCaseDto {
    customerId?: string;
    customerName: string;
    customerMobile: string;
    customerEmail?: string;
    loanAccountNumber?: string;
    categoryId: string;
    priority?: CasePriority;
    channel: ChannelType;
    isSensitive?: boolean;
    sessionId?: string; // For linking conversation BEFORE auto-assign
}

export interface UpdateCaseDto {
    customerName?: string;
    customerEmail?: string;
    loanAccountNumber?: string;
    categoryId?: string;
    priority?: CasePriority;
    isSensitive?: boolean;
}

export interface CaseFilterDto {
    status?: CaseStatus | CaseStatus[];
    priority?: CasePriority | CasePriority[];
    channel?: ChannelType;
    queueId?: string;
    agentId?: string;
    categoryId?: string;
    customerId?: string;
    customerMobile?: string;
    isEscalated?: boolean;
    isSensitive?: boolean;
    dateFrom?: Date;
    dateTo?: Date;
    search?: string;
    // For GRO: include unassigned escalated cases in this queue
    orUnassignedEscalatedInQueue?: string;
}

export interface ResolveCaseDto {
    resolutionSummary: string;
    resolutionAction?: string;
}

export interface EscalateCaseDto {
    reason: string;
    escalateTo?: 'GRO';
}

export interface AddNoteDto {
    content: string;
    isInternal?: boolean;
}

export type { UploadedFile };

export interface AttachmentInfo {
    id: string;
    fileName: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    downloadUrl: string;
}

if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export interface UserBasicInfo {
    id: string;
    firstName: string;
    lastName: string;
    role?: UserRole;
}

export interface QueueBasicInfo {
    id: string;
    code: string;
    name: string;
}

export interface CategoryBasicInfo {
    id: string;
    code: string;
    name: string;
}

export interface CaseResponse {
    id: string;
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
    humanHandover: boolean;
    escalationCount: number;
    escalationReason: string | null;
    reopenCount: number;
    category: CategoryBasicInfo | null;
    assignedQueue: QueueBasicInfo | null;
    assignedAgent: UserBasicInfo | null;
    resolutionSummary: string | null;
    resolutionAction: string | null;
    resolutionSubmittedAt: Date | null;
    resolutionSubmittedBy: UserBasicInfo | null;
    approvedAt: Date | null;
    approvedBy: UserBasicInfo | null;
    rejectionReason: string | null;
    resolvedAt: Date | null;
    resolvedBy: UserBasicInfo | null;
    closedAt: Date | null;
    closedBy: UserBasicInfo | null;
    createdAt: Date;
    updatedAt: Date;
    unreadCount?: number;
}

export interface CaseNoteResponse {
    id: string;
    content: string;
    isInternal: boolean;
    createdBy: UserBasicInfo;
    createdAt: Date;
}

export interface CaseHistoryEntry {
    id: string;
    type: 'STATUS_CHANGE' | 'ASSIGNMENT' | 'ESCALATION' | 'NOTE_ADDED';
    description: string;
    fromValue: string | null;
    toValue: string | null;
    performedBy: UserBasicInfo | null;
    isSystem: boolean;
    metadata: Record<string, unknown> | null;
    timestamp: Date;
}

export interface CaseSummary {
    id: string;
    caseNumber: string;
    customerName: string;
    priority: CasePriority;
    status: CaseStatus;
    categoryName: string | null;
    waitingMinutes?: number;
    slaMinutesRemaining?: number;
}

export interface AgentDashboardStats {
    alerts: {
        customersWaiting: {
            count: number;
            oldestWaitMinutes: number | null;
            cases: CaseSummary[];
        };
        slaBreached: {
            count: number;
            cases: CaseSummary[];
        };
        slaAtRisk: {
            count: number;
            nearestBreachMinutes: number | null;
            cases: CaseSummary[];
        };
    };
    workload: {
        total: number;
        byStatus: Record<string, number>;
        byPriority: Record<string, number>;
    };
    todayStats: {
        received: number;
        resolved: number;
        avgResponseMinutes: number | null;
    };
    unassignedInMyQueues: {
        count: number;
        cases: CaseSummary[];
    };
}

export interface TeamMemberStats {
    id: string;
    name: string;
    role: UserRole;
    isOnline: boolean;
    openCases: number;
    slaBreached: number;
    slaAtRisk: number;
    slaCompliance: number;
}

export interface GRODashboardStats {
    alerts: {
        escalationsWaiting: number;
        slaBreachedTeam: number;
        unassignedEscalated: number;
    };
    myEscalations: {
        total: number;
        cases: CaseSummary[];
    };
    teamSlaAtRisk: {
        count: number;
        cases: CaseSummary[];
    };
    teamOverview: {
        totalAgents: number;
        onlineAgents: number;
        totalOpenCases: number;
        slaCompliance: number;
        members: TeamMemberStats[];
    };
    todayStats: {
        escalationsHandled: number;
        casesResolved: number;
        casesClosed: number;
    };
    escalationTrend: {
        date: string;
        count: number;
    }[];
}

class CaseService {
    /**
     * Generate AI-powered summary of customer conversation for agent handover.
     * Returns a formatted summary that helps agents quickly understand the customer's issue.
     */
    private async getCustomerQueryForCase(
        caseId: string,
        caseNumber?: string,
        customerName?: string,
        categoryName?: string
    ): Promise<string | undefined> {
        try {
            // First try to find conversation linked to this case
            let conversation = await conversationRepository.findByCaseId(caseId);

            // If no conversation linked yet, try to find by customer mobile from the case
            if (!conversation) {
                const caseData = await caseRepository.findById(caseId);
                if (caseData?.customerMobile) {
                    const conversations = await conversationRepository.findByCustomerMobile(
                        caseData.customerMobile
                    );
                    // Get the most recent active conversation
                    conversation = conversations.find((c) => c.isActive) || conversations[0];
                    logger.debug(
                        { caseId, customerMobile: caseData.customerMobile, found: !!conversation },
                        'Looking up conversation by customer mobile'
                    );
                }
            }

            if (!conversation) {
                logger.debug({ caseId }, 'No conversation found for case');
                return undefined;
            }

            const messages = await messageRepository.findByConversation(conversation.id, {
                limit: 50,
                includeInternalNotes: false,
            });

            if (messages.length === 0) return undefined;

            // Prepare messages for summarization (reverse to chronological order)
            const chronologicalMessages = [...messages].reverse();
            const formattedMessages = chronologicalMessages.map((m) => ({
                role: m.senderType === SenderType.CUSTOMER ? 'user' : 'assistant',
                content: m.content,
            }));

            try {
                const summaryResult = await aiService.summarizeConversation({
                    messages: formattedMessages,
                    customerName,
                    caseNumber,
                    category: categoryName,
                });

                // Format the summary with key issues and sentiment
                let formattedSummary = summaryResult.summary;

                if (summaryResult.keyIssues.length > 0) {
                    formattedSummary +=
                        '\n\nKey Issues:\n• ' + summaryResult.keyIssues.join('\n• ');
                }

                if (
                    summaryResult.customerSentiment &&
                    summaryResult.customerSentiment !== 'NEUTRAL'
                ) {
                    formattedSummary += `\n\nCustomer Sentiment: ${summaryResult.customerSentiment}`;
                }

                if (summaryResult.recommendedActions.length > 0) {
                    formattedSummary +=
                        '\n\nRecommended Actions:\n• ' +
                        summaryResult.recommendedActions.join('\n• ');
                }

                return formattedSummary;
            } catch (aiError) {
                logger.warn(
                    { aiError, caseId },
                    'AI summarization failed, falling back to first message'
                );
                // Fallback to first customer message
                const customerMessage = chronologicalMessages.find(
                    (m) => m.senderType === SenderType.CUSTOMER
                );
                return customerMessage?.content;
            }
        } catch (error) {
            logger.warn({ error, caseId }, 'Failed to get customer query for notification');
            return undefined;
        }
    }

    /**
     * Add an internal note to a case with the conversation summary.
     * This is called when a case is assigned to an agent.
     */
    private async addAssignmentSummaryNote(
        caseId: string,
        conversationSummary: string,
        createdBy?: string
    ): Promise<void> {
        try {
            const noteContent = `**Case Assignment Summary**\n\n${conversationSummary}`;

            logger.info(
                { caseId, createdBy, contentLength: noteContent.length },
                'Creating assignment summary note'
            );

            // Find the conversation for this case to add the note as an internal message
            const conversation = await conversationRepository.findByCaseId(caseId);
            if (!conversation) {
                logger.warn({ caseId }, 'No conversation found for case, cannot add internal note');
                return;
            }

            // Create as internal message so it shows in the Notes tab
            await messageRepository.create({
                conversationId: conversation.id,
                senderType: SenderType.SYSTEM,
                senderId: createdBy || null,
                messageType: MessageType.TEXT,
                content: noteContent,
                isInternalNote: true,
            });

            logger.info(
                { caseId, conversationId: conversation.id },
                'Added assignment summary note to case'
            );
        } catch (error) {
            logger.error(
                { error, caseId, stack: (error as Error).stack },
                'Failed to add assignment summary note'
            );
        }
    }

    async createCase(dto: CreateCaseDto, createdBy?: string): Promise<CaseResponse> {
        const transaction = await sequelize.transaction();

        try {
            const category = await categoryRepository.findById(dto.categoryId);
            if (!category) {
                throw new NotFound('Category not found', 'AE-CAT001');
            }

            if (!category.isActive) {
                throw new BusinessError('Category is inactive', 'AE-CAT005');
            }

            // Validate loan requirement for category
            if (category.requiresLoan && !dto.loanAccountNumber) {
                // Check if this is a non-loan customer (from Redis flag set during OTP request)
                if (dto.sessionId) {
                    const redisKey = `session:${dto.sessionId}:non_loan_customer`;
                    const isNonLoanCustomer = await redis.get(redisKey);
                    if (isNonLoanCustomer === 'true') {
                        // Non-loan customer trying to use loan-required category
                        logger.warn(
                            { sessionId: dto.sessionId, categoryId: dto.categoryId },
                            'Non-loan customer attempted to use loan-required category'
                        );
                        throw new BusinessError(
                            'This category requires a loan account. As a non-loan customer, please use General Inquiry, Staff Behavior, or Fraud categories.',
                            'AE-CAT006'
                        );
                    }
                }
                // If not a non-loan customer and no loan provided, they might be using portal directly
                // Allow it - the loan account can be added later by an agent
            }

            const caseNumber = await caseRepository.generateCaseNumber({ transaction });
            const customerId = dto.customerId || uuidv4(); // prototype: generate temp ID when no OTP auth

            let assignedQueueId: string | null = null;
            if (category.defaultQueueId) {
                const queue = await queueRepository.findById(category.defaultQueueId);
                if (queue?.isActive) {
                    assignedQueueId = queue.id;
                }
            }

            const newCase = await caseRepository.create(
                {
                    caseNumber,
                    customerId,
                    customerName: dto.customerName,
                    customerMobile: dto.customerMobile,
                    customerEmail: dto.customerEmail || null,
                    loanAccountNumber: dto.loanAccountNumber || null,
                    categoryId: dto.categoryId,
                    priority: dto.priority || CasePriority.MEDIUM,
                    channel: dto.channel,
                    status: CaseStatus.NEW,
                    assignedQueueId,
                    isSensitive: dto.isSensitive || category.isSensitive || false,
                },
                { transaction }
            );

            await caseStatusHistoryRepository.createEntry(
                newCase.id,
                null,
                CaseStatus.NEW,
                createdBy || null,
                { isSystem: !createdBy, transaction }
            );

            if (assignedQueueId) {
                await caseAssignmentHistoryRepository.createEntry(
                    newCase.id,
                    AssignmentType.QUEUE_ASSIGNMENT,
                    {
                        toQueueId: assignedQueueId,
                        isSystem: true,
                        reason: 'Auto-assigned based on category default queue',
                        transaction,
                    }
                );
            }

            await transaction.commit();

            logger.info({ caseId: newCase.id, caseNumber, createdBy }, 'Case created successfully');

            // Link conversation to case BEFORE auto-assign so email notification has access to messages
            if (dto.sessionId) {
                try {
                    const conversation = await conversationRepository.findBySessionId(
                        dto.sessionId
                    );
                    if (conversation) {
                        await conversationRepository.linkToCase(conversation.id, newCase.id);
                        logger.info(
                            { sessionId: dto.sessionId, caseId: newCase.id },
                            'Conversation linked to case before auto-assign'
                        );
                    }
                } catch (linkError) {
                    logger.warn(
                        { error: linkError, sessionId: dto.sessionId },
                        'Failed to link conversation during case creation'
                    );
                }
            }

            const response = await this.getCaseById(newCase.id);
            this.emitCaseCreated(response);

            // Send acknowledgement SMS/Email to customer
            emitNotificationEvent('case:created', {
                caseId: response.id,
                caseNumber: response.caseNumber,
                customerId: response.customerId,
                customerName: response.customerName,
                customerMobile: response.customerMobile,
                customerEmail: response.customerEmail || undefined,
                categoryName: response.category?.name || 'General',
                status: response.status,
            });

            if (assignedQueueId) {
                try {
                    return await this.autoAssignCase(newCase.id);
                } catch (assignError) {
                    // No agents available — case stays unassigned, GRO can assign manually
                    logger.warn(
                        { caseId: newCase.id, error: assignError },
                        'Auto-assignment skipped — no agents available'
                    );
                    return response;
                }
            }

            return response;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async getCaseById(caseId: string): Promise<CaseResponse> {
        const caseData = await caseRepository.findWithDetails(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        return this.toCaseResponse(caseData);
    }

    async getCaseByCaseNumber(caseNumber: string): Promise<CaseResponse> {
        const caseData = await caseRepository.findByCaseNumber(caseNumber);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        return this.getCaseById(caseData.id);
    }

    async markMessagesAsRead(caseId: string): Promise<{ markedCount: number }> {
        const conversation = await conversationRepository.findByCaseId(caseId);
        if (!conversation) {
            return { markedCount: 0 };
        }

        const markedCount = await messageRepository.markAllAsReadByConversation(conversation.id);
        logger.info(
            { caseId, conversationId: conversation.id, markedCount },
            'Messages marked as read'
        );

        return { markedCount };
    }

    async listCases(
        filters: CaseFilterDto,
        pagination: PaginationParams
    ): Promise<PaginatedResult<CaseResponse>> {
        const repoFilters: RepoFilterDto = {
            status: Array.isArray(filters.status)
                ? filters.status
                : filters.status
                  ? [filters.status]
                  : undefined,
            priority: Array.isArray(filters.priority)
                ? filters.priority
                : filters.priority
                  ? [filters.priority]
                  : undefined,
            categoryId: filters.categoryId,
            assignedTo: filters.agentId,
            queueId: filters.queueId,
            isEscalated: filters.isEscalated,
            isSensitive: filters.isSensitive,
            search: filters.search,
            fromDate: filters.dateFrom,
            toDate: filters.dateTo,
            orUnassignedEscalatedInQueue: filters.orUnassignedEscalatedInQueue,
        };

        const result = await caseRepository.findWithFilters(repoFilters, pagination);

        // Get unread message counts for all cases
        const caseIds = result.data.map((c) => c.id);
        const caseToConversation = await conversationRepository.findByCaseIds(caseIds);
        const conversationIds = Array.from(caseToConversation.values());
        const unreadCounts = await messageRepository.countUnreadByConversations(conversationIds);

        // Build a map from caseId to unreadCount
        const caseUnreadCounts = new Map<string, number>();
        Array.from(caseToConversation.entries()).forEach(([caseId, convId]) => {
            caseUnreadCounts.set(caseId, unreadCounts.get(convId) || 0);
        });

        const data = result.data.map((c) => ({
            ...this.toCaseResponse(c),
            unreadCount: caseUnreadCounts.get(c.id) || 0,
        }));

        return {
            data,
            pagination: result.pagination,
        };
    }

    async updateCase(caseId: string, dto: UpdateCaseDto, updatedBy: string): Promise<CaseResponse> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        if (isClosedStatus(caseData.status) && caseData.status !== CaseStatus.RESOLVED) {
            throw new BusinessError('Cannot modify closed case', 'AE-CASE007');
        }

        if (dto.categoryId && dto.categoryId !== caseData.categoryId) {
            const category = await categoryRepository.findById(dto.categoryId);
            if (!category) {
                throw new NotFound('Category not found', 'AE-CAT001');
            }
            if (!category.isActive) {
                throw new BusinessError('Category is inactive', 'AE-CAT005');
            }
        }

        await caseRepository.update(caseId, {
            ...(dto.customerName && { customerName: dto.customerName }),
            ...(dto.customerEmail !== undefined && { customerEmail: dto.customerEmail || null }),
            ...(dto.loanAccountNumber !== undefined && {
                loanAccountNumber: dto.loanAccountNumber || null,
            }),
            ...(dto.categoryId && { categoryId: dto.categoryId }),
            ...(dto.priority && { priority: dto.priority }),
            ...(dto.isSensitive !== undefined && { isSensitive: dto.isSensitive }),
        });

        logger.info({ caseId, updatedBy }, 'Case updated');

        return this.getCaseById(caseId);
    }

    async takeoverCase(caseId: string, agentId: string): Promise<CaseResponse> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }
        await caseRepository.update(caseId, { humanHandover: true });

        // Also disable AI handling on the linked conversation
        const conversation = await conversationRepository.findByCaseId(caseId);
        if (conversation) {
            await conversationRepository.markHandoverToAgent(
                conversation.id,
                agentId,
                'Agent took over conversation'
            );
            logger.info(
                { caseId, conversationId: conversation.id, agentId },
                'AI handling disabled on conversation'
            );
        }

        logger.info({ caseId, agentId }, 'Human handover activated');
        const response = await this.getCaseById(caseId);
        this.emitCaseUpdated(response);
        return response;
    }

    async leaveCaseHandover(caseId: string, agentId: string): Promise<CaseResponse> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }
        await caseRepository.update(caseId, { humanHandover: false });

        // Re-enable AI handling on the linked conversation
        const conversation = await conversationRepository.findByCaseId(caseId);
        if (conversation) {
            await conversationRepository.update(conversation.id, {
                isAiHandling: true,
                handledBy: null,
            } as never);
            logger.info(
                { caseId, conversationId: conversation.id, agentId },
                'AI handling re-enabled on conversation'
            );
        }

        logger.info({ caseId, agentId }, 'Human handover deactivated');
        const response = await this.getCaseById(caseId);
        this.emitCaseUpdated(response);
        return response;
    }

    async acknowledgeCase(caseId: string, acknowledgedBy: string): Promise<CaseResponse> {
        return this.transitionStatus(
            caseId,
            CaseStatus.ACKNOWLEDGED,
            acknowledgedBy,
            'Case acknowledged'
        );
    }

    async assignCase(caseId: string, agentId: string, assignedBy: string): Promise<CaseResponse> {
        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (isClosedStatus(caseData.status)) {
                throw new BusinessError('Cannot modify closed case', 'AE-CASE007');
            }

            const agent = await userRepository.findById(agentId);
            if (!agent) {
                throw new NotFound('Agent not found', 'AE-USER001');
            }

            if (agent.status !== UserStatus.ACTIVE) {
                throw new BusinessError('Agent is not active', 'AE-USER005');
            }

            if (!caseData.categoryId) {
                throw new BusinessError('Category not assigned to case', 'AE-CASE014');
            }

            // Check if agent is assigned to the category (or its parent)
            const category = await categoryRepository.findById(caseData.categoryId);
            const targetCategoryId = category?.parentId || caseData.categoryId;

            const isAgentInCategory = await categoryMemberRepository.isMember(
                targetCategoryId,
                agentId
            );
            if (!isAgentInCategory) {
                throw new BusinessError('Agent not assigned to this category', 'AE-CASE008');
            }

            const previousAgentId = caseData.assignedTo;
            let newStatus = caseData.status;

            if (
                caseData.status === CaseStatus.NEW ||
                caseData.status === CaseStatus.ACKNOWLEDGED ||
                caseData.status === CaseStatus.ESCALATED
            ) {
                newStatus = CaseStatus.ASSIGNED;
            }

            await caseRepository.update(
                caseId,
                {
                    assignedTo: agentId,
                    assignedAt: new Date(),
                    status: newStatus,
                    // Reset humanHandover so new assignee must explicitly take over
                    humanHandover: false,
                },
                { transaction }
            );

            if (newStatus !== caseData.status) {
                await caseStatusHistoryRepository.createEntry(
                    caseId,
                    caseData.status,
                    newStatus,
                    assignedBy,
                    { transaction }
                );
            }

            await caseAssignmentHistoryRepository.createEntry(
                caseId,
                previousAgentId ? AssignmentType.REASSIGNMENT : AssignmentType.USER_ASSIGNMENT,
                {
                    fromUserId: previousAgentId || undefined,
                    toUserId: agentId,
                    assignedBy,
                    transaction,
                }
            );

            await transaction.commit();

            logger.info({ caseId, agentId, assignedBy }, 'Case assigned');

            const response = await this.getCaseById(caseId);
            this.emitCaseUpdated(response);

            const assignedByUser = await userRepository.findById(assignedBy);
            const previousAgent = previousAgentId
                ? await userRepository.findById(previousAgentId)
                : null;

            if (socketService.isInitialized()) {
                const assignmentEvent: CaseAssignmentEvent = {
                    caseId,
                    caseNumber: response.caseNumber,
                    agentId,
                    agentName: `${agent.firstName} ${agent.lastName}`,
                    previousAgentId: previousAgentId || null,
                    previousAgentName: previousAgent
                        ? `${previousAgent.firstName} ${previousAgent.lastName}`
                        : null,
                    assignedBy,
                    assignedByName: assignedByUser
                        ? `${assignedByUser.firstName} ${assignedByUser.lastName}`
                        : 'System',
                    timestamp: new Date(),
                };
                socketService.notifyCaseAssigned(assignmentEvent);
            }

            // Generate conversation summary for agent
            const customerQuery = await this.getCustomerQueryForCase(
                caseId,
                response.caseNumber,
                response.customerName,
                response.category?.name
            );

            // Add internal note with summary for the agent
            if (customerQuery) {
                await this.addAssignmentSummaryNote(caseId, customerQuery, assignedBy);
            }

            // Send email notification to assigned agent
            emitNotificationEvent('case:assigned', {
                caseId,
                caseNumber: response.caseNumber,
                agentId,
                agentEmail: agent.email,
                agentName: `${agent.firstName} ${agent.lastName}`,
                customerName: response.customerName,
                categoryName: response.category?.name || 'General',
                priority: response.priority,
                channel: response.channel,
                customerQuery,
            });

            return response;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async autoAssignCase(caseId: string): Promise<CaseResponse> {
        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (!caseData.categoryId) {
                throw new BusinessError('Category not assigned to case', 'AE-CASE014');
            }

            // Find agents assigned to the category (or its parent category)
            const categoryMembers = await categoryMemberRepository.findAgentsForCategoryOrParent(
                caseData.categoryId
            );

            logger.debug(
                {
                    caseId,
                    categoryId: caseData.categoryId,
                    totalMembers: categoryMembers.length,
                    members: categoryMembers.map((m) => ({
                        id: m.id,
                        name: `${m.firstName} ${m.lastName}`,
                        role: m.role,
                        status: m.status,
                    })),
                },
                'Category members for auto-assignment'
            );

            const activeAgents = categoryMembers.filter(
                (m) =>
                    m.status === UserStatus.ACTIVE &&
                    (m.role === UserRole.AGENT || m.role === UserRole.GRO)
            );

            if (activeAgents.length === 0) {
                logger.warn(
                    {
                        caseId,
                        categoryId: caseData.categoryId,
                        reason:
                            categoryMembers.length === 0
                                ? 'No members in category'
                                : 'No ACTIVE agents with AGENT/GRO role',
                    },
                    'Auto-assignment failed: no eligible agents'
                );
                throw new BusinessError('No agents available for this category', 'AE-CASE012');
            }

            const agentCounts = await Promise.all(
                activeAgents.map(async (agent) => ({
                    agentId: agent.id,
                    count: await caseRepository.countByAssignedUser(agent.id, ACTIVE_STATUSES),
                }))
            );

            agentCounts.sort((a, b) => a.count - b.count);
            const selectedAgent = agentCounts[0];

            await caseRepository.update(
                caseId,
                {
                    assignedTo: selectedAgent.agentId,
                    assignedAt: new Date(),
                    status: CaseStatus.ASSIGNED,
                },
                { transaction }
            );

            if (caseData.status !== CaseStatus.ASSIGNED) {
                await caseStatusHistoryRepository.createEntry(
                    caseId,
                    caseData.status,
                    CaseStatus.ASSIGNED,
                    null,
                    { isSystem: true, reason: 'Auto-assignment', transaction }
                );
            }

            await caseAssignmentHistoryRepository.createEntry(
                caseId,
                AssignmentType.AUTO_ASSIGNMENT,
                {
                    toUserId: selectedAgent.agentId,
                    isSystem: true,
                    reason: 'Round-robin auto-assignment',
                    transaction,
                }
            );

            await transaction.commit();

            logger.info(
                { caseId, agentId: selectedAgent.agentId },
                'Case auto-assigned via round-robin'
            );

            // Get the response with full details for notification
            const response = await this.getCaseById(caseId);

            // Get agent details for notification
            const agent = activeAgents.find((a) => a.id === selectedAgent.agentId);

            // Emit socket notification to the assigned agent
            if (socketService.isInitialized()) {
                const assignmentEvent: CaseAssignmentEvent = {
                    caseId,
                    caseNumber: response.caseNumber,
                    agentId: selectedAgent.agentId,
                    agentName: agent ? `${agent.firstName} ${agent.lastName}` : 'Unknown',
                    previousAgentId: null,
                    previousAgentName: null,
                    assignedBy: 'system',
                    assignedByName: 'System (Auto-Assignment)',
                    timestamp: new Date(),
                };
                socketService.notifyCaseAssigned(assignmentEvent);
            }

            // Emit case updated event so agent's dashboard updates
            this.emitCaseUpdated(response);

            // Send email notification to assigned agent
            if (agent) {
                const customerQuery = await this.getCustomerQueryForCase(
                    caseId,
                    response.caseNumber,
                    response.customerName,
                    response.category?.name
                );

                // Add internal note with summary for the agent
                logger.info(
                    {
                        caseId,
                        hasCustomerQuery: !!customerQuery,
                        queryLength: customerQuery?.length,
                    },
                    'About to add assignment note'
                );
                if (customerQuery) {
                    await this.addAssignmentSummaryNote(caseId, customerQuery);
                } else {
                    logger.warn({ caseId }, 'No customerQuery available for note');
                }

                emitNotificationEvent('case:assigned', {
                    caseId,
                    caseNumber: response.caseNumber,
                    agentId: selectedAgent.agentId,
                    agentEmail: agent.email,
                    agentName: `${agent.firstName} ${agent.lastName}`,
                    customerName: response.customerName,
                    categoryName: response.category?.name || 'General',
                    priority: response.priority,
                    channel: response.channel,
                    customerQuery,
                });
            }

            return response;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async reassignCase(
        caseId: string,
        newAgentId: string,
        reassignedBy: string,
        reason?: string
    ): Promise<CaseResponse> {
        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (isClosedStatus(caseData.status)) {
                throw new BusinessError('Cannot modify closed case', 'AE-CASE007');
            }

            const agent = await userRepository.findById(newAgentId);
            if (!agent) {
                throw new NotFound('Agent not found', 'AE-USER001');
            }

            if (!caseData.assignedQueueId) {
                throw new BusinessError('Queue not assigned to case', 'AE-CASE013');
            }

            const isAgentInQueue = await queueMemberRepository.isMember(
                caseData.assignedQueueId,
                newAgentId
            );
            if (!isAgentInQueue) {
                throw new BusinessError('Agent not in case queue', 'AE-CASE008');
            }

            const previousAgentId = caseData.assignedTo;

            await caseRepository.update(
                caseId,
                {
                    assignedTo: newAgentId,
                    assignedAt: new Date(),
                    // Reset humanHandover so new assignee must explicitly take over
                    humanHandover: false,
                },
                { transaction }
            );

            await caseAssignmentHistoryRepository.createEntry(caseId, AssignmentType.REASSIGNMENT, {
                fromUserId: previousAgentId || undefined,
                toUserId: newAgentId,
                assignedBy: reassignedBy,
                reason,
                transaction,
            });

            await transaction.commit();

            logger.info(
                { caseId, fromAgent: previousAgentId, toAgent: newAgentId, reassignedBy },
                'Case reassigned'
            );

            const response = await this.getCaseById(caseId);

            // Generate conversation summary for agent
            const customerQuery = await this.getCustomerQueryForCase(
                caseId,
                response.caseNumber,
                response.customerName,
                response.category?.name
            );

            // Add internal note with summary for the new agent
            if (customerQuery) {
                await this.addAssignmentSummaryNote(caseId, customerQuery, reassignedBy);
            }

            // Send email notification to new assigned agent
            emitNotificationEvent('case:assigned', {
                caseId,
                caseNumber: response.caseNumber,
                agentId: newAgentId,
                agentEmail: agent.email,
                agentName: `${agent.firstName} ${agent.lastName}`,
                customerName: response.customerName,
                categoryName: response.category?.name || 'General',
                priority: response.priority,
                channel: response.channel,
                customerQuery,
            });

            return response;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async unassignCase(
        caseId: string,
        unassignedBy: string,
        reason?: string
    ): Promise<CaseResponse> {
        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (!caseData.assignedTo) {
                throw new BusinessError('Case not assigned', 'AE-CASE011');
            }

            if (isClosedStatus(caseData.status)) {
                throw new BusinessError('Cannot modify closed case', 'AE-CASE007');
            }

            const previousAgentId = caseData.assignedTo;
            const newStatus = CaseStatus.ACKNOWLEDGED;

            await caseRepository.update(
                caseId,
                {
                    assignedTo: null,
                    assignedAt: null,
                    pickedAt: null,
                    status: newStatus,
                },
                { transaction }
            );

            await caseStatusHistoryRepository.createEntry(
                caseId,
                caseData.status,
                newStatus,
                unassignedBy,
                { reason, transaction }
            );

            await caseAssignmentHistoryRepository.createEntry(caseId, AssignmentType.REASSIGNMENT, {
                fromUserId: previousAgentId,
                assignedBy: unassignedBy,
                reason: reason || 'Case unassigned',
                transaction,
            });

            await transaction.commit();

            logger.info({ caseId, previousAgentId, unassignedBy }, 'Case unassigned');

            return this.getCaseById(caseId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async startProgress(caseId: string, agentId: string): Promise<CaseResponse> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        if (caseData.assignedTo !== agentId) {
            throw new Forbidden('Case not assigned to you', 'AE-CASE004');
        }

        const transaction = await sequelize.transaction();

        try {
            await caseRepository.update(
                caseId,
                {
                    status: CaseStatus.IN_PROGRESS,
                    pickedAt: caseData.pickedAt || new Date(),
                },
                { transaction }
            );

            await caseStatusHistoryRepository.createEntry(
                caseId,
                caseData.status,
                CaseStatus.IN_PROGRESS,
                agentId,
                { transaction }
            );

            await transaction.commit();

            logger.info({ caseId, agentId }, 'Case progress started');

            return this.getCaseById(caseId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async setAwaitingCustomer(
        caseId: string,
        reason: string,
        setBy: string
    ): Promise<CaseResponse> {
        return this.transitionStatus(caseId, CaseStatus.AWAIT_CUSTOMER, setBy, reason);
    }

    async setAwaitingInternal(
        caseId: string,
        reason: string,
        setBy: string
    ): Promise<CaseResponse> {
        return this.transitionStatus(caseId, CaseStatus.AWAIT_INTERNAL, setBy, reason);
    }

    async setAwaitingExternal(
        caseId: string,
        reason: string,
        setBy: string
    ): Promise<CaseResponse> {
        return this.transitionStatus(caseId, CaseStatus.AWAIT_EXTERNAL, setBy, reason);
    }

    async resolveCase(
        caseId: string,
        dto: ResolveCaseDto,
        submittedBy: string
    ): Promise<CaseResponse> {
        if (!dto.resolutionSummary?.trim()) {
            throw new BusinessError('Resolution required', 'AE-CASE005');
        }

        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (!isValidTransition(caseData.status, CaseStatus.PENDING_APPROVAL)) {
                throw new BusinessError(
                    `Invalid status transition from ${caseData.status} to ${CaseStatus.PENDING_APPROVAL}`,
                    'AE-CASE002'
                );
            }

            await caseRepository.update(
                caseId,
                {
                    status: CaseStatus.PENDING_APPROVAL,
                    resolutionSummary: dto.resolutionSummary,
                    resolutionAction: dto.resolutionAction || null,
                    resolutionSubmittedAt: new Date(),
                    resolutionSubmittedBy: submittedBy,
                    // Clear any previous rejection
                    rejectionReason: null,
                },
                { transaction }
            );

            await caseStatusHistoryRepository.createEntry(
                caseId,
                caseData.status,
                CaseStatus.PENDING_APPROVAL,
                submittedBy,
                {
                    notes: `Resolution submitted for approval: ${dto.resolutionSummary}`,
                    transaction,
                }
            );

            await transaction.commit();

            logger.info({ caseId, submittedBy }, 'Case resolution submitted for approval');

            const response = await this.getCaseById(caseId);

            // TODO: Notify GRO about pending approval
            // emitNotificationEvent('case:pending_approval', { ... });

            return response;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async approveResolution(
        caseId: string,
        approvedBy: string,
        approvalNotes?: string
    ): Promise<CaseResponse> {
        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (caseData.status !== CaseStatus.PENDING_APPROVAL) {
                throw new BusinessError('Case is not pending approval', 'AE-CASE016');
            }

            await caseRepository.update(
                caseId,
                {
                    status: CaseStatus.RESOLVED,
                    approvedAt: new Date(),
                    approvedBy,
                    resolvedAt: new Date(),
                    resolvedBy: caseData.resolutionSubmittedBy,
                },
                { transaction }
            );

            await caseStatusHistoryRepository.createEntry(
                caseId,
                CaseStatus.PENDING_APPROVAL,
                CaseStatus.RESOLVED,
                approvedBy,
                { notes: approvalNotes || 'Resolution approved by GRO', transaction }
            );

            await transaction.commit();

            logger.info({ caseId, approvedBy }, 'Case resolution approved');

            const response = await this.getCaseById(caseId);

            // Send resolution SMS/Email to customer
            emitNotificationEvent('case:resolved', {
                caseId: response.id,
                caseNumber: response.caseNumber,
                customerId: response.customerId,
                customerName: response.customerName,
                customerMobile: response.customerMobile,
                customerEmail: response.customerEmail || undefined,
                resolutionSummary: response.resolutionSummary || 'Your case has been resolved.',
                agentName: response.assignedAgent
                    ? `${response.assignedAgent.firstName} ${response.assignedAgent.lastName}`
                    : 'Support Team',
            });

            return response;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async rejectResolution(
        caseId: string,
        rejectedBy: string,
        rejectionReason: string
    ): Promise<CaseResponse> {
        if (!rejectionReason?.trim()) {
            throw new BusinessError('Rejection reason is required', 'AE-CASE017');
        }

        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (caseData.status !== CaseStatus.PENDING_APPROVAL) {
                throw new BusinessError('Case is not pending approval', 'AE-CASE016');
            }

            await caseRepository.update(
                caseId,
                {
                    status: CaseStatus.IN_PROGRESS,
                    rejectionReason,
                    // Clear approval fields
                    approvedAt: null,
                    approvedBy: null,
                },
                { transaction }
            );

            await caseStatusHistoryRepository.createEntry(
                caseId,
                CaseStatus.PENDING_APPROVAL,
                CaseStatus.IN_PROGRESS,
                rejectedBy,
                { notes: `Resolution rejected: ${rejectionReason}`, transaction }
            );

            await transaction.commit();

            logger.info({ caseId, rejectedBy, rejectionReason }, 'Case resolution rejected');

            const response = await this.getCaseById(caseId);

            // TODO: Notify agent about rejection
            // emitNotificationEvent('case:resolution_rejected', { ... });

            return response;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async getPendingApprovals(): Promise<CaseResponse[]> {
        const result = await caseRepository.findWithFilters(
            { status: [CaseStatus.PENDING_APPROVAL] },
            { page: 1, pageSize: 100 }
        );

        return Promise.all(result.data.map((c) => this.getCaseById(c.id)));
    }

    async closeCase(
        caseId: string,
        closedBy: string,
        closureReason?: string
    ): Promise<CaseResponse> {
        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (!isValidTransition(caseData.status, CaseStatus.CLOSED)) {
                throw new BusinessError(
                    `Invalid status transition from ${caseData.status} to ${CaseStatus.CLOSED}`,
                    'AE-CASE002'
                );
            }

            await caseRepository.update(
                caseId,
                {
                    status: CaseStatus.CLOSED,
                    closedAt: new Date(),
                    closedBy,
                    closureReason: closureReason || null,
                },
                { transaction }
            );

            await caseStatusHistoryRepository.createEntry(
                caseId,
                caseData.status,
                CaseStatus.CLOSED,
                closedBy,
                { reason: closureReason, transaction }
            );

            await transaction.commit();

            logger.info({ caseId, closedBy }, 'Case closed');

            return this.getCaseById(caseId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async reopenCase(caseId: string, reason: string, reopenedBy: string): Promise<CaseResponse> {
        if (!reason?.trim()) {
            throw new BusinessError('Reopen reason required', 'AE-CASE015');
        }

        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (!isValidTransition(caseData.status, CaseStatus.REOPENED)) {
                throw new BusinessError(
                    `Invalid status transition from ${caseData.status} to ${CaseStatus.REOPENED}`,
                    'AE-CASE002'
                );
            }

            await caseRepository.update(
                caseId,
                {
                    status: CaseStatus.REOPENED,
                    reopenCount: caseData.reopenCount + 1,
                    lastReopenedAt: new Date(),
                    resolvedAt: null,
                    resolvedBy: null,
                    resolutionSummary: null,
                    resolutionAction: null,
                    closedAt: null,
                    closedBy: null,
                    closureReason: null,
                },
                { transaction }
            );

            await caseStatusHistoryRepository.createEntry(
                caseId,
                caseData.status,
                CaseStatus.REOPENED,
                reopenedBy,
                { reason, transaction }
            );

            await transaction.commit();

            logger.info(
                { caseId, reopenedBy, reopenCount: caseData.reopenCount + 1 },
                'Case reopened'
            );

            return this.getCaseById(caseId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async withdrawCase(
        caseId: string,
        reason: string,
        withdrawnBy?: string
    ): Promise<CaseResponse> {
        if (!reason?.trim()) {
            throw new BusinessError('Withdrawal reason required', 'AE-CASE014');
        }

        return this.transitionStatus(caseId, CaseStatus.WITHDRAWN, withdrawnBy || null, reason);
    }

    async escalateCase(
        caseId: string,
        dto: EscalateCaseDto,
        escalatedBy: string
    ): Promise<CaseResponse> {
        if (!dto.reason?.trim()) {
            throw new BusinessError('Escalation reason required', 'AE-CASE006');
        }

        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (!isValidTransition(caseData.status, CaseStatus.ESCALATED)) {
                throw new BusinessError(
                    `Invalid status transition from ${caseData.status} to ${CaseStatus.ESCALATED}`,
                    'AE-CASE002'
                );
            }

            let targetQueueId: string | null = null;
            let targetUserId: string | null = null;

            if (dto.escalateTo === 'GRO') {
                const groQueue = await queueRepository.findGroQueue();
                if (groQueue) {
                    targetQueueId = groQueue.id;
                    // Don't auto-assign to GRO user - they should "Take Over" manually
                    // Case goes to GRO queue but remains unassigned
                }
            } else {
                if (caseData.assignedQueueId) {
                    const queueMembers = await queueMemberRepository.findMembersByQueue(
                        caseData.assignedQueueId
                    );
                    const groMember = queueMembers.find(
                        (m) => m.role === UserRole.GRO && m.status === UserStatus.ACTIVE
                    );
                    if (groMember) {
                        targetUserId = groMember.id;
                    }
                }
            }

            await caseRepository.update(
                caseId,
                {
                    status: CaseStatus.ESCALATED,
                    isEscalated: true,
                    escalationCount: caseData.escalationCount + 1,
                    escalatedAt: new Date(),
                    escalatedBy,
                    escalationReason: dto.reason,
                    // Reset humanHandover so new assignee must explicitly take over
                    humanHandover: false,
                    ...(targetQueueId && { assignedQueueId: targetQueueId }),
                    // Clear assignment when escalating to GRO - they should Take Over manually
                    ...(dto.escalateTo === 'GRO' && { assignedTo: null, assignedAt: null }),
                    ...(targetUserId && { assignedTo: targetUserId, assignedAt: new Date() }),
                },
                { transaction }
            );

            await caseStatusHistoryRepository.createEntry(
                caseId,
                caseData.status,
                CaseStatus.ESCALATED,
                escalatedBy,
                { reason: dto.reason, transaction }
            );

            await escalationHistoryRepository.createEntry(
                caseId,
                EscalationType.ESCALATION,
                EscalationTrigger.MANUAL,
                caseData.assignedTo,
                targetUserId || escalatedBy,
                { reasonText: dto.reason, transaction }
            );

            if (targetQueueId && targetQueueId !== caseData.assignedQueueId) {
                await caseAssignmentHistoryRepository.createEntry(
                    caseId,
                    AssignmentType.ESCALATION_TRANSFER,
                    {
                        fromQueueId: caseData.assignedQueueId || undefined,
                        toQueueId: targetQueueId,
                        fromUserId: caseData.assignedTo || undefined,
                        toUserId: targetUserId || undefined,
                        assignedBy: escalatedBy,
                        reason: dto.reason,
                        transaction,
                    }
                );
            }

            await transaction.commit();

            logger.info(
                {
                    caseId,
                    escalatedBy,
                    escalateTo: dto.escalateTo,
                    escalationCount: caseData.escalationCount + 1,
                },
                'Case escalated'
            );

            const response = await this.getCaseById(caseId);
            this.emitCaseUpdated(response);

            if (socketService.isInitialized()) {
                const escalatedByUser = await userRepository.findById(escalatedBy);
                const targetAgent = targetUserId
                    ? await userRepository.findById(targetUserId)
                    : null;
                const targetQueue = targetQueueId
                    ? await queueRepository.findById(targetQueueId)
                    : null;

                const escalationEvent: CaseEscalationEvent = {
                    caseId,
                    caseNumber: response.caseNumber,
                    escalatedBy,
                    escalatedByName: escalatedByUser
                        ? `${escalatedByUser.firstName} ${escalatedByUser.lastName}`
                        : 'Unknown',
                    escalateTo: dto.escalateTo || 'GRO',
                    reason: dto.reason,
                    newAgentId: targetUserId,
                    newAgentName: targetAgent
                        ? `${targetAgent.firstName} ${targetAgent.lastName}`
                        : null,
                    newQueueId: targetQueueId,
                    newQueueName: targetQueue?.name || null,
                    escalationCount: caseData.escalationCount + 1,
                    timestamp: new Date(),
                };
                socketService.notifyCaseEscalated(escalationEvent);
            }

            return response;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async addNote(caseId: string, dto: AddNoteDto, createdBy: string): Promise<CaseNoteResponse> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        const note = await caseNoteRepository.createNote(caseId, dto.content, createdBy, {
            isInternal: dto.isInternal ?? true,
        });

        const user = await userRepository.findById(createdBy);

        logger.info({ caseId, noteId: note.id, isInternal: note.isInternal }, 'Note added to case');

        const noteResponse: CaseNoteResponse = {
            id: note.id,
            content: note.content,
            isInternal: note.isInternal,
            createdBy: {
                id: user?.id || createdBy,
                firstName: user?.firstName || 'Unknown',
                lastName: user?.lastName || 'User',
                role: user?.role,
            },
            createdAt: note.createdAt,
        };

        if (socketService.isInitialized()) {
            const noteEvent: CaseNoteEvent = {
                caseId,
                caseNumber: caseData.caseNumber,
                noteId: note.id,
                content: note.content,
                isInternal: note.isInternal,
                createdBy,
                createdByName: user ? `${user.firstName} ${user.lastName}` : 'Unknown',
                timestamp: note.createdAt,
            };
            socketService.notifyNoteAdded(noteEvent);
        }

        return noteResponse;
    }

    async getNotes(
        caseId: string,
        options?: { includeInternal?: boolean }
    ): Promise<CaseNoteResponse[]> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        const notes = await caseNoteRepository.findByCase(caseId, options);

        return notes.map((note) => {
            const user = (note as unknown as { createdByUser?: User }).createdByUser;
            return {
                id: note.id,
                content: note.content,
                isInternal: note.isInternal,
                createdBy: {
                    id: user?.id || note.createdBy || 'system',
                    firstName: user?.firstName || 'System',
                    lastName: user?.lastName || '',
                    role: user?.role,
                },
                createdAt: note.createdAt,
            };
        });
    }

    async getHistory(caseId: string): Promise<CaseHistoryEntry[]> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        const [statusHistory, assignmentHistory, escalationHistory] = await Promise.all([
            caseStatusHistoryRepository.findByCase(caseId),
            caseAssignmentHistoryRepository.findByCase(caseId),
            escalationHistoryRepository.findByCase(caseId),
        ]);

        const entries: CaseHistoryEntry[] = [];

        for (const sh of statusHistory) {
            const user = (sh as unknown as { changedByUser?: User }).changedByUser;
            entries.push({
                id: sh.id,
                type: 'STATUS_CHANGE',
                description: `Status changed from ${sh.fromStatus || 'None'} to ${sh.toStatus}`,
                fromValue: sh.fromStatus,
                toValue: sh.toStatus,
                performedBy: user
                    ? { id: user.id, firstName: user.firstName, lastName: user.lastName }
                    : null,
                isSystem: sh.isSystem,
                metadata: { reason: sh.reason, notes: sh.notes },
                timestamp: sh.createdAt,
            });
        }

        for (const ah of assignmentHistory) {
            const assignedByUser = (ah as unknown as { assignedByUser?: User }).assignedByUser;
            const fromUser = (ah as unknown as { fromUser?: User }).fromUser;
            const toUser = (ah as unknown as { toUser?: User }).toUser;

            let description = `Assignment: ${ah.assignmentType}`;
            if (fromUser && toUser) {
                description = `Reassigned from ${fromUser.firstName} ${fromUser.lastName} to ${toUser.firstName} ${toUser.lastName}`;
            } else if (toUser) {
                description = `Assigned to ${toUser.firstName} ${toUser.lastName}`;
            }

            entries.push({
                id: ah.id,
                type: 'ASSIGNMENT',
                description,
                fromValue: fromUser ? `${fromUser.firstName} ${fromUser.lastName}` : null,
                toValue: toUser ? `${toUser.firstName} ${toUser.lastName}` : null,
                performedBy: assignedByUser
                    ? {
                          id: assignedByUser.id,
                          firstName: assignedByUser.firstName,
                          lastName: assignedByUser.lastName,
                      }
                    : null,
                isSystem: ah.isSystem,
                metadata: { assignmentType: ah.assignmentType, reason: ah.reason },
                timestamp: ah.createdAt,
            });
        }

        for (const eh of escalationHistory) {
            const fromUser = (eh as unknown as { fromUser?: User }).fromUser;
            const toUser = (eh as unknown as { toUser?: User }).toUser;

            const toUserName = toUser ? `${toUser.firstName} ${toUser.lastName}` : 'unknown';

            entries.push({
                id: eh.id,
                type: 'ESCALATION',
                description: `Escalated from ${fromUser ? `${fromUser.firstName} ${fromUser.lastName}` : 'unassigned'} to ${toUserName}`,
                fromValue: fromUser ? `${fromUser.firstName} ${fromUser.lastName}` : null,
                toValue: toUserName,
                performedBy: fromUser
                    ? {
                          id: fromUser.id,
                          firstName: fromUser.firstName,
                          lastName: fromUser.lastName,
                      }
                    : null,
                isSystem: false,
                metadata: {
                    escalationType: eh.escalationType,
                    trigger: eh.trigger,
                    reasonText: eh.reasonText,
                },
                timestamp: eh.createdAt,
            });
        }

        entries.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

        return entries;
    }

    async getValidTransitionsForCase(caseId: string): Promise<CaseStatus[]> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        return getValidTransitions(caseData.status);
    }

    async getCasesByCustomer(
        customerId: string,
        pagination: PaginationParams
    ): Promise<PaginatedResult<CaseResponse>> {
        return this.listCases({ customerId }, pagination);
    }

    async getCasesByCustomerMobile(
        customerMobile: string,
        pagination: PaginationParams
    ): Promise<PaginatedResult<CaseResponse>> {
        return this.listCases({ customerMobile }, pagination);
    }

    private async transitionStatus(
        caseId: string,
        toStatus: CaseStatus,
        changedBy: string | null,
        reason?: string
    ): Promise<CaseResponse> {
        const transaction = await sequelize.transaction();

        try {
            const caseData = await caseRepository.findById(caseId, { transaction });
            if (!caseData) {
                throw new NotFound('Case not found', 'AE-CASE001');
            }

            if (isTerminalStatus(caseData.status)) {
                throw new BusinessError('Case is in terminal state', 'AE-CASE016');
            }

            if (!isValidTransition(caseData.status, toStatus)) {
                throw new BusinessError(
                    `Invalid status transition from ${caseData.status} to ${toStatus}`,
                    'AE-CASE002'
                );
            }

            await caseRepository.update(caseId, { status: toStatus }, { transaction });

            await caseStatusHistoryRepository.createEntry(
                caseId,
                caseData.status,
                toStatus,
                changedBy,
                { reason, transaction }
            );

            await transaction.commit();

            logger.info(
                { caseId, fromStatus: caseData.status, toStatus, changedBy },
                'Case status transitioned'
            );

            return this.getCaseById(caseId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    private toCaseResponse(caseData: Case): CaseResponse {
        const category = (caseData as unknown as { category?: Category }).category;
        const assignedQueue = (caseData as unknown as { assignedQueue?: Queue }).assignedQueue;
        const assignee = (caseData as unknown as { assignee?: User }).assignee;
        const resolvedByUser = (caseData as unknown as { resolvedByUser?: User }).resolvedByUser;
        const closedByUser = (caseData as unknown as { closedByUser?: User }).closedByUser;
        const resolutionSubmittedByUser = (
            caseData as unknown as { resolutionSubmittedByUser?: User }
        ).resolutionSubmittedByUser;
        const approvedByUser = (caseData as unknown as { approvedByUser?: User }).approvedByUser;

        return {
            id: caseData.id,
            caseNumber: caseData.caseNumber,
            customerId: caseData.customerId,
            customerName: caseData.customerName,
            customerMobile: caseData.customerMobile,
            customerEmail: caseData.customerEmail,
            loanAccountNumber: caseData.loanAccountNumber,
            status: caseData.status,
            priority: caseData.priority,
            channel: caseData.channel,
            isEscalated: caseData.isEscalated,
            isSensitive: caseData.isSensitive,
            humanHandover: caseData.humanHandover,
            escalationCount: caseData.escalationCount,
            escalationReason: caseData.escalationReason,
            reopenCount: caseData.reopenCount,
            category: category
                ? { id: category.id, code: category.code, name: category.name }
                : null,
            assignedQueue: assignedQueue
                ? { id: assignedQueue.id, code: assignedQueue.code, name: assignedQueue.name }
                : null,
            assignedAgent: assignee
                ? { id: assignee.id, firstName: assignee.firstName, lastName: assignee.lastName }
                : null,
            resolutionSummary: caseData.resolutionSummary,
            resolutionAction: caseData.resolutionAction,
            resolutionSubmittedAt: caseData.resolutionSubmittedAt,
            resolutionSubmittedBy: resolutionSubmittedByUser
                ? {
                      id: resolutionSubmittedByUser.id,
                      firstName: resolutionSubmittedByUser.firstName,
                      lastName: resolutionSubmittedByUser.lastName,
                  }
                : null,
            approvedAt: caseData.approvedAt,
            approvedBy: approvedByUser
                ? {
                      id: approvedByUser.id,
                      firstName: approvedByUser.firstName,
                      lastName: approvedByUser.lastName,
                  }
                : null,
            rejectionReason: caseData.rejectionReason,
            resolvedAt: caseData.resolvedAt,
            resolvedBy: resolvedByUser
                ? {
                      id: resolvedByUser.id,
                      firstName: resolvedByUser.firstName,
                      lastName: resolvedByUser.lastName,
                  }
                : null,
            closedAt: caseData.closedAt,
            closedBy: closedByUser
                ? {
                      id: closedByUser.id,
                      firstName: closedByUser.firstName,
                      lastName: closedByUser.lastName,
                  }
                : null,
            createdAt: caseData.createdAt,
            updatedAt: caseData.updatedAt,
        };
    }

    private toCaseEvent(response: CaseResponse): CaseEvent {
        return {
            caseId: response.id,
            caseNumber: response.caseNumber,
            customerId: response.customerId,
            customerName: response.customerName,
            customerMobile: response.customerMobile,
            status: response.status,
            priority: response.priority,
            channel: response.channel,
            queueId: response.assignedQueue?.id || null,
            queueName: response.assignedQueue?.name || null,
            agentId: response.assignedAgent?.id || null,
            agentName: response.assignedAgent
                ? `${response.assignedAgent.firstName} ${response.assignedAgent.lastName}`
                : null,
            categoryId: response.category?.id || null,
            categoryName: response.category?.name || null,
            isEscalated: response.isEscalated,
            isSensitive: response.isSensitive,
            updatedAt: response.updatedAt,
        };
    }

    private emitCaseCreated(response: CaseResponse): void {
        if (socketService.isInitialized()) {
            socketService.notifyCaseCreated(this.toCaseEvent(response));
        }
    }

    private emitCaseUpdated(response: CaseResponse): void {
        if (socketService.isInitialized()) {
            socketService.notifyCaseUpdated(this.toCaseEvent(response));
        }
    }

    async getMessages(
        caseId: string,
        options?: { includeInternal?: boolean }
    ): Promise<
        {
            id: string;
            content: string;
            senderType: string;
            messageType: string;
            sender: { id: string; name: string } | null;
            isInternal: boolean;
            isRead: boolean | null;
            attachment: AttachmentInfo | null;
            mediaUrl: string | null;
            mediaMimeType: string | null;
            mediaSizeBytes: number | null;
            metadata: { sources?: string[]; confidence?: number; intent?: string } | null;
            createdAt: Date;
        }[]
    > {
        const caseExists = await caseRepository.findById(caseId);
        if (!caseExists) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        const conversation = await Conversation.findOne({
            where: { caseId },
        });

        if (!conversation) {
            return [];
        }

        const whereClause: Record<string, unknown> = {
            conversationId: conversation.id,
        };

        if (!options?.includeInternal) {
            whereClause.isInternalNote = false;
        }

        const messages = await Message.findAll({
            where: whereClause,
            include: [
                {
                    model: User,
                    as: 'sender',
                    attributes: ['id', 'firstName', 'lastName'],
                    required: false,
                },
                {
                    model: Attachment,
                    as: 'attachments',
                    required: false,
                },
            ],
            order: [['createdAt', 'ASC']],
        });

        return messages.map((msg) => {
            const attachments = (msg as unknown as { attachments?: Attachment[] }).attachments;
            const attachmentData = attachments?.[0];
            let attachmentInfo: AttachmentInfo | null = null;

            if (attachmentData) {
                attachmentInfo = {
                    id: attachmentData.id,
                    fileName: attachmentData.fileName,
                    originalName: attachmentData.originalName,
                    mimeType: attachmentData.mimeType,
                    sizeBytes: attachmentData.sizeBytes,
                    downloadUrl: `/api/v1/attachments/${attachmentData.id}/download`,
                };
            }

            return {
                id: msg.id,
                content: msg.content,
                senderType: msg.senderType,
                messageType: msg.messageType,
                sender: msg.senderId
                    ? {
                          id: msg.senderId,
                          name: `${(msg as unknown as { sender?: { firstName: string; lastName: string } }).sender?.firstName || ''} ${(msg as unknown as { sender?: { firstName: string; lastName: string } }).sender?.lastName || ''}`.trim(),
                      }
                    : null,
                isInternal: msg.isInternalNote,
                isRead: msg.isRead,
                attachment: attachmentInfo,
                mediaUrl: msg.mediaUrl,
                mediaMimeType: msg.mediaMimeType,
                mediaSizeBytes: msg.mediaSizeBytes,
                metadata: msg.metadata,
                createdAt: msg.createdAt,
            };
        });
    }

    async sendMessage(
        caseId: string,
        data: { content: string; isInternal: boolean; senderId?: string; file?: UploadedFile }
    ): Promise<{
        id: string;
        content: string;
        senderType: string;
        messageType: string;
        sender: { id: string; name: string } | null;
        isInternal: boolean;
        attachment: AttachmentInfo | null;
        createdAt: Date;
    }> {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        let conversation = await Conversation.findOne({
            where: { caseId },
        });

        if (!conversation) {
            conversation = await Conversation.create({
                caseId,
                sessionId: `CASE-${caseId.slice(0, 8)}`,
                channel: caseData.channel,
                customerMobile: caseData.customerMobile,
                customerName: caseData.customerName,
                customerId: caseData.customerId,
                isAiHandling: false,
                handledBy: data.senderId,
                isActive: true,
            });
        }

        const sender = data.senderId ? await userRepository.findById(data.senderId) : null;

        // Validate file before starting the transaction to fail fast on invalid input
        if (data.file) {
            validateUploadedFile(data.file);
        }

        let filePath: string | null = null;
        let attachmentInfo: AttachmentInfo | null = null;

        const transaction = await sequelize.transaction();
        try {
            const message = await Message.create(
                {
                    conversationId: conversation.id,
                    senderType: data.senderId ? SenderType.AGENT : SenderType.CUSTOMER,
                    senderId: data.senderId || null,
                    messageType: MessageType.TEXT,
                    content: data.content,
                    isInternalNote: data.isInternal,
                },
                { transaction }
            );

            if (data.file) {
                const ext = path.extname(data.file.originalname).toLowerCase();
                const fileName = `${uuidv4()}${ext}`;
                filePath = path.join(UPLOAD_DIR, fileName);

                // Create DB record inside transaction before writing to disk
                const attachment = await attachmentRepository.create(
                    {
                        caseId,
                        messageId: message.id,
                        fileName,
                        originalName: data.file.originalname,
                        mimeType: data.file.mimetype,
                        sizeBytes: data.file.size,
                        storageUrl: filePath,
                        uploadedBy: data.senderId,
                        sourceChannel: AttachmentSourceChannel.EMPLOYEE_PORTAL,
                        uploadedByType: UploaderType.AGENT,
                    },
                    { transaction }
                );

                // Write to disk only after DB record succeeds
                fs.writeFileSync(filePath, data.file.buffer);

                attachmentInfo = {
                    id: attachment.id,
                    fileName: attachment.fileName,
                    originalName: attachment.originalName,
                    mimeType: attachment.mimeType,
                    sizeBytes: attachment.sizeBytes,
                    downloadUrl: `/api/v1/attachments/${attachment.id}/download`,
                };

                logger.info(
                    { attachmentId: attachment.id, messageId: message.id, caseId },
                    'File attached to message'
                );
            }

            await conversation.update({ lastMessageAt: new Date() }, { transaction });
            await transaction.commit();

            const result = {
                id: message.id,
                content: message.content,
                senderType: message.senderType,
                messageType: message.messageType,
                sender: sender
                    ? { id: sender.id, name: `${sender.firstName} ${sender.lastName}`.trim() }
                    : null,
                isInternal: message.isInternalNote,
                attachment: attachmentInfo,
                createdAt: message.createdAt,
            };

            if (!data.isInternal) {
                // Notify agent dashboard via Socket.IO
                if (socketService.isInitialized()) {
                    socketService.notifyNewMessage(caseId, {
                        id: message.id,
                        caseId,
                        conversationId: conversation.id,
                        senderType: message.senderType,
                        senderId: data.senderId ?? '',
                        senderName: sender ? `${sender.firstName} ${sender.lastName}` : null,
                        content: message.content,
                        isInternal: message.isInternalNote,
                        attachment: attachmentInfo,
                        createdAt: message.createdAt,
                    });
                }

                // Route message to customer via channel adapter (e.g., WebChat)
                // Only for agent messages (messages with a senderId)
                if (data.senderId) {
                    try {
                        const outboundMessage: OutboundMessage = {
                            conversationId: conversation.id,
                            messageId: message.id,
                            channel: conversation.channel,
                            recipientIdentifier: conversation.customerMobile || '',
                            recipientName: conversation.customerName || undefined,
                            content: message.content,
                            senderType: message.senderType,
                            senderName: sender
                                ? `${sender.firstName} ${sender.lastName}`
                                : 'Support Agent',
                            messageType: attachmentInfo
                                ? MessageType.DOCUMENT
                                : message.messageType,
                            metadata: {
                                caseId,
                                attachments: attachmentInfo
                                    ? [
                                          {
                                              type: 'document' as const,
                                              url: attachmentInfo.downloadUrl,
                                              fileName: attachmentInfo.originalName,
                                              mimeType: attachmentInfo.mimeType,
                                          },
                                      ]
                                    : undefined,
                            },
                        };
                        const routeResult = await channelRouter.routeOutbound(outboundMessage);
                        if (routeResult.success) {
                            logger.info(
                                { messageId: message.id, conversationId: conversation.id },
                                'Agent message routed to customer'
                            );
                        } else {
                            logger.warn(
                                { error: routeResult.error, messageId: message.id },
                                'Failed to route agent message to customer'
                            );
                        }
                    } catch (routeError) {
                        logger.error(
                            { error: routeError, messageId: message.id },
                            'Failed to route agent message to customer'
                        );
                        // Don't fail the whole operation if routing fails
                    }
                }
            }

            return result;
        } catch (error) {
            await transaction.rollback();
            // Clean up file from disk if it was written before the error
            if (filePath && fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
            throw error;
        }
    }

    /**
     * Get dashboard statistics for an agent.
     * Returns alerts, workload breakdown, and today's performance.
     */
    async getAgentDashboardStats(agentId: string): Promise<AgentDashboardStats> {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        // Get all active cases assigned to this agent
        const assignedCases = await Case.findAll({
            where: {
                assignedTo: agentId,
                status: { [Op.in]: ACTIVE_STATUSES },
            },
            include: [{ model: Category, as: 'category', attributes: ['id', 'code', 'name'] }],
        });

        // Get SLA records for assigned cases
        const caseIds = assignedCases.map((c) => c.id);
        const slaRecords =
            caseIds.length > 0
                ? await CaseSlaRecord.findAll({
                      where: {
                          caseId: { [Op.in]: caseIds },
                          slaType: SlaType.RESOLUTION,
                          status: { [Op.in]: [SlaStatus.PENDING, SlaStatus.BREACHED] },
                      },
                  })
                : [];

        // Map SLA records by caseId for quick lookup
        const slaMap = new Map<string, CaseSlaRecord>();
        for (const sla of slaRecords) {
            slaMap.set(sla.caseId, sla);
        }

        // Find cases where customer is waiting for response
        const customersWaiting: CaseSummary[] = [];
        for (const caseData of assignedCases) {
            const conversation = await conversationRepository.findByCaseId(caseData.id);
            if (!conversation) continue;

            const messages = await messageRepository.findByConversation(conversation.id, {
                limit: 1,
                includeInternalNotes: false,
            });

            if (messages.length > 0 && messages[0].senderType === SenderType.CUSTOMER) {
                const waitingMinutes = Math.floor(
                    (now.getTime() - messages[0].createdAt.getTime()) / 60000
                );
                customersWaiting.push({
                    id: caseData.id,
                    caseNumber: caseData.caseNumber,
                    customerName: caseData.customerName,
                    priority: caseData.priority,
                    status: caseData.status,
                    categoryName:
                        (caseData as Case & { category?: Category }).category?.name || null,
                    waitingMinutes,
                });
            }
        }

        // Sort by longest waiting first
        customersWaiting.sort((a, b) => (b.waitingMinutes || 0) - (a.waitingMinutes || 0));

        // Find SLA breached and at-risk cases
        const slaBreached: CaseSummary[] = [];
        const slaAtRisk: CaseSummary[] = [];
        const twoHoursInMs = 2 * 60 * 60 * 1000;

        for (const caseData of assignedCases) {
            const sla = slaMap.get(caseData.id);
            if (!sla) continue;

            const msRemaining = sla.adjustedDueTime.getTime() - now.getTime();
            const minutesRemaining = Math.floor(msRemaining / 60000);

            const caseSummary: CaseSummary = {
                id: caseData.id,
                caseNumber: caseData.caseNumber,
                customerName: caseData.customerName,
                priority: caseData.priority,
                status: caseData.status,
                categoryName: (caseData as Case & { category?: Category }).category?.name || null,
                slaMinutesRemaining: minutesRemaining,
            };

            if (sla.status === SlaStatus.BREACHED || msRemaining <= 0) {
                slaBreached.push(caseSummary);
            } else if (msRemaining <= twoHoursInMs) {
                slaAtRisk.push(caseSummary);
            }
        }

        // Sort by nearest breach first
        slaAtRisk.sort((a, b) => (a.slaMinutesRemaining || 0) - (b.slaMinutesRemaining || 0));
        slaBreached.sort((a, b) => (a.slaMinutesRemaining || 0) - (b.slaMinutesRemaining || 0));

        // Calculate workload breakdown
        const byStatus: Record<string, number> = {};
        const byPriority: Record<string, number> = {};

        for (const caseData of assignedCases) {
            byStatus[caseData.status] = (byStatus[caseData.status] || 0) + 1;
            byPriority[caseData.priority] = (byPriority[caseData.priority] || 0) + 1;
        }

        // Get today's stats - cases received (assigned to this agent today)
        const casesReceivedToday = await Case.count({
            where: {
                assignedTo: agentId,
                assignedAt: { [Op.gte]: todayStart },
            },
        });

        // Cases resolved today by this agent
        const casesResolvedToday = await Case.count({
            where: {
                resolvedBy: agentId,
                resolvedAt: { [Op.gte]: todayStart },
            },
        });

        // Get unassigned cases in agent's queues
        const agentQueues = await queueMemberRepository.findQueuesByMember(agentId);
        const queueIds = agentQueues.map((q: Queue) => q.id);

        let unassignedCases: CaseSummary[] = [];
        if (queueIds.length > 0) {
            const unassigned = await Case.findAll({
                where: {
                    assignedQueueId: { [Op.in]: queueIds },
                    assignedTo: null,
                    status: { [Op.in]: [CaseStatus.NEW, CaseStatus.ACKNOWLEDGED] },
                },
                include: [{ model: Category, as: 'category', attributes: ['id', 'code', 'name'] }],
                limit: 10,
                order: [['createdAt', 'ASC']],
            });

            unassignedCases = unassigned.map((c) => ({
                id: c.id,
                caseNumber: c.caseNumber,
                customerName: c.customerName,
                priority: c.priority,
                status: c.status,
                categoryName: (c as Case & { category?: Category }).category?.name || null,
            }));
        }

        return {
            alerts: {
                customersWaiting: {
                    count: customersWaiting.length,
                    oldestWaitMinutes: customersWaiting[0]?.waitingMinutes || null,
                    cases: customersWaiting.slice(0, 5),
                },
                slaBreached: {
                    count: slaBreached.length,
                    cases: slaBreached.slice(0, 5),
                },
                slaAtRisk: {
                    count: slaAtRisk.length,
                    nearestBreachMinutes: slaAtRisk[0]?.slaMinutesRemaining || null,
                    cases: slaAtRisk.slice(0, 5),
                },
            },
            workload: {
                total: assignedCases.length,
                byStatus,
                byPriority,
            },
            todayStats: {
                received: casesReceivedToday,
                resolved: casesResolvedToday,
                avgResponseMinutes: null, // TODO: Calculate from message timestamps
            },
            unassignedInMyQueues: {
                count: unassignedCases.length,
                cases: unassignedCases,
            },
        };
    }

    /**
     * Get dashboard statistics for a GRO (Grievance Redressal Officer).
     * Returns team overview, escalations, SLA monitoring, and today's activity.
     */
    async getGRODashboardStats(groId: string): Promise<GRODashboardStats> {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const twoHoursInMs = 2 * 60 * 60 * 1000;

        // Get escalated cases assigned to this GRO
        const myEscalatedCases = await Case.findAll({
            where: {
                assignedTo: groId,
                isEscalated: true,
                status: { [Op.in]: ACTIVE_STATUSES },
            },
            include: [{ model: Category, as: 'category', attributes: ['id', 'code', 'name'] }],
            order: [['createdAt', 'DESC']],
        });

        // Get unassigned escalated cases (waiting for GRO to pick up)
        const unassignedEscalated = await Case.count({
            where: {
                isEscalated: true,
                assignedTo: null,
                status: { [Op.in]: ACTIVE_STATUSES },
            },
        });

        // Get all agents (AGENT role only, not GRO) with their presence
        const allAgents = await User.findAll({
            where: {
                role: UserRole.AGENT,
                status: UserStatus.ACTIVE,
            },
            attributes: ['id', 'firstName', 'lastName', 'role'],
            include: [
                {
                    model: AgentPresence,
                    as: 'presence',
                    attributes: ['status', 'socketId'],
                    required: false,
                },
            ],
        });

        // Get case counts and SLA status per agent
        const teamMembers: TeamMemberStats[] = [];
        let totalTeamOpenCases = 0;
        let totalTeamSlaBreached = 0;
        let totalTeamSlaPending = 0;

        for (const agent of allAgents) {
            const agentCases = await Case.findAll({
                where: {
                    assignedTo: agent.id,
                    status: { [Op.in]: ACTIVE_STATUSES },
                },
            });

            const agentCaseIds = agentCases.map((c) => c.id);
            let breached = 0;
            let atRisk = 0;
            let pending = 0;

            if (agentCaseIds.length > 0) {
                const slaRecords = await CaseSlaRecord.findAll({
                    where: {
                        caseId: { [Op.in]: agentCaseIds },
                        slaType: SlaType.RESOLUTION,
                        status: { [Op.in]: [SlaStatus.PENDING, SlaStatus.BREACHED] },
                    },
                });

                for (const sla of slaRecords) {
                    if (sla.status === SlaStatus.BREACHED) {
                        breached++;
                    } else {
                        pending++;
                        const msRemaining = sla.adjustedDueTime.getTime() - now.getTime();
                        if (msRemaining <= twoHoursInMs && msRemaining > 0) {
                            atRisk++;
                        }
                    }
                }
            }

            const compliance =
                agentCases.length > 0
                    ? Math.round(((agentCases.length - breached) / agentCases.length) * 100)
                    : 100;

            const presence = (agent as User & { presence?: AgentPresence }).presence;
            const isOnline =
                presence?.socketId !== null && presence?.status !== AgentPresenceStatus.OFFLINE;

            teamMembers.push({
                id: agent.id,
                name: `${agent.firstName} ${agent.lastName}`,
                role: agent.role,
                isOnline,
                openCases: agentCases.length,
                slaBreached: breached,
                slaAtRisk: atRisk,
                slaCompliance: compliance,
            });

            totalTeamOpenCases += agentCases.length;
            totalTeamSlaBreached += breached;
            totalTeamSlaPending += pending;
        }

        // Sort by open cases descending
        teamMembers.sort((a, b) => b.openCases - a.openCases);

        // Calculate team-wide SLA compliance
        const teamSlaCompliance =
            totalTeamOpenCases > 0
                ? Math.round(
                      ((totalTeamOpenCases - totalTeamSlaBreached) / totalTeamOpenCases) * 100
                  )
                : 100;

        // Get all team SLA at-risk cases
        const allActiveCases = await Case.findAll({
            where: {
                status: { [Op.in]: ACTIVE_STATUSES },
                assignedTo: { [Op.ne]: null },
            },
            include: [
                { model: Category, as: 'category', attributes: ['id', 'code', 'name'] },
                { model: User, as: 'assignee', attributes: ['id', 'firstName', 'lastName'] },
            ],
        });

        const activeCaseIds = allActiveCases.map((c) => c.id);
        const allSlaRecords =
            activeCaseIds.length > 0
                ? await CaseSlaRecord.findAll({
                      where: {
                          caseId: { [Op.in]: activeCaseIds },
                          slaType: SlaType.RESOLUTION,
                          status: { [Op.in]: [SlaStatus.PENDING, SlaStatus.BREACHED] },
                      },
                  })
                : [];

        const slaMapAll = new Map<string, CaseSlaRecord>();
        for (const sla of allSlaRecords) {
            slaMapAll.set(sla.caseId, sla);
        }

        const teamSlaAtRiskCases: CaseSummary[] = [];
        for (const caseData of allActiveCases) {
            const sla = slaMapAll.get(caseData.id);
            if (!sla) continue;

            const msRemaining = sla.adjustedDueTime.getTime() - now.getTime();
            if (msRemaining <= twoHoursInMs && msRemaining > 0) {
                const assignee = (caseData as Case & { assignee?: User }).assignee;
                teamSlaAtRiskCases.push({
                    id: caseData.id,
                    caseNumber: caseData.caseNumber,
                    customerName: caseData.customerName,
                    priority: caseData.priority,
                    status: caseData.status,
                    categoryName:
                        (caseData as Case & { category?: Category }).category?.name || null,
                    slaMinutesRemaining: Math.floor(msRemaining / 60000),
                });
            }
        }

        teamSlaAtRiskCases.sort(
            (a, b) => (a.slaMinutesRemaining || 0) - (b.slaMinutesRemaining || 0)
        );

        // Today's stats
        const escalationsHandledToday = await Case.count({
            where: {
                isEscalated: true,
                assignedTo: groId,
                assignedAt: { [Op.gte]: todayStart },
            },
        });

        // For GRO, count cases they APPROVED (not just directly resolved)
        // A GRO's main activity is approving resolutions, so we count approvedBy
        const casesResolvedToday = await Case.count({
            where: {
                [Op.or]: [
                    { resolvedBy: groId },
                    { approvedBy: groId },
                ],
                resolvedAt: { [Op.gte]: todayStart },
            },
        });

        const casesClosedToday = await Case.count({
            where: {
                closedBy: groId,
                closedAt: { [Op.gte]: todayStart },
            },
        });

        // Escalation trend (last 7 days)
        const escalationTrend: { date: string; count: number }[] = [];
        for (let i = 6; i >= 0; i--) {
            const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
            const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

            const count = await Case.count({
                where: {
                    isEscalated: true,
                    escalatedAt: {
                        [Op.gte]: dayStart,
                        [Op.lt]: dayEnd,
                    },
                },
            });

            escalationTrend.push({
                date: dayStart.toISOString().split('T')[0],
                count,
            });
        }

        // Map my escalated cases to CaseSummary
        const myEscalationSummaries: CaseSummary[] = myEscalatedCases.map((c) => ({
            id: c.id,
            caseNumber: c.caseNumber,
            customerName: c.customerName,
            priority: c.priority,
            status: c.status,
            categoryName: (c as Case & { category?: Category }).category?.name || null,
        }));

        return {
            alerts: {
                escalationsWaiting: myEscalatedCases.length,
                slaBreachedTeam: totalTeamSlaBreached,
                unassignedEscalated,
            },
            myEscalations: {
                total: myEscalatedCases.length,
                cases: myEscalationSummaries.slice(0, 10),
            },
            teamSlaAtRisk: {
                count: teamSlaAtRiskCases.length,
                cases: teamSlaAtRiskCases.slice(0, 10),
            },
            teamOverview: {
                totalAgents: allAgents.length,
                onlineAgents: allAgents.filter((a) => {
                    const p = (a as User & { presence?: AgentPresence }).presence;
                    return p?.socketId !== null && p?.status !== AgentPresenceStatus.OFFLINE;
                }).length,
                totalOpenCases: totalTeamOpenCases,
                slaCompliance: teamSlaCompliance,
                members: teamMembers.slice(0, 10),
            },
            todayStats: {
                escalationsHandled: escalationsHandledToday,
                casesResolved: casesResolvedToday,
                casesClosed: casesClosedToday,
            },
            escalationTrend,
        };
    }

    // ─── Investigation Notes ─────────────────────────────────────────────────────

    async addInvestigationNote(
        caseId: string,
        dto: {
            findingType: InvestigationFindingType;
            title?: string;
            content: string;
            evidenceLinks?: string[];
            relatedAmount?: number;
            relatedTransactionIds?: string[];
            internalTeam?: string;
            requiresApproval?: boolean;
        },
        createdBy: string
    ) {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        const note = await investigationNoteRepository.createNote({
            caseId,
            findingType: dto.findingType,
            title: dto.title,
            content: dto.content,
            evidenceLinks: dto.evidenceLinks,
            relatedAmount: dto.relatedAmount,
            relatedTransactionIds: dto.relatedTransactionIds,
            internalTeam: dto.internalTeam,
            approvalStatus: dto.requiresApproval ? 'PENDING' : undefined,
            createdBy,
        });

        logger.info(
            {
                caseId,
                noteId: note.id,
                findingType: dto.findingType,
                createdBy,
            },
            'Investigation note added'
        );

        return this.formatInvestigationNote(note, createdBy);
    }

    async getInvestigationNotes(
        caseId: string,
        options?: { findingType?: string; grouped?: boolean }
    ) {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        if (options?.grouped) {
            return investigationNoteRepository.findByCaseGroupedByType(caseId);
        }

        const notes = await investigationNoteRepository.findByCase(caseId, {
            findingType: options?.findingType as InvestigationFindingType | undefined,
            includeUser: true,
        });

        return notes.map((note) => this.formatInvestigationNoteWithUser(note));
    }

    async getInvestigationNoteSummary(caseId: string) {
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        return investigationNoteRepository.getCaseSummary(caseId);
    }

    async getInvestigationNoteById(noteId: string) {
        const note = await investigationNoteRepository.findById(noteId);
        if (!note) {
            throw new NotFound('Investigation note not found', 'AE-NOTE001');
        }
        return note;
    }

    async updateInvestigationNote(
        caseId: string,
        noteId: string,
        dto: {
            title?: string;
            content?: string;
            evidenceLinks?: string[];
            relatedAmount?: number;
            relatedTransactionIds?: string[];
            internalTeam?: string;
        },
        updatedBy: string
    ) {
        const note = await investigationNoteRepository.findById(noteId);
        if (!note || note.caseId !== caseId) {
            throw new NotFound('Investigation note not found', 'AE-NOTE001');
        }

        const updated = await investigationNoteRepository.updateNote(noteId, {
            ...dto,
            updatedBy,
        });

        logger.info(
            {
                caseId,
                noteId,
                updatedBy,
            },
            'Investigation note updated'
        );

        return updated ? this.formatInvestigationNote(updated, updatedBy) : null;
    }

    async approveInvestigationNote(
        caseId: string,
        noteId: string,
        approvedBy: string,
        status: 'APPROVED' | 'REJECTED'
    ) {
        const note = await investigationNoteRepository.findById(noteId);
        if (!note || note.caseId !== caseId) {
            throw new NotFound('Investigation note not found', 'AE-NOTE001');
        }

        if (note.approvalStatus !== 'PENDING') {
            throw new BusinessError('Note is not pending approval', 'AE-NOTE002');
        }

        const updated = await investigationNoteRepository.approveNote(noteId, approvedBy, status);

        logger.info(
            {
                caseId,
                noteId,
                approvedBy,
                status,
            },
            'Investigation note approval updated'
        );

        return updated ? this.formatInvestigationNote(updated, approvedBy) : null;
    }

    async deleteInvestigationNote(caseId: string, noteId: string) {
        const note = await investigationNoteRepository.findById(noteId);
        if (!note || note.caseId !== caseId) {
            throw new NotFound('Investigation note not found', 'AE-NOTE001');
        }

        await investigationNoteRepository.delete(noteId);

        logger.info(
            {
                caseId,
                noteId,
            },
            'Investigation note deleted'
        );

        return { deleted: true };
    }

    private formatInvestigationNote(note: any, userId?: string) {
        return {
            id: note.id,
            caseId: note.caseId,
            findingType: note.findingType,
            title: note.title,
            content: note.content,
            evidenceLinks: note.evidenceLinks,
            relatedAmount: note.relatedAmount ? parseFloat(note.relatedAmount) : null,
            relatedTransactionIds: note.relatedTransactionIds,
            internalTeam: note.internalTeam,
            approvalStatus: note.approvalStatus,
            createdBy: note.createdBy,
            updatedBy: note.updatedBy,
            approvedBy: note.approvedBy,
            createdAt: note.createdAt,
            updatedAt: note.updatedAt,
        };
    }

    private formatInvestigationNoteWithUser(note: any) {
        const formatted = this.formatInvestigationNote(note);
        return {
            ...formatted,
            createdByUser: note.createdByUser
                ? {
                      id: note.createdByUser.id,
                      firstName: note.createdByUser.firstName,
                      lastName: note.createdByUser.lastName,
                      role: note.createdByUser.role,
                  }
                : null,
            approvedByUser: note.approvedByUser
                ? {
                      id: note.approvedByUser.id,
                      firstName: note.approvedByUser.firstName,
                      lastName: note.approvedByUser.lastName,
                      role: note.approvedByUser.role,
                  }
                : null,
        };
    }

    // ─── Resolution Suggestions (AI-Powered Resolution Assistant) ────────────────

    async getResolutionSuggestions(caseId: string) {
        // Get case details
        const caseData = await caseRepository.findById(caseId);
        if (!caseData) {
            throw new NotFound('Case not found', 'AE-CASE001');
        }

        // Get conversation messages by case ID
        const conversation = await conversationRepository.findByCaseId(caseId);
        let messages: Array<{ role: string; content: string }> = [];

        if (conversation) {
            const conversationMessages = await messageRepository.findByConversation(
                conversation.id,
                {
                    limit: 30,
                }
            );
            // Messages come in DESC order, reverse for chronological
            messages = conversationMessages.reverse().map((msg: Message) => ({
                role: msg.senderType === SenderType.CUSTOMER ? 'user' : 'assistant',
                content: msg.content,
            }));
        }

        // Get category name
        let categoryName: string | undefined;
        if (caseData.categoryId) {
            const category = await categoryRepository.findById(caseData.categoryId);
            categoryName = category?.name;
        }

        // Find similar resolved cases with investigation notes
        const similarCases = await this.findSimilarResolvedCases(caseData.categoryId);

        // Call AI service for suggestions
        const suggestions = await aiService.getResolutionSuggestions({
            caseId,
            caseNumber: caseData.caseNumber,
            category: categoryName,
            messages,
            similarCases,
        });

        return {
            caseId,
            caseNumber: caseData.caseNumber,
            category: categoryName,
            suggestions,
            similarCasesCount: similarCases.length,
        };
    }

    private async findSimilarResolvedCases(categoryId?: string | null, limit: number = 5) {
        // Find resolved cases in the same category with investigation notes
        const resolvedCases = await Case.findAll({
            where: {
                status: {
                    [Op.in]: [CaseStatus.RESOLVED, CaseStatus.CLOSED],
                },
                ...(categoryId && { categoryId }),
            },
            order: [['updatedAt', 'DESC']],
            limit: limit * 2, // Get more to filter those with investigation notes
            include: [
                {
                    model: Category,
                    as: 'category',
                    attributes: ['id', 'name'],
                },
            ],
        });

        const similarCases: Array<{
            caseNumber: string;
            rootCause: string;
            actionTaken: string;
            category?: string;
            resolutionDays?: number;
        }> = [];

        for (const resolvedCase of resolvedCases) {
            if (similarCases.length >= limit) break;

            // Get investigation notes for this case
            const notes = await investigationNoteRepository.findByCase(resolvedCase.id);

            const rootCauseNote = notes.find(
                (n) => n.findingType === InvestigationFindingType.ROOT_CAUSE
            );
            const actionNote = notes.find(
                (n) => n.findingType === InvestigationFindingType.ACTION_TAKEN
            );

            if (rootCauseNote || actionNote) {
                const resolutionDays =
                    resolvedCase.resolvedAt && resolvedCase.createdAt
                        ? Math.ceil(
                              (resolvedCase.resolvedAt.getTime() -
                                  resolvedCase.createdAt.getTime()) /
                                  (1000 * 60 * 60 * 24)
                          )
                        : undefined;

                similarCases.push({
                    caseNumber: resolvedCase.caseNumber,
                    rootCause: rootCauseNote?.content || 'Not documented',
                    actionTaken: actionNote?.content || 'Not documented',
                    category: (resolvedCase as any).category?.name,
                    resolutionDays,
                });
            }
        }

        return similarCases;
    }

    /**
     * Submit CSAT feedback for a case
     */
    async submitFeedback(caseId: string, score: number, feedback?: string): Promise<void> {
        const caseData = await caseRepository.findById(caseId);

        if (!caseData) {
            throw new Error('Case not found');
        }

        // Only allow feedback on resolved or closed cases
        if (caseData.status !== CaseStatus.RESOLVED && caseData.status !== CaseStatus.CLOSED) {
            throw new Error('Feedback can only be submitted for resolved or closed cases');
        }

        // Don't allow duplicate feedback
        if (caseData.csatScore !== null) {
            throw new Error('Feedback has already been submitted for this case');
        }

        await caseRepository.update(caseId, {
            csatScore: score,
            csatFeedback: feedback || null,
            csatSubmittedAt: new Date(),
        });

        logger.info({ caseId, caseNumber: caseData.caseNumber, score }, 'CSAT feedback submitted');
    }
}

export const caseService = new CaseService();
