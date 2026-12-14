import { z } from 'zod';
import {
    CaseStatus,
    CasePriority,
    ChannelType,
    InvestigationFindingType,
} from '../../models/enums';

const phoneRegex = /^[6-9]\d{9}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const createCaseSchema = z.object({
    body: z.object({
        customerId: z.string().uuid('Invalid customer ID format').optional(),
        customerName: z
            .string({ required_error: 'Customer name is required' })
            .min(1, 'Customer name is required')
            .max(200, 'Customer name must be less than 200 characters')
            .trim(),
        customerMobile: z
            .string({ required_error: 'Customer mobile is required' })
            .regex(
                phoneRegex,
                'Invalid mobile number format (must be 10 digits starting with 6-9)'
            ),
        customerEmail: z
            .string()
            .regex(emailRegex, 'Invalid email format')
            .max(255, 'Email must be less than 255 characters')
            .optional()
            .nullable(),
        loanAccountNumber: z
            .string()
            .max(50, 'Loan account number must be less than 50 characters')
            .optional()
            .nullable(),
        categoryId: z
            .string({ required_error: 'Category ID is required' })
            .uuid('Invalid category ID'),
        priority: z.nativeEnum(CasePriority).optional().default(CasePriority.MEDIUM),
        channel: z.nativeEnum(ChannelType, { required_error: 'Channel is required' }),
        isSensitive: z.boolean().optional().default(false),
        sessionId: z.string().optional(), // For linking conversation before auto-assign
    }),
});

export const updateCaseSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z
        .object({
            customerName: z
                .string()
                .min(1, 'Customer name cannot be empty')
                .max(200, 'Customer name must be less than 200 characters')
                .trim()
                .optional(),
            customerEmail: z
                .string()
                .regex(emailRegex, 'Invalid email format')
                .max(255, 'Email must be less than 255 characters')
                .optional()
                .nullable(),
            loanAccountNumber: z
                .string()
                .max(50, 'Loan account number must be less than 50 characters')
                .optional()
                .nullable(),
            categoryId: z.string().uuid('Invalid category ID').optional(),
            priority: z.nativeEnum(CasePriority).optional(),
            isSensitive: z.boolean().optional(),
        })
        .refine((data) => Object.keys(data).length > 0, {
            message: 'At least one field must be provided for update',
        }),
});

export const listCasesSchema = z.object({
    query: z.object({
        status: z
            .string()
            .optional()
            .transform((val) => {
                if (!val) return undefined;
                const statuses = val.split(',').map((s) => s.trim().toUpperCase());
                return statuses.filter((s) => Object.values(CaseStatus).includes(s as CaseStatus));
            }),
        priority: z
            .string()
            .optional()
            .transform((val) => {
                if (!val) return undefined;
                const priorities = val.split(',').map((p) => p.trim().toUpperCase());
                return priorities.filter((p) =>
                    Object.values(CasePriority).includes(p as CasePriority)
                );
            }),
        channel: z
            .string()
            .optional()
            .transform((val) => {
                if (!val) return undefined;
                return Object.values(ChannelType).includes(val.toUpperCase() as ChannelType)
                    ? val.toUpperCase()
                    : undefined;
            }),
        queueId: z.string().uuid('Invalid queue ID').optional(),
        agentId: z.string().uuid('Invalid agent ID').optional(),
        categoryId: z.string().uuid('Invalid category ID').optional(),
        customerId: z.string().max(50, 'Customer ID too long').optional(),
        customerMobile: z.string().optional(),
        isEscalated: z
            .string()
            .optional()
            .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
        isSensitive: z
            .string()
            .optional()
            .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
        dateFrom: z
            .string()
            .optional()
            .transform((val) => (val ? new Date(val) : undefined))
            .refine((val) => !val || !isNaN(val.getTime()), 'Invalid date format'),
        dateTo: z
            .string()
            .optional()
            .transform((val) => (val ? new Date(val) : undefined))
            .refine((val) => !val || !isNaN(val.getTime()), 'Invalid date format'),
        search: z.string().max(100, 'Search term too long').optional(),
        page: z
            .string()
            .optional()
            .transform((val) => (val ? parseInt(val, 10) : 1))
            .refine((val) => val > 0, 'Page must be greater than 0'),
        pageSize: z
            .string()
            .optional()
            .transform((val) => (val ? parseInt(val, 10) : 20))
            .refine((val) => val > 0 && val <= 100, 'Page size must be between 1 and 100'),
        sortBy: z.string().optional().default('createdAt'),
        sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
    }),
});

export const caseIdParamSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
});

export const caseNumberParamSchema = z.object({
    params: z.object({
        caseNumber: z
            .string()
            .regex(/^BNF-\d{4}-\d{5}$/, 'Invalid case number format (expected BNF-YYYY-XXXXX)'),
    }),
});

export const assignCaseSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z.object({
        agentId: z.string({ required_error: 'Agent ID is required' }).uuid('Invalid agent ID'),
    }),
});

export const reassignCaseSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z.object({
        agentId: z.string({ required_error: 'Agent ID is required' }).uuid('Invalid agent ID'),
        reason: z.string().max(500, 'Reason must be less than 500 characters').optional(),
    }),
});

export const awaitingReasonSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z.object({
        reason: z
            .string({ required_error: 'Reason is required' })
            .min(1, 'Reason is required')
            .max(500, 'Reason must be less than 500 characters')
            .trim(),
    }),
});

export const resolveCaseSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z.object({
        resolutionSummary: z
            .string({ required_error: 'Resolution summary is required' })
            .min(1, 'Resolution summary is required')
            .max(2000, 'Resolution summary must be less than 2000 characters')
            .trim(),
        resolutionAction: z
            .string()
            .max(2000, 'Resolution action must be less than 2000 characters')
            .trim()
            .optional(),
    }),
});

export const closeCaseSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z
        .object({
            closureReason: z
                .string()
                .max(500, 'Closure reason must be less than 500 characters')
                .trim()
                .optional(),
        })
        .optional(),
});

export const reopenCaseSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z.object({
        reason: z
            .string({ required_error: 'Reopen reason is required' })
            .min(1, 'Reopen reason is required')
            .max(500, 'Reason must be less than 500 characters')
            .trim(),
    }),
});

export const withdrawCaseSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z.object({
        reason: z
            .string({ required_error: 'Withdrawal reason is required' })
            .min(1, 'Withdrawal reason is required')
            .max(500, 'Reason must be less than 500 characters')
            .trim(),
    }),
});

export const escalateCaseSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z.object({
        reason: z
            .string({ required_error: 'Escalation reason is required' })
            .min(1, 'Escalation reason is required')
            .max(500, 'Reason must be less than 500 characters')
            .trim(),
        escalateTo: z.enum(['GRO']).optional().default('GRO'),
    }),
});

export const addNoteSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z.object({
        content: z
            .string({ required_error: 'Note content is required' })
            .min(1, 'Note content is required')
            .max(5000, 'Note content must be less than 5000 characters')
            .trim(),
        isInternal: z.boolean().optional().default(true),
    }),
});

export type CreateCaseInput = z.infer<typeof createCaseSchema>;
export type UpdateCaseInput = z.infer<typeof updateCaseSchema>;
export type ListCasesInput = z.infer<typeof listCasesSchema>;
export type AssignCaseInput = z.infer<typeof assignCaseSchema>;
export type ReassignCaseInput = z.infer<typeof reassignCaseSchema>;
export type AwaitingReasonInput = z.infer<typeof awaitingReasonSchema>;
export type ResolveCaseInput = z.infer<typeof resolveCaseSchema>;
export type CloseCaseInput = z.infer<typeof closeCaseSchema>;
export type ReopenCaseInput = z.infer<typeof reopenCaseSchema>;
export type WithdrawCaseInput = z.infer<typeof withdrawCaseSchema>;
export type EscalateCaseInput = z.infer<typeof escalateCaseSchema>;
export type AddNoteInput = z.infer<typeof addNoteSchema>;

// Investigation Note Validators
export const addInvestigationNoteSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
    }),
    body: z.object({
        findingType: z.nativeEnum(InvestigationFindingType, {
            required_error: 'Finding type is required',
        }),
        title: z.string().max(255, 'Title must be less than 255 characters').trim().optional(),
        content: z
            .string({ required_error: 'Content is required' })
            .min(1, 'Content is required')
            .max(10000, 'Content must be less than 10000 characters')
            .trim(),
        evidenceLinks: z.array(z.string().max(500)).max(20).optional(),
        relatedAmount: z.number().min(0).optional(),
        relatedTransactionIds: z.array(z.string().max(100)).max(50).optional(),
        internalTeam: z.string().max(100).trim().optional(),
        requiresApproval: z.boolean().optional().default(false),
    }),
});

export const updateInvestigationNoteSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
        noteId: z.string().uuid('Invalid note ID'),
    }),
    body: z.object({
        title: z.string().max(255, 'Title must be less than 255 characters').trim().optional(),
        content: z
            .string()
            .min(1, 'Content cannot be empty')
            .max(10000, 'Content must be less than 10000 characters')
            .trim()
            .optional(),
        evidenceLinks: z.array(z.string().max(500)).max(20).optional(),
        relatedAmount: z.number().min(0).optional(),
        relatedTransactionIds: z.array(z.string().max(100)).max(50).optional(),
        internalTeam: z.string().max(100).trim().optional(),
    }),
});

export const investigationNoteIdParamSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
        noteId: z.string().uuid('Invalid note ID'),
    }),
});

export const approveInvestigationNoteSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid case ID'),
        noteId: z.string().uuid('Invalid note ID'),
    }),
    body: z.object({
        status: z.enum(['APPROVED', 'REJECTED'], {
            required_error: 'Approval status is required',
        }),
    }),
});

export type AddInvestigationNoteInput = z.infer<typeof addInvestigationNoteSchema>;
export type UpdateInvestigationNoteInput = z.infer<typeof updateInvestigationNoteSchema>;
export type ApproveInvestigationNoteInput = z.infer<typeof approveInvestigationNoteSchema>;
