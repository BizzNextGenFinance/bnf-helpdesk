import { BaseRepository, BaseRepositoryOptions } from './BaseRepository';
import {
    InvestigationNote,
    InvestigationNoteAttributes,
    InvestigationNoteCreationAttributes,
    User,
} from '../models';
import { InvestigationFindingType } from '../models/enums';

export interface CreateInvestigationNoteDto {
    caseId: string;
    findingType: InvestigationFindingType;
    title?: string;
    content: string;
    evidenceLinks?: string[];
    relatedAmount?: number;
    relatedTransactionIds?: string[];
    internalTeam?: string;
    approvedBy?: string;
    approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdBy: string;
}

export interface UpdateInvestigationNoteDto {
    title?: string;
    content?: string;
    evidenceLinks?: string[];
    relatedAmount?: number;
    relatedTransactionIds?: string[];
    internalTeam?: string;
    approvedBy?: string;
    approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
    updatedBy: string;
}

export interface InvestigationNoteSummary {
    totalNotes: number;
    byType: Record<InvestigationFindingType, number>;
    hasRootCause: boolean;
    hasEvidence: boolean;
    hasApproval: boolean;
    pendingApprovals: number;
}

export class InvestigationNoteRepository extends BaseRepository<
    InvestigationNote,
    InvestigationNoteAttributes,
    InvestigationNoteCreationAttributes
> {
    constructor() {
        super(InvestigationNote);
    }

    async createNote(
        dto: CreateInvestigationNoteDto,
        options?: { transaction?: BaseRepositoryOptions['transaction'] }
    ): Promise<InvestigationNote> {
        return this.create(
            {
                caseId: dto.caseId,
                findingType: dto.findingType,
                title: dto.title || this.getDefaultTitle(dto.findingType),
                content: dto.content,
                evidenceLinks: dto.evidenceLinks || null,
                relatedAmount: dto.relatedAmount || null,
                relatedTransactionIds: dto.relatedTransactionIds || null,
                internalTeam: dto.internalTeam || null,
                approvedBy: dto.approvedBy || null,
                approvalStatus: dto.approvalStatus || null,
                createdBy: dto.createdBy,
            } as InvestigationNoteCreationAttributes,
            { transaction: options?.transaction }
        );
    }

    async updateNote(
        id: string,
        dto: UpdateInvestigationNoteDto,
        options?: { transaction?: BaseRepositoryOptions['transaction'] }
    ): Promise<InvestigationNote | null> {
        const note = await this.findById(id);
        if (!note) return null;

        await note.update(
            {
                ...(dto.title !== undefined && { title: dto.title }),
                ...(dto.content !== undefined && { content: dto.content }),
                ...(dto.evidenceLinks !== undefined && { evidenceLinks: dto.evidenceLinks }),
                ...(dto.relatedAmount !== undefined && { relatedAmount: dto.relatedAmount }),
                ...(dto.relatedTransactionIds !== undefined && {
                    relatedTransactionIds: dto.relatedTransactionIds,
                }),
                ...(dto.internalTeam !== undefined && { internalTeam: dto.internalTeam }),
                ...(dto.approvedBy !== undefined && { approvedBy: dto.approvedBy }),
                ...(dto.approvalStatus !== undefined && { approvalStatus: dto.approvalStatus }),
                updatedBy: dto.updatedBy,
            },
            { transaction: options?.transaction }
        );

        return note;
    }

    async findByCase(
        caseId: string,
        options?: {
            findingType?: InvestigationFindingType;
            includeUser?: boolean;
        }
    ): Promise<InvestigationNote[]> {
        const where: Record<string, unknown> = { caseId };

        if (options?.findingType) {
            where.findingType = options.findingType;
        }

        const include = options?.includeUser
            ? [
                  {
                      model: User,
                      as: 'createdByUser',
                      attributes: ['id', 'firstName', 'lastName', 'role'],
                  },
                  {
                      model: User,
                      as: 'approvedByUser',
                      attributes: ['id', 'firstName', 'lastName', 'role'],
                  },
              ]
            : [];

        return InvestigationNote.findAll({
            where,
            order: [['createdAt', 'DESC']],
            include,
        });
    }

    async findByCaseGroupedByType(
        caseId: string
    ): Promise<Record<InvestigationFindingType, InvestigationNote[]>> {
        const notes = await this.findByCase(caseId, { includeUser: true });

        const grouped: Record<InvestigationFindingType, InvestigationNote[]> = {
            [InvestigationFindingType.ROOT_CAUSE]: [],
            [InvestigationFindingType.EVIDENCE]: [],
            [InvestigationFindingType.ACTION_TAKEN]: [],
            [InvestigationFindingType.INTERNAL_COORDINATION]: [],
            [InvestigationFindingType.CUSTOMER_COMMUNICATION]: [],
            [InvestigationFindingType.APPROVAL]: [],
            [InvestigationFindingType.FOLLOW_UP]: [],
            [InvestigationFindingType.GENERAL]: [],
        };

        for (const note of notes) {
            grouped[note.findingType].push(note);
        }

        return grouped;
    }

    async getCaseSummary(caseId: string): Promise<InvestigationNoteSummary> {
        const notes = await this.findByCase(caseId);

        const byType: Record<InvestigationFindingType, number> = {
            [InvestigationFindingType.ROOT_CAUSE]: 0,
            [InvestigationFindingType.EVIDENCE]: 0,
            [InvestigationFindingType.ACTION_TAKEN]: 0,
            [InvestigationFindingType.INTERNAL_COORDINATION]: 0,
            [InvestigationFindingType.CUSTOMER_COMMUNICATION]: 0,
            [InvestigationFindingType.APPROVAL]: 0,
            [InvestigationFindingType.FOLLOW_UP]: 0,
            [InvestigationFindingType.GENERAL]: 0,
        };

        let pendingApprovals = 0;

        for (const note of notes) {
            byType[note.findingType]++;
            if (note.approvalStatus === 'PENDING') {
                pendingApprovals++;
            }
        }

        return {
            totalNotes: notes.length,
            byType,
            hasRootCause: byType[InvestigationFindingType.ROOT_CAUSE] > 0,
            hasEvidence: byType[InvestigationFindingType.EVIDENCE] > 0,
            hasApproval: byType[InvestigationFindingType.APPROVAL] > 0,
            pendingApprovals,
        };
    }

    async findPendingApprovals(supervisorId?: string): Promise<InvestigationNote[]> {
        const where: Record<string, unknown> = {
            approvalStatus: 'PENDING',
        };

        return InvestigationNote.findAll({
            where,
            order: [['createdAt', 'ASC']],
            include: [
                {
                    model: User,
                    as: 'createdByUser',
                    attributes: ['id', 'firstName', 'lastName', 'role'],
                },
            ],
        });
    }

    async approveNote(
        id: string,
        approvedBy: string,
        status: 'APPROVED' | 'REJECTED',
        options?: { transaction?: BaseRepositoryOptions['transaction'] }
    ): Promise<InvestigationNote | null> {
        const note = await this.findById(id);
        if (!note) return null;

        await note.update(
            {
                approvedBy,
                approvalStatus: status,
                updatedBy: approvedBy,
            },
            { transaction: options?.transaction }
        );

        return note;
    }

    async countByCase(caseId: string): Promise<number> {
        return InvestigationNote.count({ where: { caseId } });
    }

    private getDefaultTitle(findingType: InvestigationFindingType): string {
        const titles: Record<InvestigationFindingType, string> = {
            [InvestigationFindingType.ROOT_CAUSE]: 'Root Cause Analysis',
            [InvestigationFindingType.EVIDENCE]: 'Evidence Collected',
            [InvestigationFindingType.ACTION_TAKEN]: 'Action Taken',
            [InvestigationFindingType.INTERNAL_COORDINATION]: 'Internal Team Coordination',
            [InvestigationFindingType.CUSTOMER_COMMUNICATION]: 'Customer Communication',
            [InvestigationFindingType.APPROVAL]: 'Approval Request',
            [InvestigationFindingType.FOLLOW_UP]: 'Follow-up Note',
            [InvestigationFindingType.GENERAL]: 'Investigation Note',
        };
        return titles[findingType];
    }
}

export const investigationNoteRepository = new InvestigationNoteRepository();
