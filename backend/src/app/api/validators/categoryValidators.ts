import { z } from 'zod';

export const createCategorySchema = z.object({
    body: z.object({
        code: z
            .string({ required_error: 'Category code is required' })
            .min(2, 'Category code must be at least 2 characters')
            .max(50, 'Category code must be less than 50 characters')
            .regex(
                /^[A-Za-z0-9_-]+$/,
                'Category code can only contain letters, numbers, underscores and hyphens'
            )
            .transform((val) => val.toUpperCase().trim()),
        name: z
            .string({ required_error: 'Category name is required' })
            .min(1, 'Category name is required')
            .max(100, 'Category name must be less than 100 characters')
            .trim(),
        description: z
            .string()
            .max(500, 'Description must be less than 500 characters')
            .trim()
            .optional()
            .nullable(),
        parentId: z.string().uuid('Invalid parent category ID').optional().nullable(),
        defaultQueueId: z.string().uuid('Invalid queue ID').optional().nullable(),
        isSensitive: z.boolean().optional().default(false),
        sortOrder: z.number().int().min(0).max(9999).optional().default(0),
    }),
});

export const updateCategorySchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid category ID'),
    }),
    body: z
        .object({
            name: z
                .string()
                .min(1, 'Category name cannot be empty')
                .max(100, 'Category name must be less than 100 characters')
                .trim()
                .optional(),
            description: z
                .string()
                .max(500, 'Description must be less than 500 characters')
                .trim()
                .optional()
                .nullable(),
            defaultQueueId: z.string().uuid('Invalid queue ID').optional().nullable(),
            isSensitive: z.boolean().optional(),
            sortOrder: z.number().int().min(0).max(9999).optional(),
        })
        .refine((data) => Object.keys(data).length > 0, {
            message: 'At least one field must be provided for update',
        }),
});

export const listCategoriesSchema = z.object({
    query: z.object({
        isActive: z
            .string()
            .optional()
            .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
        parentId: z
            .string()
            .optional()
            .transform((val) => (val === 'null' ? null : val === '' ? undefined : val))
            .refine(
                (val) =>
                    val === undefined || val === null || z.string().uuid().safeParse(val).success,
                'Invalid parent ID format'
            ),
        isSensitive: z
            .string()
            .optional()
            .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
        search: z.string().max(100, 'Search term too long').optional(),
    }),
});

export const getCategoryByIdSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid category ID'),
    }),
});

export const categoryIdParamSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid category ID'),
    }),
});

export const categoryQueueLinkSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid category ID'),
        queueId: z.string().uuid('Invalid queue ID'),
    }),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type ListCategoriesInput = z.infer<typeof listCategoriesSchema>;
export type GetCategoryByIdInput = z.infer<typeof getCategoryByIdSchema>;
export type CategoryQueueLinkInput = z.infer<typeof categoryQueueLinkSchema>;
