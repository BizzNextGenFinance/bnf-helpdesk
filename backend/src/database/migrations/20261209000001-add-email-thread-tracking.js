'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Add email thread tracking to cases table
        await queryInterface.addColumn('cases', 'email_thread_id', {
            type: Sequelize.STRING(255),
            allowNull: true,
            comment: 'Email Message-ID for threading agent email replies',
        });

        await queryInterface.addColumn('cases', 'last_agent_email_reply_at', {
            type: Sequelize.DATE,
            allowNull: true,
            comment: 'Timestamp of last agent reply via email (for 8-hour inactivity timer)',
        });

        // Add index for the inactivity check query
        await queryInterface.addIndex('cases', ['human_handover', 'last_agent_email_reply_at'], {
            name: 'idx_cases_email_handover_inactivity',
            where: {
                human_handover: true,
            },
        });
    },

    async down(queryInterface) {
        await queryInterface.removeIndex('cases', 'idx_cases_email_handover_inactivity');
        await queryInterface.removeColumn('cases', 'last_agent_email_reply_at');
        await queryInterface.removeColumn('cases', 'email_thread_id');
    },
};
