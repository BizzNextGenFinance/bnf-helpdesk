import { z } from 'zod';

export const classifyIntentSchema = z.object({
    body: z.object({
        message: z
            .string({ required_error: 'Message is required' })
            .min(1, 'Message cannot be empty')
            .max(5000, 'Message must be less than 5000 characters')
            .trim(),
        context: z.record(z.unknown()).optional(),
    }),
});

const conversationMessageSchema = z.object({
    role: z.enum(['customer', 'agent', 'ai']),
    content: z.string().min(1),
    timestamp: z.string().datetime().or(z.date()),
});

const loanDetailsSchema = z.object({
    loanId: z.string(),
    loanNumber: z.string(),
    productType: z.string(),
    principalAmount: z.number(),
    outstandingAmount: z.number(),
    emiAmount: z.number(),
    nextEmiDate: z.string().datetime().optional(),
    lastPaymentDate: z.string().datetime().optional(),
    status: z.string(),
});

const caseSummarySchema = z.object({
    caseNumber: z.string(),
    subject: z.string(),
    status: z.string(),
    createdAt: z.string().datetime().or(z.date()),
    categoryName: z.string().optional(),
});

export const generateResponseSchema = z.object({
    body: z.object({
        customerId: z.string().uuid('Invalid customer ID').optional(),
        customerName: z
            .string({ required_error: 'Customer name is required' })
            .min(1, 'Customer name cannot be empty')
            .max(200, 'Customer name must be less than 200 characters')
            .trim(),
        message: z
            .string({ required_error: 'Message is required' })
            .min(1, 'Message cannot be empty')
            .max(5000, 'Message must be less than 5000 characters')
            .trim(),
        conversationHistory: z.array(conversationMessageSchema).optional(),
        loanDetails: loanDetailsSchema.optional(),
        caseHistory: z.array(caseSummarySchema).optional(),
    }),
});

export const suggestCategorySchema = z.object({
    body: z.object({
        message: z
            .string({ required_error: 'Message is required' })
            .min(1, 'Message cannot be empty')
            .max(5000, 'Message must be less than 5000 characters')
            .trim(),
    }),
});

export const analyzeSentimentSchema = z.object({
    body: z.object({
        message: z
            .string({ required_error: 'Message is required' })
            .min(1, 'Message cannot be empty')
            .max(5000, 'Message must be less than 5000 characters')
            .trim(),
    }),
});

export const suggestAgentResponseSchema = z.object({
    body: z.object({
        caseId: z.string({ required_error: 'Case ID is required' }).uuid('Invalid case ID'),
        context: z
            .string({ required_error: 'Context is required' })
            .min(1, 'Context cannot be empty')
            .max(10000, 'Context must be less than 10000 characters')
            .trim(),
    }),
});

export const knowledgeSearchSchema = z.object({
    query: z.object({
        query: z
            .string({ required_error: 'Search query is required' })
            .min(1, 'Search query cannot be empty')
            .max(500, 'Search query must be less than 500 characters')
            .trim(),
        limit: z
            .string()
            .optional()
            .transform((val) => (val ? parseInt(val, 10) : 5))
            .pipe(z.number().int().min(1).max(20)),
    }),
});

export type ClassifyIntentInput = z.infer<typeof classifyIntentSchema>;
export type GenerateResponseInput = z.infer<typeof generateResponseSchema>;
export type SuggestCategoryInput = z.infer<typeof suggestCategorySchema>;
export type AnalyzeSentimentInput = z.infer<typeof analyzeSentimentSchema>;
export type SuggestAgentResponseInput = z.infer<typeof suggestAgentResponseSchema>;
export type KnowledgeSearchInput = z.infer<typeof knowledgeSearchSchema>;
