'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface, Sequelize) {
        // Create ENUM types
        await queryInterface.sequelize.query(`
            DO $$ BEGIN
                CREATE TYPE user_role AS ENUM ('ADMIN', 'GRO', 'SUPERVISOR', 'AGENT');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE user_status AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE case_status AS ENUM (
                    'NEW', 'ACKNOWLEDGED', 'ASSIGNED', 'IN_PROGRESS',
                    'AWAIT_CUSTOMER', 'AWAIT_INTERNAL', 'AWAIT_EXTERNAL',
                    'PENDING_APPROVAL', 'ESCALATED', 'RESOLVED', 'CLOSED',
                    'REOPENED', 'WITHDRAW_REQUESTED', 'WITHDRAWN'
                );
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE case_priority AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE channel_type AS ENUM ('WHATSAPP', 'WEB_CHAT', 'EMPLOYEE_PORTAL');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE sender_type AS ENUM ('CUSTOMER', 'AGENT', 'SYSTEM', 'AI');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE message_type AS ENUM ('TEXT', 'IMAGE', 'DOCUMENT', 'TEMPLATE');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE sla_type AS ENUM ('ACKNOWLEDGEMENT', 'FIRST_RESPONSE', 'RESOLUTION', 'REGULATORY');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE sla_status AS ENUM ('PENDING', 'MET', 'BREACHED');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE sla_state AS ENUM ('GREEN', 'YELLOW', 'RED');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE notification_channel AS ENUM ('EMAIL', 'WHATSAPP', 'SMS', 'IN_APP');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE notification_status AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'FAILED');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE escalation_type AS ENUM ('ESCALATION', 'DE_ESCALATION');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE escalation_trigger AS ENUM ('MANUAL', 'SLA_BREACH', 'SENSITIVE_CASE', 'REPEATED_REOPEN');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE audit_action AS ENUM (
                    'CREATE', 'UPDATE', 'DELETE', 'STATUS_CHANGE', 'ASSIGNMENT',
                    'ESCALATION', 'DE_ESCALATION', 'RESOLVE', 'CLOSE', 'REOPEN',
                    'WITHDRAW', 'LOGIN', 'LOGOUT', 'PICK_CASE', 'MESSAGE_SENT'
                );
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE assignment_type AS ENUM (
                    'QUEUE_ASSIGNMENT', 'USER_ASSIGNMENT', 'REASSIGNMENT',
                    'AUTO_ASSIGNMENT', 'ESCALATION_TRANSFER', 'DE_ESCALATION_TRANSFER'
                );
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE notification_priority AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;

            DO $$ BEGIN
                CREATE TYPE setting_data_type AS ENUM ('STRING', 'NUMBER', 'BOOLEAN', 'JSON');
            EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        `);

        // Create users table
        await queryInterface.createTable('users', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            employee_id: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true,
            },
            email: {
                type: Sequelize.STRING(255),
                allowNull: false,
                unique: true,
            },
            password_hash: {
                type: Sequelize.STRING(255),
                allowNull: false,
            },
            first_name: {
                type: Sequelize.STRING(100),
                allowNull: false,
            },
            last_name: {
                type: Sequelize.STRING(100),
                allowNull: false,
            },
            mobile: {
                type: Sequelize.STRING(15),
                allowNull: true,
            },
            role: {
                type: Sequelize.ENUM('ADMIN', 'GRO', 'SUPERVISOR', 'AGENT'),
                allowNull: false,
            },
            status: {
                type: Sequelize.ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED'),
                allowNull: false,
                defaultValue: 'ACTIVE',
            },
            avatar_url: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            last_login_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            deleted_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
        });

        // Create queues table
        await queryInterface.createTable('queues', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            code: {
                type: Sequelize.STRING(20),
                allowNull: false,
                unique: true,
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false,
            },
            description: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            is_gro_queue: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            deleted_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
        });

        // Create queue_members table
        await queryInterface.createTable('queue_members', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            queue_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'queues', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            added_by: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            added_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        await queryInterface.addIndex('queue_members', ['queue_id', 'user_id'], { unique: true });

        // Create categories table
        await queryInterface.createTable('categories', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            code: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true,
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false,
            },
            description: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            parent_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'categories', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            default_queue_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'queues', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            is_sensitive: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            sort_order: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            deleted_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
        });

        // Create sla_configs table
        await queryInterface.createTable('sla_configs', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            category_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'categories', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            priority: {
                type: Sequelize.ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW'),
                allowNull: true,
            },
            sla_type: {
                type: Sequelize.ENUM('ACKNOWLEDGEMENT', 'FIRST_RESPONSE', 'RESOLUTION', 'REGULATORY'),
                allowNull: false,
            },
            sla_minutes: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            warning_threshold_percent: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 80,
            },
            use_business_hours: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        await queryInterface.addIndex('sla_configs', ['category_id', 'priority', 'sla_type'], { unique: true });

        // Create notification_templates table
        await queryInterface.createTable('notification_templates', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            code: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true,
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false,
            },
            channel: {
                type: Sequelize.ENUM('EMAIL', 'WHATSAPP', 'SMS', 'IN_APP'),
                allowNull: false,
            },
            subject: {
                type: Sequelize.STRING(255),
                allowNull: true,
            },
            body_template: {
                type: Sequelize.TEXT,
                allowNull: false,
            },
            variables: {
                type: Sequelize.ARRAY(Sequelize.STRING),
                allowNull: false,
                defaultValue: [],
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create cases table
        await queryInterface.createTable('cases', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            case_number: {
                type: Sequelize.STRING(20),
                allowNull: false,
                unique: true,
            },
            customer_id: {
                type: Sequelize.STRING(50),
                allowNull: false,
            },
            customer_name: {
                type: Sequelize.STRING(200),
                allowNull: false,
            },
            customer_mobile: {
                type: Sequelize.STRING(15),
                allowNull: false,
            },
            customer_email: {
                type: Sequelize.STRING(255),
                allowNull: true,
            },
            loan_account_number: {
                type: Sequelize.STRING(50),
                allowNull: true,
            },
            category_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'categories', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT',
            },
            priority: {
                type: Sequelize.ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW'),
                allowNull: false,
                defaultValue: 'MEDIUM',
            },
            channel: {
                type: Sequelize.ENUM('WHATSAPP', 'WEB_CHAT', 'EMPLOYEE_PORTAL'),
                allowNull: false,
            },
            status: {
                type: Sequelize.ENUM(
                    'NEW', 'ACKNOWLEDGED', 'ASSIGNED', 'IN_PROGRESS',
                    'AWAIT_CUSTOMER', 'AWAIT_INTERNAL', 'AWAIT_EXTERNAL',
                    'PENDING_APPROVAL', 'ESCALATED', 'RESOLVED', 'CLOSED',
                    'REOPENED', 'WITHDRAW_REQUESTED', 'WITHDRAWN'
                ),
                allowNull: false,
                defaultValue: 'NEW',
            },
            assigned_queue_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'queues', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            assigned_to: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            assigned_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            picked_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            is_escalated: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            is_sensitive: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            escalation_count: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            escalated_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            escalated_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            escalation_reason: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            resolution_summary: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            resolution_action: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            resolved_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            resolved_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            closed_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            closed_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            closure_reason: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            reopen_count: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            last_reopened_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            csat_score: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            csat_feedback: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            csat_submitted_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            deleted_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
        });

        await queryInterface.addIndex('cases', ['customer_id']);
        await queryInterface.addIndex('cases', ['customer_mobile']);
        await queryInterface.addIndex('cases', ['status']);
        await queryInterface.addIndex('cases', ['priority']);
        await queryInterface.addIndex('cases', ['assigned_queue_id']);
        await queryInterface.addIndex('cases', ['assigned_to']);
        await queryInterface.addIndex('cases', ['is_escalated']);
        await queryInterface.addIndex('cases', ['created_at']);

        // Create conversations table
        await queryInterface.createTable('conversations', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            case_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'cases', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            session_id: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true,
            },
            channel: {
                type: Sequelize.ENUM('WHATSAPP', 'WEB_CHAT', 'EMPLOYEE_PORTAL'),
                allowNull: false,
            },
            customer_id: {
                type: Sequelize.STRING(50),
                allowNull: true,
            },
            customer_mobile: {
                type: Sequelize.STRING(15),
                allowNull: false,
            },
            customer_name: {
                type: Sequelize.STRING(200),
                allowNull: true,
            },
            is_authenticated: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            authenticated_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            is_ai_handling: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            ai_handover_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            handover_reason: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            handled_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            ended_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            last_message_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create messages table
        await queryInterface.createTable('messages', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            conversation_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'conversations', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            sender_type: {
                type: Sequelize.ENUM('CUSTOMER', 'AGENT', 'SYSTEM', 'AI'),
                allowNull: false,
            },
            sender_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            message_type: {
                type: Sequelize.ENUM('TEXT', 'IMAGE', 'DOCUMENT', 'TEMPLATE'),
                allowNull: false,
                defaultValue: 'TEXT',
            },
            content: {
                type: Sequelize.TEXT,
                allowNull: false,
            },
            media_url: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            media_mime_type: {
                type: Sequelize.STRING(100),
                allowNull: true,
            },
            media_size_bytes: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            template_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'notification_templates', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            template_data: {
                type: Sequelize.JSONB,
                allowNull: true,
            },
            is_internal_note: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            is_delivered: {
                type: Sequelize.BOOLEAN,
                allowNull: true,
            },
            delivered_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            is_read: {
                type: Sequelize.BOOLEAN,
                allowNull: true,
            },
            read_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            external_id: {
                type: Sequelize.STRING(100),
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        await queryInterface.addIndex('messages', ['conversation_id', 'created_at']);

        // Create case_sla_records table
        await queryInterface.createTable('case_sla_records', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            case_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'cases', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            sla_type: {
                type: Sequelize.ENUM('ACKNOWLEDGEMENT', 'FIRST_RESPONSE', 'RESOLUTION', 'REGULATORY'),
                allowNull: false,
            },
            start_time: {
                type: Sequelize.DATE,
                allowNull: false,
            },
            original_due_time: {
                type: Sequelize.DATE,
                allowNull: false,
            },
            adjusted_due_time: {
                type: Sequelize.DATE,
                allowNull: false,
            },
            completed_time: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            status: {
                type: Sequelize.ENUM('PENDING', 'MET', 'BREACHED'),
                allowNull: false,
                defaultValue: 'PENDING',
            },
            state: {
                type: Sequelize.ENUM('GREEN', 'YELLOW', 'RED'),
                allowNull: false,
                defaultValue: 'GREEN',
            },
            breach_time: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            total_paused_minutes: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            is_paused: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            sla_minutes: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            used_business_hours: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        await queryInterface.addIndex('case_sla_records', ['case_id', 'sla_type'], { unique: true });

        // Create sla_pause_history table
        await queryInterface.createTable('sla_pause_history', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            case_sla_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'case_sla_records', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            reason: {
                type: Sequelize.TEXT,
                allowNull: false,
            },
            pause_start: {
                type: Sequelize.DATE,
                allowNull: false,
            },
            pause_end: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            paused_minutes: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            paused_by: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT',
            },
            resumed_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create case_status_history table
        await queryInterface.createTable('case_status_history', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            case_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'cases', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            from_status: {
                type: Sequelize.ENUM(
                    'NEW', 'ACKNOWLEDGED', 'ASSIGNED', 'IN_PROGRESS',
                    'AWAIT_CUSTOMER', 'AWAIT_INTERNAL', 'AWAIT_EXTERNAL',
                    'PENDING_APPROVAL', 'ESCALATED', 'RESOLVED', 'CLOSED',
                    'REOPENED', 'WITHDRAW_REQUESTED', 'WITHDRAWN'
                ),
                allowNull: true,
            },
            to_status: {
                type: Sequelize.ENUM(
                    'NEW', 'ACKNOWLEDGED', 'ASSIGNED', 'IN_PROGRESS',
                    'AWAIT_CUSTOMER', 'AWAIT_INTERNAL', 'AWAIT_EXTERNAL',
                    'PENDING_APPROVAL', 'ESCALATED', 'RESOLVED', 'CLOSED',
                    'REOPENED', 'WITHDRAW_REQUESTED', 'WITHDRAWN'
                ),
                allowNull: false,
            },
            changed_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            is_system: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            reason: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            notes: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create case_assignment_history table
        await queryInterface.createTable('case_assignment_history', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            case_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'cases', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            assignment_type: {
                type: Sequelize.ENUM(
                    'QUEUE_ASSIGNMENT', 'USER_ASSIGNMENT', 'REASSIGNMENT',
                    'AUTO_ASSIGNMENT', 'ESCALATION_TRANSFER', 'DE_ESCALATION_TRANSFER'
                ),
                allowNull: false,
            },
            from_queue_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'queues', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            to_queue_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'queues', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            from_user_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            to_user_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            reason: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            assigned_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            is_system: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create escalation_history table
        await queryInterface.createTable('escalation_history', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            case_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'cases', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            escalation_type: {
                type: Sequelize.ENUM('ESCALATION', 'DE_ESCALATION'),
                allowNull: false,
            },
            trigger: {
                type: Sequelize.ENUM('MANUAL', 'SLA_BREACH', 'SENSITIVE_CASE', 'REPEATED_REOPEN'),
                allowNull: false,
            },
            from_user_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            to_user_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'RESTRICT',
            },
            reason_code: {
                type: Sequelize.STRING(50),
                allowNull: true,
            },
            reason_text: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            guidance: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            acknowledged_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create notifications table
        await queryInterface.createTable('notifications', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            channel: {
                type: Sequelize.ENUM('EMAIL', 'WHATSAPP', 'SMS', 'IN_APP'),
                allowNull: false,
            },
            recipient_type: {
                type: Sequelize.ENUM('CUSTOMER', 'STAFF'),
                allowNull: false,
            },
            recipient_id: {
                type: Sequelize.STRING(50),
                allowNull: false,
            },
            recipient_email: {
                type: Sequelize.STRING(255),
                allowNull: true,
            },
            recipient_mobile: {
                type: Sequelize.STRING(15),
                allowNull: true,
            },
            template_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'notification_templates', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            subject: {
                type: Sequelize.STRING(255),
                allowNull: true,
            },
            body: {
                type: Sequelize.TEXT,
                allowNull: false,
            },
            case_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'cases', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            status: {
                type: Sequelize.ENUM('PENDING', 'SENT', 'DELIVERED', 'FAILED'),
                allowNull: false,
                defaultValue: 'PENDING',
            },
            sent_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            delivered_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            failed_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            failure_reason: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            attempts: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            external_id: {
                type: Sequelize.STRING(100),
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create in_app_notifications table
        await queryInterface.createTable('in_app_notifications', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE',
            },
            type: {
                type: Sequelize.STRING(50),
                allowNull: false,
            },
            title: {
                type: Sequelize.STRING(255),
                allowNull: false,
            },
            message: {
                type: Sequelize.TEXT,
                allowNull: false,
            },
            priority: {
                type: Sequelize.ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW'),
                allowNull: false,
                defaultValue: 'MEDIUM',
            },
            case_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'cases', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            link_url: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            is_read: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            read_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        await queryInterface.addIndex('in_app_notifications', ['user_id', 'is_read']);

        // Create attachments table
        await queryInterface.createTable('attachments', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            case_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'cases', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            message_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'messages', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            file_name: {
                type: Sequelize.STRING(255),
                allowNull: false,
            },
            original_name: {
                type: Sequelize.STRING(255),
                allowNull: false,
            },
            mime_type: {
                type: Sequelize.STRING(100),
                allowNull: false,
            },
            size_bytes: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            storage_url: {
                type: Sequelize.STRING(500),
                allowNull: false,
            },
            uploaded_by: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create audit_logs table
        await queryInterface.createTable('audit_logs', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: { model: 'users', key: 'id' },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL',
            },
            user_name: {
                type: Sequelize.STRING(200),
                allowNull: true,
            },
            user_role: {
                type: Sequelize.ENUM('ADMIN', 'GRO', 'SUPERVISOR', 'AGENT'),
                allowNull: true,
            },
            action: {
                type: Sequelize.ENUM(
                    'CREATE', 'UPDATE', 'DELETE', 'STATUS_CHANGE', 'ASSIGNMENT',
                    'ESCALATION', 'DE_ESCALATION', 'RESOLVE', 'CLOSE', 'REOPEN',
                    'WITHDRAW', 'LOGIN', 'LOGOUT', 'PICK_CASE', 'MESSAGE_SENT'
                ),
                allowNull: false,
            },
            entity_type: {
                type: Sequelize.STRING(50),
                allowNull: false,
            },
            entity_id: {
                type: Sequelize.UUID,
                allowNull: false,
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: false,
            },
            old_values: {
                type: Sequelize.JSONB,
                allowNull: true,
            },
            new_values: {
                type: Sequelize.JSONB,
                allowNull: true,
            },
            metadata: {
                type: Sequelize.JSONB,
                allowNull: true,
            },
            ip_address: {
                type: Sequelize.STRING(45),
                allowNull: true,
            },
            user_agent: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        await queryInterface.addIndex('audit_logs', ['entity_type', 'entity_id']);
        await queryInterface.addIndex('audit_logs', ['created_at']);

        // Create system_settings table
        await queryInterface.createTable('system_settings', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            key: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true,
            },
            value: {
                type: Sequelize.TEXT,
                allowNull: false,
            },
            data_type: {
                type: Sequelize.ENUM('STRING', 'NUMBER', 'BOOLEAN', 'JSON'),
                allowNull: false,
                defaultValue: 'STRING',
            },
            description: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            is_editable: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create holidays table
        await queryInterface.createTable('holidays', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            date: {
                type: Sequelize.DATEONLY,
                allowNull: false,
                unique: true,
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false,
            },
            is_full_day: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create case_number_counters table
        await queryInterface.createTable('case_number_counters', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            year: {
                type: Sequelize.INTEGER,
                allowNull: false,
                unique: true,
            },
            last_number: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });

        // Create customer_sessions table
        await queryInterface.createTable('customer_sessions', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
            },
            session_id: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true,
            },
            mobile: {
                type: Sequelize.STRING(15),
                allowNull: false,
            },
            channel: {
                type: Sequelize.ENUM('WHATSAPP', 'WEB_CHAT', 'EMPLOYEE_PORTAL'),
                allowNull: false,
            },
            customer_id: {
                type: Sequelize.STRING(50),
                allowNull: true,
            },
            customer_name: {
                type: Sequelize.STRING(200),
                allowNull: true,
            },
            is_authenticated: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            otp_code: {
                type: Sequelize.STRING(10),
                allowNull: true,
            },
            otp_expires_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            otp_attempts: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            last_activity_at: {
                type: Sequelize.DATE,
                allowNull: false,
            },
            expires_at: {
                type: Sequelize.DATE,
                allowNull: false,
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            },
        });
    },

    async down(queryInterface) {
        // Drop tables in reverse order
        await queryInterface.dropTable('customer_sessions');
        await queryInterface.dropTable('case_number_counters');
        await queryInterface.dropTable('holidays');
        await queryInterface.dropTable('system_settings');
        await queryInterface.dropTable('audit_logs');
        await queryInterface.dropTable('attachments');
        await queryInterface.dropTable('in_app_notifications');
        await queryInterface.dropTable('notifications');
        await queryInterface.dropTable('escalation_history');
        await queryInterface.dropTable('case_assignment_history');
        await queryInterface.dropTable('case_status_history');
        await queryInterface.dropTable('sla_pause_history');
        await queryInterface.dropTable('case_sla_records');
        await queryInterface.dropTable('messages');
        await queryInterface.dropTable('conversations');
        await queryInterface.dropTable('cases');
        await queryInterface.dropTable('notification_templates');
        await queryInterface.dropTable('sla_configs');
        await queryInterface.dropTable('categories');
        await queryInterface.dropTable('queue_members');
        await queryInterface.dropTable('queues');
        await queryInterface.dropTable('users');

        // Drop ENUM types
        await queryInterface.sequelize.query(`
            DROP TYPE IF EXISTS user_role;
            DROP TYPE IF EXISTS user_status;
            DROP TYPE IF EXISTS case_status;
            DROP TYPE IF EXISTS case_priority;
            DROP TYPE IF EXISTS channel_type;
            DROP TYPE IF EXISTS sender_type;
            DROP TYPE IF EXISTS message_type;
            DROP TYPE IF EXISTS sla_type;
            DROP TYPE IF EXISTS sla_status;
            DROP TYPE IF EXISTS sla_state;
            DROP TYPE IF EXISTS notification_channel;
            DROP TYPE IF EXISTS notification_status;
            DROP TYPE IF EXISTS escalation_type;
            DROP TYPE IF EXISTS escalation_trigger;
            DROP TYPE IF EXISTS audit_action;
            DROP TYPE IF EXISTS assignment_type;
            DROP TYPE IF EXISTS notification_priority;
            DROP TYPE IF EXISTS setting_data_type;
        `);
    }
};
