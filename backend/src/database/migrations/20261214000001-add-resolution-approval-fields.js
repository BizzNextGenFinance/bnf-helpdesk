'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Add resolution approval fields to cases table
        await queryInterface.addColumn('cases', 'resolution_submitted_at', {
            type: Sequelize.DATE,
            allowNull: true,
        });

        await queryInterface.addColumn('cases', 'resolution_submitted_by', {
            type: Sequelize.UUID,
            allowNull: true,
            references: {
                model: 'users',
                key: 'id',
            },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL',
        });

        await queryInterface.addColumn('cases', 'approved_at', {
            type: Sequelize.DATE,
            allowNull: true,
        });

        await queryInterface.addColumn('cases', 'approved_by', {
            type: Sequelize.UUID,
            allowNull: true,
            references: {
                model: 'users',
                key: 'id',
            },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL',
        });

        await queryInterface.addColumn('cases', 'rejection_reason', {
            type: Sequelize.TEXT,
            allowNull: true,
        });

        // Add index for pending approval cases lookup
        await queryInterface.addIndex('cases', ['status'], {
            name: 'idx_cases_status',
            where: {
                status: 'PENDING_APPROVAL',
            },
        });
    },

    async down(queryInterface) {
        await queryInterface.removeIndex('cases', 'idx_cases_status');
        await queryInterface.removeColumn('cases', 'rejection_reason');
        await queryInterface.removeColumn('cases', 'approved_by');
        await queryInterface.removeColumn('cases', 'approved_at');
        await queryInterface.removeColumn('cases', 'resolution_submitted_by');
        await queryInterface.removeColumn('cases', 'resolution_submitted_at');
    },
};
