'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        // Add all ACTIVE agents to COLLECTION, LOAN_SERVICE, and GENERAL queues
        await queryInterface.sequelize.query(`
            INSERT INTO queue_members (id, queue_id, user_id, added_by, added_at, created_at, updated_at)
            SELECT
                gen_random_uuid(),
                q.id,
                u.id,
                (SELECT id FROM users WHERE role = 'ADMIN' LIMIT 1),
                NOW(),
                NOW(),
                NOW()
            FROM queues q
            CROSS JOIN users u
            WHERE q.code IN ('COLLECTION', 'LOAN_SERVICE', 'GENERAL')
            AND u.role = 'AGENT'
            AND u.status = 'ACTIVE'
            AND NOT EXISTS (
                SELECT 1 FROM queue_members qm
                WHERE qm.queue_id = q.id AND qm.user_id = u.id
            );
        `);

        // Add GRO users to GRO queue
        await queryInterface.sequelize.query(`
            INSERT INTO queue_members (id, queue_id, user_id, added_by, added_at, created_at, updated_at)
            SELECT
                gen_random_uuid(),
                q.id,
                u.id,
                (SELECT id FROM users WHERE role = 'ADMIN' LIMIT 1),
                NOW(),
                NOW(),
                NOW()
            FROM queues q
            CROSS JOIN users u
            WHERE q.code = 'GRO'
            AND u.role = 'GRO'
            AND u.status = 'ACTIVE'
            AND NOT EXISTS (
                SELECT 1 FROM queue_members qm
                WHERE qm.queue_id = q.id AND qm.user_id = u.id
            );
        `);
    },

    async down(queryInterface) {
        // Remove agents from queues (except their original queue memberships)
        // This is a no-op since we can't easily track which were added by this migration
        // Queue memberships can be managed via admin UI
    }
};
