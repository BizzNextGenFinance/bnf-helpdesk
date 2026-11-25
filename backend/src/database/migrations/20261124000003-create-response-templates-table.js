'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.sequelize.query(`
            CREATE TYPE "response_template_type" AS ENUM (
                'GREETING',
                'ACKNOWLEDGEMENT',
                'RESOLUTION',
                'FOLLOW_UP',
                'ESCALATION',
                'GENERAL'
            );
        `);

        await queryInterface.createTable('response_templates', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            code: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true,
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false,
            },
            content: {
                type: Sequelize.TEXT,
                allowNull: false,
            },
            type: {
                type: '"response_template_type"',
                allowNull: false,
                defaultValue: 'GENERAL',
            },
            category_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: {
                    model: 'categories',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            tags: {
                type: Sequelize.ARRAY(Sequelize.STRING),
                allowNull: false,
                defaultValue: [],
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            sort_order: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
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

        await queryInterface.addIndex('response_templates', ['code'], { unique: true });
        await queryInterface.addIndex('response_templates', ['type']);
        await queryInterface.addIndex('response_templates', ['is_active']);
        await queryInterface.addIndex('response_templates', ['category_id']);
        await queryInterface.addIndex('response_templates', ['sort_order']);
    },

    async down(queryInterface) {
        await queryInterface.dropTable('response_templates');
        await queryInterface.sequelize.query('DROP TYPE IF EXISTS "response_template_type";');
    },
};
