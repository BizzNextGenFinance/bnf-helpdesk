import cors from 'cors';
import { env } from '../../common/config';

export const corsMiddleware = cors({
    origin: env.isDevelopment ? '*' : process.env.ALLOWED_ORIGINS?.split(','),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    credentials: true,
});
