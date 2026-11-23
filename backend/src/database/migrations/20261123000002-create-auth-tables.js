'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Create sessions table
        await queryInterface.createTable('sessions', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'users',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            refresh_token: {
                type: Sequelize.STRING(500),
                allowNull: false,
                unique: true,
            },
            device_info: {
                type: Sequelize.STRING(255),
                allowNull: true,
            },
            ip_address: {
                type: Sequelize.STRING(45),
                allowNull: true,
            },
            user_agent: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            expires_at: {
                type: Sequelize.DATE,
                allowNull: false,
            },
            is_revoked: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            last_used_at: {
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

        // Create indexes for sessions
        await queryInterface.addIndex('sessions', ['user_id']);
        await queryInterface.addIndex('sessions', ['refresh_token'], { unique: true });
        await queryInterface.addIndex('sessions', ['expires_at']);
        await queryInterface.addIndex('sessions', ['is_revoked']);

        // Create password_reset_tokens table
        await queryInterface.createTable('password_reset_tokens', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'users',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            token: {
                type: Sequelize.STRING(255),
                allowNull: false,
                unique: true,
            },
            expires_at: {
                type: Sequelize.DATE,
                allowNull: false,
            },
            used_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.NOW,
            },
        });

        // Create indexes for password_reset_tokens
        await queryInterface.addIndex('password_reset_tokens', ['user_id']);
        await queryInterface.addIndex('password_reset_tokens', ['token'], { unique: true });
        await queryInterface.addIndex('password_reset_tokens', ['expires_at']);
    },

    async down(queryInterface) {
        await queryInterface.dropTable('password_reset_tokens');
        await queryInterface.dropTable('sessions');
    },
};
