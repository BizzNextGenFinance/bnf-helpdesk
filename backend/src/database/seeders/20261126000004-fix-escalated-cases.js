'use strict';

const DEMO_GRO_ID = 'aaaaaaaa-0000-0000-0000-000000000003';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const now = new Date();

        // Find all escalated cases that are not assigned to the GRO
        const escalatedCases = await queryInterface.sequelize.query(
            `SELECT id FROM cases WHERE is_escalated = true AND (assigned_to IS NULL OR assigned_to != '${DEMO_GRO_ID}')`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (escalatedCases.length > 0) {
            const caseIds = escalatedCases.map(c => `'${c.id}'`).join(',');

            // Update escalated cases to be assigned to the GRO
            await queryInterface.sequelize.query(
                `UPDATE cases SET assigned_to = '${DEMO_GRO_ID}', assigned_at = '${now.toISOString()}', updated_at = '${now.toISOString()}' WHERE id IN (${caseIds})`
            );

            console.log(`Updated ${escalatedCases.length} escalated case(s) to be assigned to GRO`);
        } else {
            console.log('No escalated cases need updating');
        }
    },

    async down() {
        // Cannot reliably revert this change
    },
};
