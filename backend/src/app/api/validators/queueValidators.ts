import { z } from 'zod';

export const createQueueSchema = z.object({
    body: z.object({
        code: z
            .string({ required_error: 'Queue code is required' })
            .min(2, 'Queue code must be at least 2 characters')
            .max(20, 'Queue code must be less than 20 characters')
            .regex(
                /^[A-Za-z0-9_-]+$/,
                'Queue code can only contain letters, numbers, underscores and hyphens'
            )
            .transform((val) => val.toUpperCase().trim()),
        name: z
            .string({ required_error: 'Queue name is required' })
            .min(1, 'Queue name is required')
            .max(100, 'Queue name must be less than 100 characters')
            .trim(),
        description: z
            .string()
            .max(500, 'Description must be less than 500 characters')
            .trim()
            .optional()
            .nullable(),
        isGroQueue: z.boolean().optional().default(false),
    }),
});

export const updateQueueSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid queue ID'),
    }),
    body: z
        .object({
            name: z
                .string()
                .min(1, 'Queue name cannot be empty')
                .max(100, 'Queue name must be less than 100 characters')
                .trim()
                .optional(),
            description: z
                .string()
                .max(500, 'Description must be less than 500 characters')
                .trim()
                .optional()
                .nullable(),
        })
        .refine((data) => Object.keys(data).length > 0, {
            message: 'At least one field must be provided for update',
        }),
});

export const listQueuesSchema = z.object({
    query: z.object({
        isActive: z
            .string()
            .optional()
            .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
        isGroQueue: z
            .string()
            .optional()
            .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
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
    }),
});

export const getQueueByIdSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid queue ID'),
    }),
});

export const queueIdParamSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid queue ID'),
    }),
});

export const queueCategoryParamSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid queue ID'),
        categoryId: z.string().uuid('Invalid category ID'),
    }),
});

export const queueMemberParamSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid queue ID'),
        userId: z.string().uuid('Invalid user ID'),
    }),
});

export type CreateQueueInput = z.infer<typeof createQueueSchema>;
export type UpdateQueueInput = z.infer<typeof updateQueueSchema>;
export type ListQueuesInput = z.infer<typeof listQueuesSchema>;
export type GetQueueByIdInput = z.infer<typeof getQueueByIdSchema>;
