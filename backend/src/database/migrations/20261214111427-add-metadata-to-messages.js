'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('messages', 'metadata', {
            type: Sequelize.JSONB,
            allowNull: true,
            defaultValue: null,
            comment: 'Additional message metadata (e.g., AI sources, confidence)',
        });
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('messages', 'metadata');
    },
};
