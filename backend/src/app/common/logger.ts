import pino from 'pino';
import { env } from './config';

const devTransport = {
    target: 'pino-pretty',
    options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
    },
};

const logger = pino({
    level: env.logLevel,
    transport: env.isDevelopment ? devTransport : undefined,
    base: { env: env.nodeEnv },
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
        level: (label) => ({ level: label }),
    },
});

export default logger;

export const createChildLogger = (context: string) => logger.child({ context });
