'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Add resolution_type enum
        await queryInterface.sequelize.query(`
            DO $$ BEGIN
                CREATE TYPE conversation_resolution_type AS ENUM (
                    'AI_RESOLVED',
                    'AGENT_RESOLVED',
                    'ESCALATED',
                    'ABANDONED',
                    'ONGOING'
                );
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        // Add resolution_type column to conversations
        await queryInterface.addColumn('conversations', 'resolution_type', {
            type: Sequelize.ENUM(
                'AI_RESOLVED',
                'AGENT_RESOLVED',
                'ESCALATED',
                'ABANDONED',
                'ONGOING'
            ),
            allowNull: false,
            defaultValue: 'ONGOING',
        });

        // Add resolved_at column
        await queryInterface.addColumn('conversations', 'resolved_at', {
            type: Sequelize.DATE,
            allowNull: true,
        });

        // Add ai_messages_count for tracking AI interaction depth
        await queryInterface.addColumn('conversations', 'ai_messages_count', {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0,
        });

        // Add agent_messages_count
        await queryInterface.addColumn('conversations', 'agent_messages_count', {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0,
        });

        // Add index for analytics queries
        await queryInterface.addIndex('conversations', ['resolution_type'], {
            name: 'idx_conversations_resolution_type',
        });

        await queryInterface.addIndex('conversations', ['resolved_at'], {
            name: 'idx_conversations_resolved_at',
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeIndex('conversations', 'idx_conversations_resolved_at');
        await queryInterface.removeIndex('conversations', 'idx_conversations_resolution_type');
        await queryInterface.removeColumn('conversations', 'agent_messages_count');
        await queryInterface.removeColumn('conversations', 'ai_messages_count');
        await queryInterface.removeColumn('conversations', 'resolved_at');
        await queryInterface.removeColumn('conversations', 'resolution_type');

        await queryInterface.sequelize.query(`
            DROP TYPE IF EXISTS conversation_resolution_type;
        `);
    },
};
