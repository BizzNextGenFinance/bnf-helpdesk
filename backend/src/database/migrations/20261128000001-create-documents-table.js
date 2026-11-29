'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Ensure uuid-ossp extension exists
        await queryInterface.sequelize.query(`
            CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
        `);

        // Create ENUM types for document
        await queryInterface.sequelize.query(`
            DO $$ BEGIN
                CREATE TYPE document_status AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE document_file_type AS ENUM ('pdf', 'docx');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE document_category AS ENUM ('FAQ', 'Policy', 'Product', 'Process');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        `);

        // Create documents table
        await queryInterface.createTable('documents', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.literal('uuid_generate_v4()'),
                primaryKey: true,
            },
            title: {
                type: Sequelize.STRING(255),
                allowNull: false,
            },
            original_filename: {
                type: Sequelize.STRING(255),
                allowNull: false,
            },
            s3_key: {
                type: Sequelize.STRING(500),
                allowNull: false,
                unique: true,
            },
            file_type: {
                type: 'document_file_type',
                allowNull: false,
            },
            file_size: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            category: {
                type: 'document_category',
                allowNull: true,
            },
            tags: {
                type: Sequelize.ARRAY(Sequelize.TEXT),
                defaultValue: [],
            },
            status: {
                type: 'document_status',
                defaultValue: 'PENDING',
            },
            error_message: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            chunk_count: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            uploaded_by: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: 'users',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('NOW()'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('NOW()'),
            },
            processed_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
        });

        // Create indexes
        await queryInterface.addIndex('documents', ['status'], {
            name: 'idx_documents_status',
        });

        await queryInterface.addIndex('documents', ['category'], {
            name: 'idx_documents_category',
        });

        await queryInterface.addIndex('documents', ['uploaded_by'], {
            name: 'idx_documents_uploaded_by',
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable('documents');

        await queryInterface.sequelize.query(`
            DROP TYPE IF EXISTS document_status;
            DROP TYPE IF EXISTS document_file_type;
            DROP TYPE IF EXISTS document_category;
        `);
    },
};
