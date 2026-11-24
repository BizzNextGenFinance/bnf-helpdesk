import jwt, { SignOptions, JwtPayload } from 'jsonwebtoken';
import { env } from '../common/config';
import { redisClient, isRedisConnected } from '../connections/redis';
import { UserRole } from '../models';
import { parseDurationToSeconds, hashSha256, generateSecureToken } from '../common/utils';

export interface AccessTokenPayload {
    sub: string;
    email: string;
    role: UserRole;
    name: string;
}

export interface RefreshTokenPayload {
    sub: string;
    sessionId: string;
}

export interface DecodedAccessToken extends AccessTokenPayload {
    iss: string;
    iat: number;
    exp: number;
}

export interface DecodedRefreshToken extends RefreshTokenPayload {
    iss: string;
    iat: number;
    exp: number;
}

const TOKEN_BLACKLIST_PREFIX = 'token:blacklist:';
const ISSUER = 'bnf-helpdesk';

class TokenService {
    generateAccessToken(payload: AccessTokenPayload): string {
        const options: SignOptions = {
            expiresIn: parseDurationToSeconds(env.jwt.accessExpiry),
            algorithm: 'HS256',
            issuer: ISSUER,
        };

        return jwt.sign(payload as object, env.jwt.accessSecret, options);
    }

    generateRefreshToken(payload: RefreshTokenPayload): string {
        const options: SignOptions = {
            expiresIn: parseDurationToSeconds(env.jwt.refreshExpiry),
            algorithm: 'HS256',
            issuer: ISSUER,
        };

        return jwt.sign(payload as object, env.jwt.refreshSecret, options);
    }

    verifyAccessToken(token: string): DecodedAccessToken {
        return jwt.verify(token, env.jwt.accessSecret, {
            issuer: ISSUER,
            algorithms: ['HS256'],
        }) as DecodedAccessToken;
    }

    verifyRefreshToken(token: string): DecodedRefreshToken {
        return jwt.verify(token, env.jwt.refreshSecret, {
            issuer: ISSUER,
            algorithms: ['HS256'],
        }) as DecodedRefreshToken;
    }

    async blacklistToken(token: string): Promise<void> {
        if (!isRedisConnected()) {
            return;
        }

        try {
            const decoded = jwt.decode(token) as JwtPayload | null;
            if (!decoded?.exp) {
                return;
            }

            const ttl = decoded.exp - Math.floor(Date.now() / 1000);
            if (ttl <= 0) {
                return;
            }

            const key = `${TOKEN_BLACKLIST_PREFIX}${hashSha256(token)}`;
            await redisClient.setex(key, ttl, '1');
        } catch {
            // Silently fail if Redis is unavailable
        }
    }

    async isTokenBlacklisted(token: string): Promise<boolean> {
        if (!isRedisConnected()) {
            return false;
        }

        try {
            const key = `${TOKEN_BLACKLIST_PREFIX}${hashSha256(token)}`;
            const result = await redisClient.get(key);
            return result !== null;
        } catch {
            return false;
        }
    }

    getAccessTokenExpiry(): Date {
        const expirySeconds = parseDurationToSeconds(env.jwt.accessExpiry);
        return new Date(Date.now() + expirySeconds * 1000);
    }

    getRefreshTokenExpiry(): Date {
        const expirySeconds = parseDurationToSeconds(env.jwt.refreshExpiry);
        return new Date(Date.now() + expirySeconds * 1000);
    }

    getAccessTokenExpirySeconds(): number {
        return parseDurationToSeconds(env.jwt.accessExpiry);
    }

    generatePasswordResetToken(): string {
        return generateSecureToken();
    }

    hashPasswordResetToken(token: string): string {
        return hashSha256(token);
    }
}

export const tokenService = new TokenService();
