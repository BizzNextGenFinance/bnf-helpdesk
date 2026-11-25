/**
 * Migration: Add user invitation fields
 *
 * This script adds the following changes to the users table:
 * 1. Add PENDING_INVITATION to user_status enum
 * 2. Add invitation_token column
 * 3. Add invitation_expires_at column
 * 4. Make password_hash nullable
 *
 * Run with: npx ts-node src/scripts/migrateUserInvitation.ts
 */

import { sequelize } from '../app/connections/database';
import logger from '../app/common/logger';

async function migrate() {
    const queryInterface = sequelize.getQueryInterface();

    try {
        logger.info('Starting user invitation migration...');

        // 1. Add PENDING_INVITATION to enum (PostgreSQL specific)
        await sequelize.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_enum
                    WHERE enumlabel = 'PENDING_INVITATION'
                    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'enum_users_status')
                ) THEN
                    ALTER TYPE "enum_users_status" ADD VALUE 'PENDING_INVITATION';
                END IF;
            END $$;
        `);
        logger.info('Added PENDING_INVITATION to user status enum');

        // 2. Add invitation_token column
        const [columns] = await sequelize.query(`
            SELECT column_name FROM information_schema.columns
            WHERE table_name = 'users' AND column_name = 'invitation_token'
        `);

        if ((columns as any[]).length === 0) {
            await sequelize.query(`
                ALTER TABLE users
                ADD COLUMN invitation_token VARCHAR(255) UNIQUE
            `);
            logger.info('Added invitation_token column');
        }

        // 3. Add invitation_expires_at column
        const [expiresCol] = await sequelize.query(`
            SELECT column_name FROM information_schema.columns
            WHERE table_name = 'users' AND column_name = 'invitation_expires_at'
        `);

        if ((expiresCol as any[]).length === 0) {
            await sequelize.query(`
                ALTER TABLE users
                ADD COLUMN invitation_expires_at TIMESTAMP WITH TIME ZONE
            `);
            logger.info('Added invitation_expires_at column');
        }

        // 4. Make password_hash nullable
        await sequelize.query(`
            ALTER TABLE users
            ALTER COLUMN password_hash DROP NOT NULL
        `);
        logger.info('Made password_hash nullable');

        // 5. Add index on invitation_token
        await sequelize.query(`
            CREATE INDEX IF NOT EXISTS users_invitation_token_idx
            ON users (invitation_token)
            WHERE invitation_token IS NOT NULL
        `);
        logger.info('Added index on invitation_token');

        logger.info('Migration completed successfully!');
    } catch (error) {
        logger.error({ error }, 'Migration failed');
        throw error;
    }
}

async function main() {
    try {
        await sequelize.authenticate();
        logger.info('Database connected');

        await migrate();

        process.exit(0);
    } catch (error) {
        logger.error({ error }, 'Migration script failed');
        process.exit(1);
    }
}

main();
