'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Create agent_presence_status enum
        await queryInterface.sequelize.query(`
            DO $$ BEGIN
                CREATE TYPE agent_presence_status AS ENUM ('AVAILABLE', 'BUSY', 'AWAY', 'OFFLINE');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        // Create agent_presence table
        await queryInterface.createTable('agent_presence', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: false,
                unique: true,
                references: {
                    model: 'users',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            status: {
                type: Sequelize.ENUM('AVAILABLE', 'BUSY', 'AWAY', 'OFFLINE'),
                allowNull: false,
                defaultValue: 'OFFLINE',
            },
            socket_id: {
                type: Sequelize.STRING(100),
                allowNull: true,
            },
            active_case_count: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            last_heartbeat: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.NOW,
            },
            connected_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            disconnected_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.NOW,
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.NOW,
            },
        });

        // Create indexes
        await queryInterface.addIndex('agent_presence', ['user_id'], { unique: true });
        await queryInterface.addIndex('agent_presence', ['status']);
        await queryInterface.addIndex('agent_presence', ['socket_id']);
        await queryInterface.addIndex('agent_presence', ['last_heartbeat']);
    },

    async down(queryInterface) {
        await queryInterface.dropTable('agent_presence');

        // Drop the enum type
        await queryInterface.sequelize.query(`
            DROP TYPE IF EXISTS agent_presence_status;
        `);
    },
};
