'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        // Add PENDING_INVITATION to enum_users_status
        await queryInterface.sequelize.query(`
            ALTER TYPE enum_users_status ADD VALUE IF NOT EXISTS 'PENDING_INVITATION';
        `);
    },

    async down(queryInterface, Sequelize) {
        // PostgreSQL doesn't support removing enum values easily
        // This would require recreating the type, which is complex
        // So we leave this as a no-op for the down migration
    },
};
