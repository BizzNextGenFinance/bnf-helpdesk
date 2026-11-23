import bcrypt from 'bcryptjs';

describe('AuthService - Password Hashing', () => {
    describe('bcrypt password hashing', () => {
        it('should hash password correctly', async () => {
            const password = 'TestPassword@123';
            const hash = await bcrypt.hash(password, 12);

            expect(hash).toBeDefined();
            expect(hash).not.toBe(password);
            expect(hash.length).toBeGreaterThan(50);
        });

        it('should verify correct password', async () => {
            const password = 'TestPassword@123';
            const hash = await bcrypt.hash(password, 12);

            const isValid = await bcrypt.compare(password, hash);
            expect(isValid).toBe(true);
        });

        it('should reject incorrect password', async () => {
            const password = 'TestPassword@123';
            const wrongPassword = 'WrongPassword@123';
            const hash = await bcrypt.hash(password, 12);

            const isValid = await bcrypt.compare(wrongPassword, hash);
            expect(isValid).toBe(false);
        });

        it('should generate different hashes for same password', async () => {
            const password = 'TestPassword@123';
            const hash1 = await bcrypt.hash(password, 12);
            const hash2 = await bcrypt.hash(password, 12);

            expect(hash1).not.toBe(hash2);
        });
    });
});
