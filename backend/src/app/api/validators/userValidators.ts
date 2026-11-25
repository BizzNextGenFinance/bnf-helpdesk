import { z } from 'zod';
import { UserRole, UserStatus } from '../../models';

const passwordSchema = z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be less than 128 characters')
    .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    );

export const createUserSchema = z.object({
    body: z.object({
        employeeId: z
            .string({ required_error: 'Employee ID is required' })
            .min(1, 'Employee ID is required')
            .max(50, 'Employee ID must be less than 50 characters')
            .trim(),
        email: z
            .string({ required_error: 'Email is required' })
            .email('Invalid email format')
            .max(255, 'Email must be less than 255 characters')
            .transform((val) => val.toLowerCase().trim()),
        firstName: z
            .string({ required_error: 'First name is required' })
            .min(1, 'First name is required')
            .max(100, 'First name must be less than 100 characters')
            .trim(),
        lastName: z
            .string({ required_error: 'Last name is required' })
            .min(1, 'Last name is required')
            .max(100, 'Last name must be less than 100 characters')
            .trim(),
        role: z.nativeEnum(UserRole, {
            required_error: 'Role is required',
            invalid_type_error: 'Invalid role',
        }),
        mobile: z
            .string()
            .max(15, 'Mobile must be less than 15 characters')
            .regex(/^\+?[\d\s-]+$/, 'Invalid mobile number format')
            .optional()
            .nullable(),
    }),
});

export const acceptInvitationSchema = z.object({
    body: z.object({
        token: z.string({ required_error: 'Invitation token is required' }).min(1),
        password: passwordSchema,
    }),
});

export const resendInvitationSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid user ID'),
    }),
});

export const updateUserSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid user ID'),
    }),
    body: z
        .object({
            firstName: z
                .string()
                .min(1, 'First name cannot be empty')
                .max(100, 'First name must be less than 100 characters')
                .trim()
                .optional(),
            lastName: z
                .string()
                .min(1, 'Last name cannot be empty')
                .max(100, 'Last name must be less than 100 characters')
                .trim()
                .optional(),
            role: z.nativeEnum(UserRole).optional(),
            mobile: z
                .string()
                .max(15, 'Mobile must be less than 15 characters')
                .regex(/^\+?[\d\s-]+$/, 'Invalid mobile number format')
                .optional()
                .nullable(),
            status: z.nativeEnum(UserStatus).optional(),
        })
        .refine((data) => Object.keys(data).length > 0, {
            message: 'At least one field must be provided for update',
        }),
});

export const listUsersSchema = z.object({
    query: z.object({
        role: z.nativeEnum(UserRole).optional(),
        status: z.nativeEnum(UserStatus).optional(),
        queueId: z.string().uuid('Invalid queue ID').optional(),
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

export const getUserByIdSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid user ID'),
    }),
});

export const userQueueSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid user ID'),
        queueId: z.string().uuid('Invalid queue ID'),
    }),
});

export const getUserQueuesSchema = z.object({
    params: z.object({
        id: z.string().uuid('Invalid user ID'),
    }),
});

export const updateProfileSchema = z.object({
    body: z
        .object({
            firstName: z
                .string()
                .min(1, 'First name cannot be empty')
                .max(100, 'First name must be less than 100 characters')
                .trim()
                .optional(),
            lastName: z
                .string()
                .min(1, 'Last name cannot be empty')
                .max(100, 'Last name must be less than 100 characters')
                .trim()
                .optional(),
            mobile: z
                .string()
                .max(15, 'Mobile must be less than 15 characters')
                .regex(/^\+?[\d\s-]+$/, 'Invalid mobile number format')
                .optional()
                .nullable(),
        })
        .refine((data) => Object.keys(data).length > 0, {
            message: 'At least one field must be provided for update',
        }),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersInput = z.infer<typeof listUsersSchema>;
export type GetUserByIdInput = z.infer<typeof getUserByIdSchema>;
export type UserQueueInput = z.infer<typeof userQueueSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
