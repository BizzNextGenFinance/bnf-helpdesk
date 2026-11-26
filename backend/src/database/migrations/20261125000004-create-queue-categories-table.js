'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('queue_categories', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            queue_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'queues', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            category_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'categories', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        await queryInterface.addConstraint('queue_categories', {
            fields: ['queue_id', 'category_id'],
            type: 'unique',
            name: 'queue_categories_queue_id_category_id_unique',
        });

        await queryInterface.addIndex('queue_categories', ['queue_id']);
        await queryInterface.addIndex('queue_categories', ['category_id']);
    },

    async down(queryInterface) {
        await queryInterface.dropTable('queue_categories');
    },
};
