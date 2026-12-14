'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        // Add SETTING_CHANGE to the audit_logs action enum
        await queryInterface.sequelize.query(`
            ALTER TYPE enum_audit_logs_action ADD VALUE IF NOT EXISTS 'SETTING_CHANGE';
        `);
    },

    async down() {
        // PostgreSQL doesn't support removing enum values easily
        // This would require recreating the enum type
        console.log('Cannot remove enum value - manual intervention required if needed');
    },
};
