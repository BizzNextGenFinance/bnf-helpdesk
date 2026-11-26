'use strict';
const { v4: uuidv4 } = require('uuid');

const DEMO_GRO_ID = 'aaaaaaaa-0000-0000-0000-000000000003';
const DEMO_ADMIN_ID = 'aaaaaaaa-0000-0000-0000-000000000001';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const now = new Date();

        // Find the GRO queue
        const groQueues = await queryInterface.sequelize.query(
            `SELECT id FROM queues WHERE is_gro_queue = true AND is_active = true LIMIT 1`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (groQueues.length === 0) {
            console.log('No active GRO queue found, skipping');
            return;
        }

        const groQueueId = groQueues[0].id;

        // Check if GRO user already a member of GRO queue
        const existingMember = await queryInterface.sequelize.query(
            `SELECT id FROM queue_members WHERE queue_id = '${groQueueId}' AND user_id = '${DEMO_GRO_ID}'`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (existingMember.length === 0) {
            await queryInterface.bulkInsert('queue_members', [
                {
                    id: uuidv4(),
                    queue_id: groQueueId,
                    user_id: DEMO_GRO_ID,
                    added_by: DEMO_ADMIN_ID,
                    added_at: now,
                    created_at: now,
                    updated_at: now,
                },
            ]);
            console.log('Added GRO user to GRO queue');
        } else {
            console.log('GRO user already member of GRO queue');
        }
    },

    async down(queryInterface) {
        const groQueues = await queryInterface.sequelize.query(
            `SELECT id FROM queues WHERE is_gro_queue = true LIMIT 1`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (groQueues.length > 0) {
            await queryInterface.sequelize.query(
                `DELETE FROM queue_members WHERE queue_id = '${groQueues[0].id}' AND user_id = '${DEMO_GRO_ID}'`
            );
        }
    },
};
