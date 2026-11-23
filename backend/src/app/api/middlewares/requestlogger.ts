import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import logger from '../../common/logger';

const httpLogger = logger.child({ context: 'http' });

declare global {
    namespace Express {
        interface Request {
            requestId: string;
        }
    }
}

export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
    req.requestId = (req.headers['x-request-id'] as string) || uuidv4();
    res.setHeader('X-Request-ID', req.requestId);

    const startTime = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const logData = {
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            duration: `${duration}ms`,
            requestId: req.requestId,
            ip: req.ip || req.socket.remoteAddress,
        };

        if (res.statusCode >= 500) {
            httpLogger.error(logData, 'Request completed with error');
        } else if (res.statusCode >= 400) {
            httpLogger.warn(logData, 'Request completed with client error');
        } else {
            httpLogger.info(logData, 'Request completed');
        }
    });

    next();
};
