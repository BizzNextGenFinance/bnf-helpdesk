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

    AI_ENGINE_URL: z.string().default('http://localhost:8000'),

    SMS_PROVIDER: z.enum(['msg91', 'twilio']).default('msg91'),
    SMS_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().default('noreply@bnf.com'),

    AWS_REGION: z.string().default('ap-south-1'),
    AWS_ACCESS_KEY_ID: z.string().optional(),
    AWS_SECRET_ACCESS_KEY: z.string().optional(),
    S3_BUCKET: z.string().optional(),

    RATE_LIMIT_WINDOW_MS: z.string().default('60000'),
    RATE_LIMIT_MAX_REQUESTS: z.string().default('100'),

    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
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

    aiEngine: {
        url: parsed.data.AI_ENGINE_URL,
    },

    sms: {
        provider: parsed.data.SMS_PROVIDER,
        apiKey: parsed.data.SMS_API_KEY,
    },

    email: {
        from: parsed.data.EMAIL_FROM,
    },

    aws: {
        region: parsed.data.AWS_REGION,
        accessKeyId: parsed.data.AWS_ACCESS_KEY_ID,
        secretAccessKey: parsed.data.AWS_SECRET_ACCESS_KEY,
        s3Bucket: parsed.data.S3_BUCKET,
    },

    rateLimit: {
        windowMs: parseInt(parsed.data.RATE_LIMIT_WINDOW_MS, 10),
        maxRequests: parseInt(parsed.data.RATE_LIMIT_MAX_REQUESTS, 10),
    },

    logLevel: parsed.data.LOG_LEVEL,
};
