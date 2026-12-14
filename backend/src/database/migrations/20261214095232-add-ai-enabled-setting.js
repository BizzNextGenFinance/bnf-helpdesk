'use strict';
const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        // Check if AI_ENABLED setting already exists
        const [existing] = await queryInterface.sequelize.query(
            `SELECT id FROM system_settings WHERE key = 'AI_ENABLED'`
        );

        if (existing.length === 0) {
            const now = new Date();
            await queryInterface.bulkInsert('system_settings', [
                {
                    id: uuidv4(),
                    key: 'AI_ENABLED',
                    value: 'true',
                    data_type: 'BOOLEAN',
                    description: 'Global AI toggle - when disabled, all chats go directly to human agents',
                    is_editable: true,
                    created_at: now,
                    updated_at: now,
                },
            ]);
            console.log('AI_ENABLED setting added successfully');
        } else {
            console.log('AI_ENABLED setting already exists, skipping');
        }
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('system_settings', { key: 'AI_ENABLED' });
    },
};
