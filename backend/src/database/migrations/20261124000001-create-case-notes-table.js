'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Create case_notes table
        await queryInterface.createTable('case_notes', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            case_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'cases',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            content: {
                type: Sequelize.TEXT,
                allowNull: false,
            },
            is_internal: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            created_by: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'users',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT',
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.NOW,
            },
        });

        // Create indexes for case_notes
        await queryInterface.addIndex('case_notes', ['case_id']);
        await queryInterface.addIndex('case_notes', ['created_by']);
        await queryInterface.addIndex('case_notes', ['is_internal']);
        await queryInterface.addIndex('case_notes', ['created_at']);
    },

    async down(queryInterface) {
        await queryInterface.dropTable('case_notes');
    },
};
