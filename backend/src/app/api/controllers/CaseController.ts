import { Request, Response, NextFunction } from 'express';
import { caseService } from '../../services/CaseService';
import { queueRepository } from '../../repositories';
import { UserRole, CaseStatus } from '../../models';
import { Forbidden } from '../../common/error';

class CaseController {
    async createCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const dto = req.body;
            const createdBy = req.user?.id;

            const caseData = await caseService.createCase(dto, createdBy);

            res.status(201).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getCaseById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const viewerRole = req.user?.role;
            const viewerId = req.user?.id;

            const caseData = await caseService.getCaseById(id);

            if (viewerRole === UserRole.AGENT) {
                if (caseData.assignedAgent?.id !== viewerId) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getCaseByCaseNumber(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { caseNumber } = req.params;

            const caseData = await caseService.getCaseByCaseNumber(caseNumber);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async listCases(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const viewerRole = req.user!.role;
            const viewerId = req.user!.id;

            const {
                status,
                priority,
                channel,
                queueId,
                agentId,
                categoryId,
                customerId,
                customerMobile,
                isEscalated,
                isSensitive,
                dateFrom,
                dateTo,
                search,
                page,
                pageSize,
                sortBy,
                sortOrder,
                assignee,
                assignedTo,
            } = req.query;

            let effectiveAgentId = agentId as string | undefined;
            const effectiveQueueId = queueId as string | undefined;
            let orUnassignedEscalatedInQueue: string | undefined;
            let unassignedOnly: boolean | undefined;

            // Handle assignedTo=null filter for unassigned cases
            if (assignedTo === 'null') {
                unassignedOnly = true;
            }

            // Filter by current user's ID only when assignee=mine is passed
            if (
                assignee === 'mine' &&
                (viewerRole === UserRole.AGENT || viewerRole === UserRole.GRO)
            ) {
                effectiveAgentId = viewerId;

                // For GRO: also include unassigned escalated cases in GRO queue
                if (viewerRole === UserRole.GRO) {
                    const groQueue = await queueRepository.findGroQueue();
                    if (groQueue) {
                        orUnassignedEscalatedInQueue = groQueue.id;
                    }
                }
            }

            const result = await caseService.listCases(
                {
                    status: status as CaseStatus[] | undefined,
                    priority: priority as never,
                    channel: channel as never,
                    queueId: effectiveQueueId,
                    agentId: effectiveAgentId,
                    categoryId: categoryId as string,
                    customerId: customerId as string,
                    customerMobile: customerMobile as string,
                    isEscalated: isEscalated as boolean | undefined,
                    isSensitive: isSensitive as boolean | undefined,
                    dateFrom: dateFrom as Date | undefined,
                    dateTo: dateTo as Date | undefined,
                    search: search as string,
                    orUnassignedEscalatedInQueue,
                    unassignedOnly,
                },
                {
                    page: Number(page) || 1,
                    pageSize: Number(pageSize) || 20,
                    sortBy: sortBy as string,
                    sortOrder: sortOrder as 'asc' | 'desc',
                }
            );

            res.status(200).json({
                success: true,
                data: result.data,
                meta: {
                    timestamp: new Date().toISOString(),
                    pagination: {
                        page: result.pagination.page,
                        pageSize: result.pagination.pageSize,
                        total: result.pagination.totalItems,
                        totalPages: result.pagination.totalPages,
                    },
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async updateCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const dto = req.body;
            const updatedBy = req.user!.id;
            const viewerRole = req.user!.role;

            if (viewerRole === UserRole.AGENT) {
                const caseData = await caseService.getCaseById(id);
                if (caseData.assignedAgent?.id !== updatedBy) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            const updatedCase = await caseService.updateCase(id, dto, updatedBy);

            res.status(200).json({
                success: true,
                data: updatedCase,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async takeover(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const agentId = req.user!.id;
            const result = await caseService.takeoverCase(id, agentId);
            res.status(200).json({
                success: true,
                data: result,
                meta: { timestamp: new Date().toISOString() },
            });
        } catch (error) {
            next(error);
        }
    }

    async leaveHandover(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const agentId = req.user!.id;
            const result = await caseService.leaveCaseHandover(id, agentId);
            res.status(200).json({
                success: true,
                data: result,
                meta: { timestamp: new Date().toISOString() },
            });
        } catch (error) {
            next(error);
        }
    }

    async acknowledgeCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const acknowledgedBy = req.user!.id;

            const caseData = await caseService.acknowledgeCase(id, acknowledgedBy);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async assignCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { agentId } = req.body;
            const assignedBy = req.user!.id;

            const caseData = await caseService.assignCase(id, agentId, assignedBy);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async autoAssign(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const caseData = await caseService.autoAssignCase(id);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async reassignCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { agentId, reason } = req.body;
            const reassignedBy = req.user!.id;

            const caseData = await caseService.reassignCase(id, agentId, reassignedBy, reason);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async unassignCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { reason } = req.body || {};
            const unassignedBy = req.user!.id;

            const caseData = await caseService.unassignCase(id, unassignedBy, reason);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async startProgress(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const agentId = req.user!.id;

            const caseData = await caseService.startProgress(id, agentId);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async setAwaitingCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { reason } = req.body;
            const setBy = req.user!.id;

            const caseData = await caseService.setAwaitingCustomer(id, reason, setBy);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async setAwaitingInternal(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { reason } = req.body;
            const setBy = req.user!.id;

            const caseData = await caseService.setAwaitingInternal(id, reason, setBy);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async setAwaitingExternal(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { reason } = req.body;
            const setBy = req.user!.id;

            const caseData = await caseService.setAwaitingExternal(id, reason, setBy);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async resolveCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const dto = req.body;
            const resolvedBy = req.user!.id;
            const viewerRole = req.user!.role;

            if (viewerRole === UserRole.AGENT) {
                const caseData = await caseService.getCaseById(id);
                if (caseData.assignedAgent?.id !== resolvedBy) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            const caseData = await caseService.resolveCase(id, dto, resolvedBy);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async approveResolution(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { approvalNotes } = req.body || {};
            const approvedBy = req.user!.id;
            const viewerRole = req.user!.role;

            // Only GRO and ADMIN can approve resolutions
            if (viewerRole !== UserRole.GRO && viewerRole !== UserRole.ADMIN) {
                throw new Forbidden('Only GRO can approve resolutions', 'AE-CASE018');
            }

            const caseData = await caseService.approveResolution(id, approvedBy, approvalNotes);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async rejectResolution(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { rejectionReason } = req.body;
            const rejectedBy = req.user!.id;
            const viewerRole = req.user!.role;

            // Only GRO and ADMIN can reject resolutions
            if (viewerRole !== UserRole.GRO && viewerRole !== UserRole.ADMIN) {
                throw new Forbidden('Only GRO can reject resolutions', 'AE-CASE019');
            }

            const caseData = await caseService.rejectResolution(id, rejectedBy, rejectionReason);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getPendingApprovals(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const viewerRole = req.user!.role;

            // Only GRO and ADMIN can view pending approvals
            if (viewerRole !== UserRole.GRO && viewerRole !== UserRole.ADMIN) {
                throw new Forbidden('Only GRO can view pending approvals', 'AE-CASE020');
            }

            const cases = await caseService.getPendingApprovals();

            res.status(200).json({
                success: true,
                data: cases,
                meta: {
                    timestamp: new Date().toISOString(),
                    count: cases.length,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async closeCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { closureReason } = req.body || {};
            const closedBy = req.user!.id;

            const caseData = await caseService.closeCase(id, closedBy, closureReason);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async reopenCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { reason } = req.body;
            const reopenedBy = req.user!.id;

            const caseData = await caseService.reopenCase(id, reason, reopenedBy);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async withdrawCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { reason } = req.body;
            const withdrawnBy = req.user?.id;

            const caseData = await caseService.withdrawCase(id, reason, withdrawnBy);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async escalateCase(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const dto = req.body;
            const escalatedBy = req.user!.id;

            const caseData = await caseService.escalateCase(id, dto, escalatedBy);

            res.status(200).json({
                success: true,
                data: caseData,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async addNote(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const dto = req.body;
            const createdBy = req.user!.id;

            const note = await caseService.addNote(id, dto, createdBy);

            res.status(201).json({
                success: true,
                data: note,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getNotes(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const viewerRole = req.user?.role;

            const includeInternal = viewerRole !== undefined;

            const notes = await caseService.getNotes(id, { includeInternal });

            res.status(200).json({
                success: true,
                data: notes,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const history = await caseService.getHistory(id);

            res.status(200).json({
                success: true,
                data: history,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getValidTransitions(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const transitions = await caseService.getValidTransitionsForCase(id);

            res.status(200).json({
                success: true,
                data: { validTransitions: transitions },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getMessages(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const viewerRole = req.user?.role;
            const viewerId = req.user?.id;

            // Check access for agents
            if (viewerRole === UserRole.AGENT) {
                const caseData = await caseService.getCaseById(id);
                if (caseData.assignedAgent?.id !== viewerId) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            // Include internal notes if user is authenticated (req.user exists)
            const includeInternal = !!req.user;
            const messages = await caseService.getMessages(id, { includeInternal });

            res.status(200).json({
                success: true,
                data: messages,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async sendMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { content, isInternal } = req.body;
            const viewerRole = req.user?.role as string | undefined;

            // Staff roles send as AGENT (senderId set); CUSTOMER role or no auth sends as CUSTOMER
            const isStaff = viewerRole && ['ADMIN', 'GRO', 'AGENT'].includes(viewerRole);
            const senderId = isStaff ? req.user!.id : undefined;

            // Check access for agents — only the assigned agent can send
            if (viewerRole === UserRole.AGENT) {
                const caseData = await caseService.getCaseById(id);
                if (caseData.assignedAgent?.id !== senderId) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            // Handle file upload if present (from multer middleware)
            const file = req.file as
                | { originalname: string; mimetype: string; size: number; buffer: Buffer }
                | undefined;

            const message = await caseService.sendMessage(id, {
                content,
                isInternal: isInternal === 'true' || isInternal === true,
                senderId,
                file: file
                    ? {
                          originalname: file.originalname,
                          mimetype: file.mimetype,
                          size: file.size,
                          buffer: file.buffer,
                      }
                    : undefined,
            });

            res.status(201).json({
                success: true,
                data: message,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getAgentDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const agentId = req.user!.id;

            const stats = await caseService.getAgentDashboardStats(agentId);

            res.status(200).json({
                success: true,
                data: stats,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getGRODashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const groId = req.user!.id;

            const stats = await caseService.getGRODashboardStats(groId);

            res.status(200).json({
                success: true,
                data: stats,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async markMessagesAsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const viewerRole = req.user?.role;
            const viewerId = req.user?.id;

            // Check access for agents
            if (viewerRole === UserRole.AGENT) {
                const caseData = await caseService.getCaseById(id);
                if (caseData.assignedAgent?.id !== viewerId) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            const result = await caseService.markMessagesAsRead(id);

            res.status(200).json({
                success: true,
                data: result,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    // ─── Investigation Notes ─────────────────────────────────────────────────────

    async addInvestigationNote(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const dto = req.body;
            const createdBy = req.user!.id;
            const viewerRole = req.user?.role;
            const viewerId = req.user?.id;

            // Check access for agents
            if (viewerRole === UserRole.AGENT) {
                const caseData = await caseService.getCaseById(id);
                if (caseData.assignedAgent?.id !== viewerId) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            const note = await caseService.addInvestigationNote(id, dto, createdBy);

            res.status(201).json({
                success: true,
                data: note,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getInvestigationNotes(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { findingType, grouped } = req.query;
            const viewerRole = req.user?.role;
            const viewerId = req.user?.id;

            // Check access for agents
            if (viewerRole === UserRole.AGENT) {
                const caseData = await caseService.getCaseById(id);
                if (caseData.assignedAgent?.id !== viewerId) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            const notes = await caseService.getInvestigationNotes(id, {
                findingType: findingType as string | undefined,
                grouped: grouped === 'true',
            });

            res.status(200).json({
                success: true,
                data: notes,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async getInvestigationNoteSummary(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const { id } = req.params;
            const viewerRole = req.user?.role;
            const viewerId = req.user?.id;

            // Check access for agents
            if (viewerRole === UserRole.AGENT) {
                const caseData = await caseService.getCaseById(id);
                if (caseData.assignedAgent?.id !== viewerId) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            const summary = await caseService.getInvestigationNoteSummary(id);

            res.status(200).json({
                success: true,
                data: summary,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async updateInvestigationNote(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, noteId } = req.params;
            const dto = req.body;
            const updatedBy = req.user!.id;
            const viewerRole = req.user?.role;
            const viewerId = req.user?.id;

            // Check access for agents
            if (viewerRole === UserRole.AGENT) {
                const caseData = await caseService.getCaseById(id);
                if (caseData.assignedAgent?.id !== viewerId) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            const note = await caseService.updateInvestigationNote(id, noteId, dto, updatedBy);

            res.status(200).json({
                success: true,
                data: note,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async approveInvestigationNote(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, noteId } = req.params;
            const { status } = req.body;
            const approvedBy = req.user!.id;

            const note = await caseService.approveInvestigationNote(id, noteId, approvedBy, status);

            res.status(200).json({
                success: true,
                data: note,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    async deleteInvestigationNote(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, noteId } = req.params;
            const viewerRole = req.user?.role;
            const viewerId = req.user?.id;

            // Only allow deletion by admin/GRO or the creator
            const note = await caseService.getInvestigationNoteById(noteId);
            if (viewerRole === UserRole.AGENT) {
                if (note.createdBy !== viewerId) {
                    throw new Forbidden('You can only delete your own notes', 'AE-CASE005');
                }
            }

            await caseService.deleteInvestigationNote(id, noteId);

            res.status(200).json({
                success: true,
                data: { deleted: true },
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    // ─── Resolution Suggestions ──────────────────────────────────────────────────

    async getResolutionSuggestions(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const viewerRole = req.user?.role;
            const viewerId = req.user?.id;

            // Check access for agents - must be assigned to case
            if (viewerRole === UserRole.AGENT) {
                const caseData = await caseService.getCaseById(id);
                if (caseData.assignedAgent?.id !== viewerId) {
                    throw new Forbidden('Case not assigned to you', 'AE-CASE004');
                }
            }

            const suggestions = await caseService.getResolutionSuggestions(id);

            res.status(200).json({
                success: true,
                data: suggestions,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    // ─── CSAT Feedback ───────────────────────────────────────────────────────────

    async submitFeedback(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const { score, feedback } = req.body;

            if (!score || score < 1 || score > 5) {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'AE-CASE030',
                        message: 'Score must be between 1 and 5',
                    },
                });
                return;
            }

            await caseService.submitFeedback(id, score, feedback);

            res.status(200).json({
                success: true,
                message: 'Thank you for your feedback!',
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const caseController = new CaseController();
