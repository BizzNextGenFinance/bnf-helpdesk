import { z } from 'zod';

export const loginSchema = z.object({
    body: z.object({
        email: z
            .string({ required_error: 'Email is required' })
            .email('Invalid email format')
            .max(255, 'Email must be less than 255 characters')
            .transform((val) => val.toLowerCase().trim()),
        password: z
            .string({ required_error: 'Password is required' })
            .min(8, 'Password must be at least 8 characters'),
    }),
});

export const refreshTokenSchema = z.object({
    cookies: z
        .object({
            refreshToken: z.string().optional(),
        })
        .optional(),
    body: z
        .object({
            refreshToken: z.string().optional(),
        })
        .optional(),
});

export const changePasswordSchema = z.object({
    body: z
        .object({
            currentPassword: z
                .string({ required_error: 'Current password is required' })
                .min(1, 'Current password is required'),
            newPassword: z
                .string({ required_error: 'New password is required' })
                .min(8, 'Password must be at least 8 characters')
                .max(128, 'Password must be less than 128 characters')
                .regex(
                    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
                    'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
                ),
            confirmPassword: z.string({ required_error: 'Confirm password is required' }),
        })
        .refine((data) => data.newPassword === data.confirmPassword, {
            message: 'Passwords do not match',
            path: ['confirmPassword'],
        }),
});

export const forgotPasswordSchema = z.object({
    body: z.object({
        email: z
            .string({ required_error: 'Email is required' })
            .email('Invalid email format')
            .max(255, 'Email must be less than 255 characters')
            .transform((val) => val.toLowerCase().trim()),
    }),
});

export const resetPasswordSchema = z.object({
    body: z
        .object({
            token: z
                .string({ required_error: 'Reset token is required' })
                .min(1, 'Reset token is required'),
            newPassword: z
                .string({ required_error: 'New password is required' })
                .min(8, 'Password must be at least 8 characters')
                .max(128, 'Password must be less than 128 characters')
                .regex(
                    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
                    'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
                ),
            confirmPassword: z.string({ required_error: 'Confirm password is required' }),
        })
        .refine((data) => data.newPassword === data.confirmPassword, {
            message: 'Passwords do not match',
            path: ['confirmPassword'],
        }),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
