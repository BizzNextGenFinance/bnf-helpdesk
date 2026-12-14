/**
 * Migration script to enhance attachments table with multi-channel support
 * Run once: npx ts-node src/scripts/migrateAttachments.ts
 */

import { sequelize } from '../app/connections/database';
import logger from '../app/common/logger';

const migrationLogger = logger.child({ context: 'attachment-migration' });

async function migrateAttachments(): Promise<void> {
    migrationLogger.info('Starting attachments table migration...');

    try {
        // Check if columns already exist
        const [columns] = await sequelize.query(`
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'attachments'
            AND column_name IN ('source_channel', 's3_bucket', 's3_key', 'uploaded_by_type', 'deleted_at')
        `);

        const existingColumns = (columns as { column_name: string }[]).map((c) => c.column_name);
        migrationLogger.info({ existingColumns }, 'Existing columns found');

        // Add source_channel column
        if (!existingColumns.includes('source_channel')) {
            await sequelize.query(`
                ALTER TABLE attachments
                ADD COLUMN source_channel VARCHAR(50) NOT NULL DEFAULT 'EMPLOYEE_PORTAL'
            `);
            migrationLogger.info('Added source_channel column');
        }

        // Add s3_bucket column
        if (!existingColumns.includes('s3_bucket')) {
            await sequelize.query(`
                ALTER TABLE attachments
                ADD COLUMN s3_bucket VARCHAR(100)
            `);
            migrationLogger.info('Added s3_bucket column');
        }

        // Add s3_key column
        if (!existingColumns.includes('s3_key')) {
            await sequelize.query(`
                ALTER TABLE attachments
                ADD COLUMN s3_key VARCHAR(500)
            `);
            migrationLogger.info('Added s3_key column');
        }

        // Add uploaded_by_type column
        if (!existingColumns.includes('uploaded_by_type')) {
            await sequelize.query(`
                ALTER TABLE attachments
                ADD COLUMN uploaded_by_type VARCHAR(20) NOT NULL DEFAULT 'AGENT'
            `);
            migrationLogger.info('Added uploaded_by_type column');
        }

        // Add deleted_at column for soft delete
        if (!existingColumns.includes('deleted_at')) {
            await sequelize.query(`
                ALTER TABLE attachments
                ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE
            `);
            migrationLogger.info('Added deleted_at column');
        }

        // Add index for source_channel
        await sequelize.query(`
            CREATE INDEX IF NOT EXISTS idx_attachments_source_channel
            ON attachments(source_channel)
        `);
        migrationLogger.info('Created source_channel index');

        // Add index for non-deleted attachments
        await sequelize.query(`
            CREATE INDEX IF NOT EXISTS idx_attachments_not_deleted
            ON attachments(case_id) WHERE deleted_at IS NULL
        `);
        migrationLogger.info('Created not_deleted index');

        migrationLogger.info('Attachments table migration completed successfully!');
    } catch (error) {
        migrationLogger.error({ error }, 'Migration failed');
        throw error;
    }
}

// Run migration
migrateAttachments()
    .then(() => {
        migrationLogger.info('Migration script finished');
        process.exit(0);
    })
    .catch((error) => {
        migrationLogger.error({ error }, 'Migration script failed');
        process.exit(1);
    });
