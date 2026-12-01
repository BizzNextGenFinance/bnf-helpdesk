'use strict';
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

// Fixed UUIDs for predictable prototype testing
const DEMO_ADMIN_ID    = 'aaaaaaaa-0000-0000-0000-000000000001';
const DEMO_AGENT_ID    = 'aaaaaaaa-0000-0000-0000-000000000002';
const DEMO_GRO_ID      = 'aaaaaaaa-0000-0000-0000-000000000003';
const DEMO_QUEUE_ID    = 'bbbbbbbb-0000-0000-0000-000000000001';
const DEMO_CATEGORY_ID = 'cccccccc-0000-0000-0000-000000000001';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const now = new Date();
        const saltRounds = 10;

        const adminHash = await bcrypt.hash('Admin@123', saltRounds);
        const agentHash = await bcrypt.hash('Agent@123', saltRounds);
        const groHash   = await bcrypt.hash('GRO@1234',  saltRounds);

        // Users — use demo-prefixed emails to avoid conflicts with production seed users
        const demoEmails = ['demo.admin@bnf.com', 'demo.agent@bnf.com', 'demo.gro@bnf.com'];
        const existingUsers = await queryInterface.sequelize.query(
            `SELECT email FROM users WHERE email IN ('${demoEmails.join("','")}')`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );
        const existingEmails = existingUsers.map((u) => u.email);

        const usersToInsert = [
            {
                id: DEMO_ADMIN_ID,
                employee_id: 'EMP-DEMO-0001',
                first_name: 'Demo',
                last_name: 'Admin',
                email: 'demo.admin@bnf.com',
                mobile: '9000000001',
                password_hash: adminHash,
                role: 'ADMIN',
                status: 'ACTIVE',
                created_at: now,
                updated_at: now,
            },
            {
                id: DEMO_AGENT_ID,
                employee_id: 'EMP-DEMO-0002',
                first_name: 'Demo',
                last_name: 'Agent',
                email: 'demo.agent@bnf.com',
                mobile: '9000000002',
                password_hash: agentHash,
                role: 'AGENT',
                status: 'ACTIVE',
                created_at: now,
                updated_at: now,
            },
            {
                id: DEMO_GRO_ID,
                employee_id: 'EMP-DEMO-0003',
                first_name: 'Demo',
                last_name: 'GRO',
                email: 'demo.gro@bnf.com',
                mobile: '9000000003',
                password_hash: groHash,
                role: 'GRO',
                status: 'ACTIVE',
                created_at: now,
                updated_at: now,
            },
        ].filter((u) => !existingEmails.includes(u.email));

        if (usersToInsert.length > 0) {
            await queryInterface.bulkInsert('users', usersToInsert);
        }

        // Queue
        const existingQueue = await queryInterface.sequelize.query(
            `SELECT id FROM queues WHERE id = '${DEMO_QUEUE_ID}'`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (existingQueue.length === 0) {
            await queryInterface.bulkInsert('queues', [
                {
                    id: DEMO_QUEUE_ID,
                    code: 'SUPPORT_DEMO',
                    name: 'Support Queue',
                    description: 'Default support queue for prototype testing',
                    is_gro_queue: false,
                    is_active: true,
                    created_at: now,
                    updated_at: now,
                },
            ]);
        }

        // Category
        const existingCat = await queryInterface.sequelize.query(
            `SELECT id FROM categories WHERE id = '${DEMO_CATEGORY_ID}'`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (existingCat.length === 0) {
            await queryInterface.bulkInsert('categories', [
                {
                    id: DEMO_CATEGORY_ID,
                    code: 'GEN_INQ_DEMO',
                    name: 'General Inquiry',
                    description: 'General customer queries and complaints',
                    parent_id: null,
                    default_queue_id: DEMO_QUEUE_ID,
                    is_sensitive: false,
                    is_active: true,
                    sort_order: 99,
                    created_at: now,
                    updated_at: now,
                },
            ]);
        }

        // Queue member (agent) - add to demo queue
        const existingMember = await queryInterface.sequelize.query(
            `SELECT id FROM queue_members WHERE queue_id = '${DEMO_QUEUE_ID}' AND user_id = '${DEMO_AGENT_ID}'`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (existingMember.length === 0) {
            await queryInterface.bulkInsert('queue_members', [
                {
                    id: uuidv4(),
                    queue_id: DEMO_QUEUE_ID,
                    user_id: DEMO_AGENT_ID,
                    added_by: DEMO_ADMIN_ID,
                    added_at: now,
                    created_at: now,
                    updated_at: now,
                },
            ]);
        }

        // Add demo agent to ALL standard queues (GENERAL, LOAN_SERVICE, COLLECTION)
        // This ensures cases get auto-assigned regardless of category
        const standardQueues = await queryInterface.sequelize.query(
            `SELECT id, code FROM queues WHERE code IN ('GENERAL', 'LOAN_SERVICE', 'COLLECTION')`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        for (const queue of standardQueues) {
            const existingQueueMember = await queryInterface.sequelize.query(
                `SELECT id FROM queue_members WHERE queue_id = '${queue.id}' AND user_id = '${DEMO_AGENT_ID}'`,
                { type: queryInterface.sequelize.QueryTypes.SELECT }
            );

            if (existingQueueMember.length === 0) {
                await queryInterface.bulkInsert('queue_members', [
                    {
                        id: uuidv4(),
                        queue_id: queue.id,
                        user_id: DEMO_AGENT_ID,
                        added_by: DEMO_ADMIN_ID,
                        added_at: now,
                        created_at: now,
                        updated_at: now,
                    },
                ]);
            }
        }

        // Add demo GRO to GRO queue for escalations
        const groQueue = await queryInterface.sequelize.query(
            `SELECT id FROM queues WHERE code = 'GRO'`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (groQueue.length > 0) {
            const existingGroMember = await queryInterface.sequelize.query(
                `SELECT id FROM queue_members WHERE queue_id = '${groQueue[0].id}' AND user_id = '${DEMO_GRO_ID}'`,
                { type: queryInterface.sequelize.QueryTypes.SELECT }
            );

            if (existingGroMember.length === 0) {
                await queryInterface.bulkInsert('queue_members', [
                    {
                        id: uuidv4(),
                        queue_id: groQueue[0].id,
                        user_id: DEMO_GRO_ID,
                        added_by: DEMO_ADMIN_ID,
                        added_at: now,
                        created_at: now,
                        updated_at: now,
                    },
                ]);
            }
        }
    },

    async down(queryInterface) {
        await queryInterface.sequelize.query(
            `DELETE FROM queue_members WHERE user_id = '${DEMO_AGENT_ID}'`
        );
        await queryInterface.sequelize.query(
            `DELETE FROM categories WHERE id = '${DEMO_CATEGORY_ID}'`
        );
        await queryInterface.sequelize.query(
            `DELETE FROM queues WHERE id = '${DEMO_QUEUE_ID}'`
        );
        await queryInterface.sequelize.query(
            `DELETE FROM users WHERE id IN ('${DEMO_ADMIN_ID}', '${DEMO_AGENT_ID}', '${DEMO_GRO_ID}')`
        );
    },
};
