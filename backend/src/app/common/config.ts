import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
    PORT: z.string().default('3000'),
    API_VERSION: z.string().default('v1'),

    DB_HOST: z.string().default('localhost'),
    DB_PORT: z.string().default('5432'),
    DB_NAME: z.string().default('bnf_helpdesk'),
    DB_USER: z.string().default('postgres'),
    DB_PASSWORD: z.string().default('postgres'),
    DB_SSL: z.string().default('false'),

    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.string().default('6379'),
    REDIS_PASSWORD: z.string().optional(),

    JWT_ACCESS_SECRET: z.string().default('dev-access-secret-change-in-production'),
    JWT_REFRESH_SECRET: z.string().default('dev-refresh-secret-change-in-production'),
    JWT_ACCESS_EXPIRY: z.string().default('15m'),
    JWT_REFRESH_EXPIRY: z.string().default('7d'),

    AI_ENGINE_URL: z.string().default('http://localhost:8000/api/v1/chat/'),
    AI_TIMEOUT: z.string().default('30000'),
    AI_RETRIES: z.string().default('2'),
    AI_CONFIDENCE_THRESHOLD: z.string().default('0.7'),
    AI_CACHE_ENABLED: z.string().default('true'),
    AI_CACHE_TTL: z.string().default('3600'),
    AI_USE_MOCK: z.string().default('true'),

    // SMS - MSG91
    MSG91_AUTH_KEY: z.string().optional(),
    MSG91_SENDER_ID: z.string().default('BNFHLP'),
    MSG91_DLT_TE_ID: z.string().optional(),
    MSG91_OTP_TEMPLATE_ID: z.string().optional(),
    MSG91_ROUTE: z.string().default('4'),

    // SMS - Twilio (Fallback)
    TWILIO_ACCOUNT_SID: z.string().optional(),
    TWILIO_AUTH_TOKEN: z.string().optional(),
    TWILIO_PHONE_NUMBER: z.string().optional(),

    // SMS - AWS SNS
    AWS_SNS_SENDER_ID: z.string().default('BNFHLP'),

    // Email - AWS SES
    AWS_SES_REGION: z.string().default('ap-south-1'),
    AWS_SES_FROM_EMAIL: z.string().default('noreply@bnf.com'),
    AWS_SES_FROM_NAME: z.string().default('BNF Helpdesk'),
    AWS_SES_REPLY_EMAIL: z.string().default('helpdesk-replies@bnfl.in'),

    // Microsoft Graph API Configuration for reading email replies
    GRAPH_CLIENT_ID: z.string().optional(),
    GRAPH_CLIENT_SECRET: z.string().optional(),
    GRAPH_TENANT_ID: z.string().optional(),
    GRAPH_USER_EMAIL: z.string().optional(),
    GRAPH_POLL_INTERVAL_MS: z.string().default('30000'),

    // Notification Queue Settings
    NOTIFICATION_QUEUE_CONCURRENCY: z.string().default('5'),
    NOTIFICATION_MAX_RETRIES: z.string().default('3'),
    NOTIFICATION_RETRY_DELAY_MS: z.string().default('60000'),

    // Feature Flags
    NOTIFICATION_SMS_ENABLED: z.string().default('true'),
    NOTIFICATION_EMAIL_ENABLED: z.string().default('true'),
    NOTIFICATION_USE_MOCK: z.string().default('true'),
    NOTIFICATION_SMS_USE_MOCK: z.string().optional(), // Override for SMS only
    NOTIFICATION_EMAIL_USE_MOCK: z.string().optional(), // Override for email only

    // SMS Provider Priority (msg91 | sns | twilio) - default: msg91
    SMS_PRIMARY_PROVIDER: z.enum(['msg91', 'sns', 'twilio']).default('msg91'),

    AWS_REGION: z.string().default('ap-south-1'),
    AWS_ACCESS_KEY_ID: z.string().optional(),
    AWS_SECRET_ACCESS_KEY: z.string().optional(),
    AWS_SESSION_TOKEN: z.string().optional(),
    S3_BUCKET: z.string().optional(),
    S3_ENDPOINT: z.string().optional(),

    // Knowledge Base
    KNOWLEDGE_S3_BUCKET: z.string().default('bnf-helpdesk-documents'),
    KNOWLEDGE_MAX_FILE_SIZE: z.string().default('10485760'), // 10MB in bytes
    KNOWLEDGE_STREAM_NAME: z.string().default('knowledge:embedding:jobs'),

    RATE_LIMIT_WINDOW_MS: z.string().default('60000'),
    RATE_LIMIT_MAX_REQUESTS: z.string().default('100'),

    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

    FRONTEND_URL: z.string().default('http://localhost:5173'),

    // Attachment Configuration
    ATTACHMENT_MAX_SIZE_BYTES: z.string().default('5242880'), // 5 MB
    ATTACHMENT_ALLOWED_MIME_TYPES: z.string().default('application/pdf'),
    ATTACHMENT_ALLOWED_EXTENSIONS: z.string().default('.pdf'),
    ATTACHMENT_STORAGE_TYPE: z.enum(['local', 's3']).default('local'),
    ATTACHMENT_LOCAL_PATH: z.string().default('./uploads'),
    ATTACHMENT_S3_BUCKET: z.string().optional(),
    ATTACHMENT_PRESIGNED_URL_EXPIRY: z.string().default('900'), // 15 minutes

    // Synoriq Integration
    SYNORIQ_BASE_URL: z.string().default('https://api-preprod.synofin.tech/api-box'),
    SYNORIQ_API_KEY: z.string().optional(),
    SYNORIQ_API_SECRET: z.string().optional(),
    SYNORIQ_SOURCE: z.string().default('bnf'),
    SYNORIQ_TOKEN_REFRESH_BUFFER_SECONDS: z.string().default('60'), // Refresh token 60s before expiry
    SYNORIQ_USE_MOCK: z.string().default('false'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
    process.exit(1);
}

export const env = {
    nodeEnv: parsed.data.NODE_ENV,
    port: parseInt(parsed.data.PORT, 10),
    apiVersion: parsed.data.API_VERSION,
    isProduction: parsed.data.NODE_ENV === 'production',
    isDevelopment: parsed.data.NODE_ENV === 'development',

    db: {
        host: parsed.data.DB_HOST,
        port: parseInt(parsed.data.DB_PORT, 10),
        name: parsed.data.DB_NAME,
        user: parsed.data.DB_USER,
        password: parsed.data.DB_PASSWORD,
        ssl: parsed.data.DB_SSL === 'true',
    },

    redis: {
        host: parsed.data.REDIS_HOST,
        port: parseInt(parsed.data.REDIS_PORT, 10),
        password: parsed.data.REDIS_PASSWORD,
    },

    jwt: {
        accessSecret: parsed.data.JWT_ACCESS_SECRET,
        refreshSecret: parsed.data.JWT_REFRESH_SECRET,
        accessExpiry: parsed.data.JWT_ACCESS_EXPIRY,
        refreshExpiry: parsed.data.JWT_REFRESH_EXPIRY,
    },

    cookie: {
        accessToken: {
            name: 'accessToken',
            maxAge: 15 * 60 * 1000, // 15 minutes
            path: '/',
        },
        refreshToken: {
            name: 'refreshToken',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
            path: '/api/v1/auth',
        },
        options: {
            httpOnly: true,
            sameSite: 'none' as const,
            secure: true,
        },
    },

    ai: {
        engineUrl: parsed.data.AI_ENGINE_URL,
        timeout: parseInt(parsed.data.AI_TIMEOUT, 10),
        retries: parseInt(parsed.data.AI_RETRIES, 10),
        confidenceThreshold: parseFloat(parsed.data.AI_CONFIDENCE_THRESHOLD),
        enableCache: parsed.data.AI_CACHE_ENABLED === 'true',
        cacheTtlSeconds: parseInt(parsed.data.AI_CACHE_TTL, 10),
        useMock: parsed.data.AI_USE_MOCK === 'true',
    },

    notification: {
        sms: {
            enabled: parsed.data.NOTIFICATION_SMS_ENABLED === 'true',
            primaryProvider: parsed.data.SMS_PRIMARY_PROVIDER as 'msg91' | 'sns' | 'twilio',
            msg91: {
                authKey: parsed.data.MSG91_AUTH_KEY,
                senderId: parsed.data.MSG91_SENDER_ID,
                dltTeId: parsed.data.MSG91_DLT_TE_ID,
                otpTemplateId: parsed.data.MSG91_OTP_TEMPLATE_ID,
                route: parsed.data.MSG91_ROUTE,
            },
            twilio: {
                accountSid: parsed.data.TWILIO_ACCOUNT_SID,
                authToken: parsed.data.TWILIO_AUTH_TOKEN,
                phoneNumber: parsed.data.TWILIO_PHONE_NUMBER,
            },
            sns: {
                senderId: parsed.data.AWS_SNS_SENDER_ID,
            },
        },
        email: {
            enabled: parsed.data.NOTIFICATION_EMAIL_ENABLED === 'true',
            ses: {
                region: parsed.data.AWS_SES_REGION,
                fromEmail: parsed.data.AWS_SES_FROM_EMAIL,
                fromName: parsed.data.AWS_SES_FROM_NAME,
                replyEmail: parsed.data.AWS_SES_REPLY_EMAIL,
            },
            graph: {
                clientId: parsed.data.GRAPH_CLIENT_ID,
                clientSecret: parsed.data.GRAPH_CLIENT_SECRET,
                tenantId: parsed.data.GRAPH_TENANT_ID,
                userEmail: parsed.data.GRAPH_USER_EMAIL,
                pollIntervalMs: parseInt(parsed.data.GRAPH_POLL_INTERVAL_MS, 10),
            },
        },
        queue: {
            concurrency: parseInt(parsed.data.NOTIFICATION_QUEUE_CONCURRENCY, 10),
            maxRetries: parseInt(parsed.data.NOTIFICATION_MAX_RETRIES, 10),
            retryDelayMs: parseInt(parsed.data.NOTIFICATION_RETRY_DELAY_MS, 10),
        },
        useMock: parsed.data.NOTIFICATION_USE_MOCK === 'true',
        smsUseMock:
            parsed.data.NOTIFICATION_SMS_USE_MOCK !== undefined
                ? parsed.data.NOTIFICATION_SMS_USE_MOCK === 'true'
                : parsed.data.NOTIFICATION_USE_MOCK === 'true',
        emailUseMock:
            parsed.data.NOTIFICATION_EMAIL_USE_MOCK !== undefined
                ? parsed.data.NOTIFICATION_EMAIL_USE_MOCK === 'true'
                : parsed.data.NOTIFICATION_USE_MOCK === 'true',
    },

    aws: {
        region: parsed.data.AWS_REGION,
        accessKeyId: parsed.data.AWS_ACCESS_KEY_ID,
        secretAccessKey: parsed.data.AWS_SECRET_ACCESS_KEY,
        sessionToken: parsed.data.AWS_SESSION_TOKEN,
        s3Bucket: parsed.data.S3_BUCKET,
        s3Endpoint: parsed.data.S3_ENDPOINT,
    },

    knowledge: {
        s3Bucket: parsed.data.KNOWLEDGE_S3_BUCKET,
        maxFileSize: parseInt(parsed.data.KNOWLEDGE_MAX_FILE_SIZE, 10),
        streamName: parsed.data.KNOWLEDGE_STREAM_NAME,
    },

    rateLimit: {
        windowMs: parseInt(parsed.data.RATE_LIMIT_WINDOW_MS, 10),
        maxRequests: parseInt(parsed.data.RATE_LIMIT_MAX_REQUESTS, 10),
    },

    app: {
        frontendUrl: parsed.data.FRONTEND_URL,
    },

    attachments: {
        maxSizeBytes: parseInt(parsed.data.ATTACHMENT_MAX_SIZE_BYTES, 10),
        allowedMimeTypes: parsed.data.ATTACHMENT_ALLOWED_MIME_TYPES.split(',').map((s) => s.trim()),
        allowedExtensions: parsed.data.ATTACHMENT_ALLOWED_EXTENSIONS.split(',').map((s) =>
            s.trim()
        ),
        storage: {
            type: parsed.data.ATTACHMENT_STORAGE_TYPE as 'local' | 's3',
            local: {
                path: parsed.data.ATTACHMENT_LOCAL_PATH,
            },
            s3: {
                bucket: parsed.data.ATTACHMENT_S3_BUCKET,
            },
        },
        presignedUrlExpirySeconds: parseInt(parsed.data.ATTACHMENT_PRESIGNED_URL_EXPIRY, 10),
    },

    logLevel: parsed.data.LOG_LEVEL,

    synoriq: {
        baseUrl: parsed.data.SYNORIQ_BASE_URL,
        apiKey: parsed.data.SYNORIQ_API_KEY,
        apiSecret: parsed.data.SYNORIQ_API_SECRET,
        source: parsed.data.SYNORIQ_SOURCE,
        tokenRefreshBufferSeconds: parseInt(parsed.data.SYNORIQ_TOKEN_REFRESH_BUFFER_SECONDS, 10),
        useMock: parsed.data.SYNORIQ_USE_MOCK === 'true',
    },
};
