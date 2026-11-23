import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../common/config';
import { Unauthorized, Forbidden } from '../../common/error';

interface JwtPayload {
    id: string;
    email: string;
    role: string;
}

declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
        }
    }
}

export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) {
            throw new Unauthorized('Authentication required', 'AE-401');
        }

        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, env.jwt.accessSecret) as JwtPayload;

        req.user = decoded;
        next();
    } catch (err) {
        if (err instanceof Error) {
            if (err.name === 'TokenExpiredError') {
                return next(new Unauthorized('Token expired', 'AE-1002'));
            }
            if (err.name === 'JsonWebTokenError') {
                return next(new Unauthorized('Invalid token', 'AE-1003'));
            }
        }
        next(err);
    }
};

export const requireRole = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        if (!req.user) {
            return next(new Unauthorized('Authentication required', 'AE-401'));
        }
        if (!roles.includes(req.user.role)) {
            return next(new Forbidden('Insufficient permissions', 'AE-2001'));
        }
        next();
    };
};

export const optionalAuth = (req: Request, res: Response, next: NextFunction): void => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith('Bearer ')) {
            return next();
        }

        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, env.jwt.accessSecret) as JwtPayload;
        req.user = decoded;
        next();
    } catch {
        next();
    }
};
