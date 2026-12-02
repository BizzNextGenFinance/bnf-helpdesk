'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('category_members', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            category_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'categories',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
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
            added_by: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'users',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            added_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.NOW,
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

        // Unique constraint: one user per category
        await queryInterface.addIndex('category_members', ['category_id', 'user_id'], {
            unique: true,
            name: 'category_members_category_user_unique',
        });

        // Index for looking up categories by user
        await queryInterface.addIndex('category_members', ['user_id'], {
            name: 'category_members_user_id',
        });

        // Migrate existing queue members to category members based on defaultQueueId
        // Maps: Queue members → Parent categories that have this queue as default
        await queryInterface.sequelize.query(`
            INSERT INTO category_members (id, category_id, user_id, added_by, added_at, created_at, updated_at)
            SELECT
                gen_random_uuid(),
                c.id,
                qm.user_id,
                qm.added_by,
                qm.added_at,
                NOW(),
                NOW()
            FROM categories c
            JOIN queue_members qm ON qm.queue_id = c.default_queue_id
            WHERE c.parent_id IS NULL
            AND c.deleted_at IS NULL
            ON CONFLICT (category_id, user_id) DO NOTHING;
        `);
    },

    async down(queryInterface) {
        await queryInterface.dropTable('category_members');
    },
};
