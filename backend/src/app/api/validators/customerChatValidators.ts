import { z } from 'zod';

/**
 * Validators for Customer Chat API
 */

export const initSessionValidator = z.object({
    body: z.object({
        sessionId: z.string().max(100).optional(),
        customerMobile: z
            .string()
            .regex(/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number'),
        customerName: z.string().max(200).optional(),
    }),
});

export const sendMessageValidator = z.object({
    body: z.object({
        sessionId: z.string().max(100),
        content: z.string().min(1).max(4000),
        messageType: z.enum(['TEXT', 'IMAGE', 'DOCUMENT']).default('TEXT'),
    }),
});

export const getHistoryValidator = z.object({
    query: z.object({
        sessionId: z.string().max(100),
        beforeId: z.string().uuid().optional(),
        limit: z.coerce.number().int().min(1).max(100).default(50),
    }),
});

export const verifyOtpValidator = z.object({
    body: z.object({
        sessionId: z.string().max(100),
        otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d+$/, 'OTP must be 6 digits'),
    }),
});

export const requestOtpValidator = z.object({
    body: z.object({
        sessionId: z.string().max(100),
        customerMobile: z
            .string()
            .regex(/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number')
            .optional(),
        customerName: z.string().max(200).optional(),
        loanId: z.string().max(50).optional(),
        skipLoanValidation: z.boolean().optional(),
    }),
});
