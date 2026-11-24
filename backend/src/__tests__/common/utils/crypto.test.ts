import { hashSha256, generateSecureToken } from '../../../app/common/utils';

describe('hashSha256', () => {
    it('should return consistent hash for same input', () => {
        const input = 'test-value';
        const hash1 = hashSha256(input);
        const hash2 = hashSha256(input);

        expect(hash1).toBe(hash2);
    });

    it('should return different hash for different inputs', () => {
        const hash1 = hashSha256('value-1');
        const hash2 = hashSha256('value-2');

        expect(hash1).not.toBe(hash2);
    });

    it('should return 64 character hex string', () => {
        const hash = hashSha256('any-value');

        expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });
});

describe('generateSecureToken', () => {
    it('should return 64 char hex by default (32 bytes)', () => {
        const token = generateSecureToken();

        expect(token).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should return unique values', () => {
        const token1 = generateSecureToken();
        const token2 = generateSecureToken();

        expect(token1).not.toBe(token2);
    });

    it('should return 32 char hex for 16 bytes', () => {
        const token = generateSecureToken(16);

        expect(token).toMatch(/^[a-f0-9]{32}$/);
    });

    it('should return correct length for custom bytes', () => {
        const token8 = generateSecureToken(8);
        const token64 = generateSecureToken(64);

        expect(token8.length).toBe(16);
        expect(token64.length).toBe(128);
    });
});
