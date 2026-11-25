import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../common/config';
import { Unauthorized, Forbidden } from '../../common/error';
import { tokenService } from '../../services/TokenService';
import { UserRole } from '../../models';

const ACCESS_TOKEN_COOKIE = env.cookie.accessToken.name;

interface JwtPayload {
    sub: string;
    id: string;
    email: string;
    role: UserRole;
    name: string;
}

declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
            accessToken?: string;
        }
    }
}

export const requireAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Try cookie first, then Authorization header
        let token = req.cookies?.[ACCESS_TOKEN_COOKIE];

        if (!token) {
            const authHeader = req.headers.authorization;
            if (authHeader?.startsWith('Bearer ')) {
                token = authHeader.substring(7);
            }
        }

        if (!token) {
            throw new Unauthorized('Authentication required', 'AE-401');
        }

        const isBlacklisted = await tokenService.isTokenBlacklisted(token);
        if (isBlacklisted) {
            throw new Unauthorized('Token has been revoked', 'AE-1003');
        }

        const decoded = jwt.verify(token, env.jwt.accessSecret) as JwtPayload;

        req.user = {
            ...decoded,
            id: decoded.sub || decoded.id,
        };
        req.accessToken = token;
        next();
    } catch (err) {
        if (err instanceof Unauthorized) {
            return next(err);
        }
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

export const requireRole = (...roles: (UserRole | string)[]) => {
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

export const optionalAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Try cookie first, then Authorization header
        let token = req.cookies?.[ACCESS_TOKEN_COOKIE];

        if (!token) {
            const authHeader = req.headers.authorization;
            if (authHeader?.startsWith('Bearer ')) {
                token = authHeader.substring(7);
            }
        }

        if (!token) {
            return next();
        }

        const isBlacklisted = await tokenService.isTokenBlacklisted(token);
        if (isBlacklisted) {
            return next();
        }

        const decoded = jwt.verify(token, env.jwt.accessSecret) as JwtPayload;
        req.user = {
            ...decoded,
            id: decoded.sub || decoded.id,
        };
        req.accessToken = token;
        next();
    } catch {
        next();
    }
};
