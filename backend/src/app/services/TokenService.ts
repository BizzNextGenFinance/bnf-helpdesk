import jwt, { SignOptions, JwtPayload } from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../common/config';
import { redisClient, isRedisConnected } from '../connections/redis';
import { UserRole } from '../models';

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
    private parseExpiry(expiry: string): number {
        // Parses expiry strings like '15m', '1h', '1d' into seconds
        const match = expiry.match(/^(\d+)([smhd])$/);
        if (!match) {
            return 15 * 60;
        }

        const value = parseInt(match[1], 10);
        const unit = match[2];

        switch (unit) {
            case 's':
                return value;
            case 'm':
                return value * 60;
            case 'h':
                return value * 60 * 60;
            case 'd':
                return value * 60 * 60 * 24;
            default:
                return 15 * 60;
        }
    }

    generateAccessToken(payload: AccessTokenPayload): string {
        const options: SignOptions = {
            expiresIn: this.parseExpiry(env.jwt.accessExpiry),
            algorithm: 'HS256',
            issuer: ISSUER,
        };

        return jwt.sign(payload as object, env.jwt.accessSecret, options);
    }

    generateRefreshToken(payload: RefreshTokenPayload): string {
        const options: SignOptions = {
            expiresIn: this.parseExpiry(env.jwt.refreshExpiry),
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

            const key = `${TOKEN_BLACKLIST_PREFIX}${this.hashToken(token)}`;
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
            const key = `${TOKEN_BLACKLIST_PREFIX}${this.hashToken(token)}`;
            const result = await redisClient.get(key);
            return result !== null;
        } catch {
            return false;
        }
    }

    private hashToken(token: string): string {
        return crypto.createHash('sha256').update(token).digest('hex');
    }

    getAccessTokenExpiry(): Date {
        const expirySeconds = this.parseExpiry(env.jwt.accessExpiry);
        return new Date(Date.now() + expirySeconds * 1000);
    }

    getRefreshTokenExpiry(): Date {
        const expirySeconds = this.parseExpiry(env.jwt.refreshExpiry);
        return new Date(Date.now() + expirySeconds * 1000);
    }

    getAccessTokenExpirySeconds(): number {
        return this.parseExpiry(env.jwt.accessExpiry);
    }

    generatePasswordResetToken(): string {
        return crypto.randomBytes(32).toString('hex');
    }

    hashPasswordResetToken(token: string): string {
        return crypto.createHash('sha256').update(token).digest('hex');
    }
}

export const tokenService = new TokenService();
