'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('cases', 'human_handover', {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            after: 'is_sensitive',
        });
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('cases', 'human_handover');
    },
};
