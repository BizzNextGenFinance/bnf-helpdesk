// Mock the models to prevent sequelize initialization
jest.mock('../../app/models', () => ({
    User: jest.fn(),
    UserRole: {
        ADMIN: 'ADMIN',
        GRO: 'GRO',
        SUPERVISOR: 'SUPERVISOR',
        AGENT: 'AGENT',
    },
    UserStatus: {
        ACTIVE: 'ACTIVE',
        INACTIVE: 'INACTIVE',
        SUSPENDED: 'SUSPENDED',
    },
    Queue: jest.fn(),
}));

import { tokenService } from '../../app/services/TokenService';
import { UserRole } from '../../app/models';

describe('TokenService', () => {
    describe('generateAccessToken', () => {
        it('should generate a valid JWT access token', () => {
            const payload = {
                sub: 'user-123',
                email: 'test@example.com',
                role: UserRole.AGENT,
                name: 'Test User',
            };

            const token = tokenService.generateAccessToken(payload);

            expect(token).toBeDefined();
            expect(typeof token).toBe('string');
            expect(token.split('.')).toHaveLength(3);
        });

        it('should include payload data in token', () => {
            const payload = {
                sub: 'user-456',
                email: 'admin@example.com',
                role: UserRole.ADMIN,
                name: 'Admin User',
            };

            const token = tokenService.generateAccessToken(payload);
            const decoded = tokenService.verifyAccessToken(token);

            expect(decoded.sub).toBe(payload.sub);
            expect(decoded.email).toBe(payload.email);
            expect(decoded.role).toBe(payload.role);
            expect(decoded.name).toBe(payload.name);
        });
    });

    describe('generateRefreshToken', () => {
        it('should generate a valid JWT refresh token', () => {
            const payload = {
                sub: 'user-123',
                sessionId: 'session-456',
            };

            const token = tokenService.generateRefreshToken(payload);

            expect(token).toBeDefined();
            expect(typeof token).toBe('string');
            expect(token.split('.')).toHaveLength(3);
        });

        it('should include payload data in token', () => {
            const payload = {
                sub: 'user-789',
                sessionId: 'session-abc',
            };

            const token = tokenService.generateRefreshToken(payload);
            const decoded = tokenService.verifyRefreshToken(token);

            expect(decoded.sub).toBe(payload.sub);
            expect(decoded.sessionId).toBe(payload.sessionId);
        });
    });

    describe('verifyAccessToken', () => {
        it('should verify a valid access token', () => {
            const payload = {
                sub: 'user-123',
                email: 'test@example.com',
                role: UserRole.AGENT,
                name: 'Test User',
            };

            const token = tokenService.generateAccessToken(payload);
            const decoded = tokenService.verifyAccessToken(token);

            expect(decoded.sub).toBe(payload.sub);
            expect(decoded.iss).toBe('bnf-helpdesk');
        });

        it('should throw error for invalid token', () => {
            expect(() => {
                tokenService.verifyAccessToken('invalid-token');
            }).toThrow();
        });

        it('should throw error for token signed with wrong secret', () => {
            const fakeToken =
                'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

            expect(() => {
                tokenService.verifyAccessToken(fakeToken);
            }).toThrow();
        });
    });

    describe('verifyRefreshToken', () => {
        it('should verify a valid refresh token', () => {
            const payload = {
                sub: 'user-123',
                sessionId: 'session-456',
            };

            const token = tokenService.generateRefreshToken(payload);
            const decoded = tokenService.verifyRefreshToken(token);

            expect(decoded.sub).toBe(payload.sub);
            expect(decoded.sessionId).toBe(payload.sessionId);
        });

        it('should throw error for invalid token', () => {
            expect(() => {
                tokenService.verifyRefreshToken('invalid-token');
            }).toThrow();
        });
    });

    describe('getAccessTokenExpiry', () => {
        it('should return a future date', () => {
            const expiry = tokenService.getAccessTokenExpiry();

            expect(expiry).toBeInstanceOf(Date);
            expect(expiry.getTime()).toBeGreaterThan(Date.now());
        });
    });

    describe('getRefreshTokenExpiry', () => {
        it('should return a future date', () => {
            const expiry = tokenService.getRefreshTokenExpiry();

            expect(expiry).toBeInstanceOf(Date);
            expect(expiry.getTime()).toBeGreaterThan(Date.now());
        });

        it('should be further in future than access token expiry', () => {
            const accessExpiry = tokenService.getAccessTokenExpiry();
            const refreshExpiry = tokenService.getRefreshTokenExpiry();

            expect(refreshExpiry.getTime()).toBeGreaterThan(accessExpiry.getTime());
        });
    });

    describe('getAccessTokenExpirySeconds', () => {
        it('should return a positive number', () => {
            const seconds = tokenService.getAccessTokenExpirySeconds();

            expect(typeof seconds).toBe('number');
            expect(seconds).toBeGreaterThan(0);
        });
    });

    describe('generatePasswordResetToken', () => {
        it('should generate a random hex string', () => {
            const token = tokenService.generatePasswordResetToken();

            expect(token).toBeDefined();
            expect(typeof token).toBe('string');
            expect(token).toMatch(/^[a-f0-9]{64}$/);
        });

        it('should generate unique tokens', () => {
            const token1 = tokenService.generatePasswordResetToken();
            const token2 = tokenService.generatePasswordResetToken();

            expect(token1).not.toBe(token2);
        });
    });

    describe('hashPasswordResetToken', () => {
        it('should return a consistent hash for same input', () => {
            const token = 'test-token-123';
            const hash1 = tokenService.hashPasswordResetToken(token);
            const hash2 = tokenService.hashPasswordResetToken(token);

            expect(hash1).toBe(hash2);
        });

        it('should return different hashes for different inputs', () => {
            const hash1 = tokenService.hashPasswordResetToken('token-1');
            const hash2 = tokenService.hashPasswordResetToken('token-2');

            expect(hash1).not.toBe(hash2);
        });

        it('should return a 64-character hex string', () => {
            const hash = tokenService.hashPasswordResetToken('any-token');

            expect(hash).toMatch(/^[a-f0-9]{64}$/);
        });
    });
});
