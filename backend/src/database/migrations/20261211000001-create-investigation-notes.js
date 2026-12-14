'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Create the enum type for investigation finding types
        await queryInterface.sequelize.query(`
            CREATE TYPE "enum_investigation_notes_finding_type" AS ENUM (
                'ROOT_CAUSE',
                'EVIDENCE',
                'ACTION_TAKEN',
                'INTERNAL_COORDINATION',
                'CUSTOMER_COMMUNICATION',
                'APPROVAL',
                'FOLLOW_UP',
                'GENERAL'
            );
        `);

        // Create the enum type for approval status
        await queryInterface.sequelize.query(`
            CREATE TYPE "enum_investigation_notes_approval_status" AS ENUM (
                'PENDING',
                'APPROVED',
                'REJECTED'
            );
        `);

        await queryInterface.createTable('investigation_notes', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            case_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'cases',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            finding_type: {
                type: '"enum_investigation_notes_finding_type"',
                allowNull: false,
            },
            title: {
                type: Sequelize.STRING(255),
                allowNull: false,
                defaultValue: '',
            },
            content: {
                type: Sequelize.TEXT,
                allowNull: false,
            },
            evidence_links: {
                type: Sequelize.JSONB,
                allowNull: true,
                defaultValue: null,
            },
            related_amount: {
                type: Sequelize.DECIMAL(15, 2),
                allowNull: true,
            },
            related_transaction_ids: {
                type: Sequelize.JSONB,
                allowNull: true,
                defaultValue: null,
            },
            internal_team: {
                type: Sequelize.STRING(100),
                allowNull: true,
            },
            approved_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: {
                    model: 'users',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            approval_status: {
                type: '"enum_investigation_notes_approval_status"',
                allowNull: true,
            },
            created_by: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'users',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            updated_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: {
                    model: 'users',
                    key: 'id',
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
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

        // Add indexes
        await queryInterface.addIndex('investigation_notes', ['case_id'], {
            name: 'investigation_notes_case_id',
        });
        await queryInterface.addIndex('investigation_notes', ['finding_type'], {
            name: 'investigation_notes_finding_type',
        });
        await queryInterface.addIndex('investigation_notes', ['created_by'], {
            name: 'investigation_notes_created_by',
        });
        await queryInterface.addIndex('investigation_notes', ['approved_by'], {
            name: 'investigation_notes_approved_by',
        });
        await queryInterface.addIndex('investigation_notes', ['approval_status'], {
            name: 'investigation_notes_approval_status',
        });
        await queryInterface.addIndex('investigation_notes', ['created_at'], {
            name: 'investigation_notes_created_at',
        });
        await queryInterface.addIndex('investigation_notes', ['case_id', 'finding_type'], {
            name: 'investigation_notes_case_finding_type',
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('investigation_notes');
        await queryInterface.sequelize.query(`
            DROP TYPE IF EXISTS "enum_investigation_notes_finding_type";
        `);
        await queryInterface.sequelize.query(`
            DROP TYPE IF EXISTS "enum_investigation_notes_approval_status";
        `);
    },
};
