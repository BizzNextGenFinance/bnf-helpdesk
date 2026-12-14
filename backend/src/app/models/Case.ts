import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { CaseStatus, CasePriority, ChannelType } from './enums';

export interface CaseAttributes {
    id: string;
    caseNumber: string;
    customerId: string;
    customerName: string;
    customerMobile: string;
    customerEmail: string | null;
    loanAccountNumber: string | null;
    categoryId: string;
    priority: CasePriority;
    channel: ChannelType;
    status: CaseStatus;
    assignedQueueId: string | null;
    assignedTo: string | null;
    assignedAt: Date | null;
    pickedAt: Date | null;
    isEscalated: boolean;
    isSensitive: boolean;
    humanHandover: boolean;
    escalationCount: number;
    escalatedAt: Date | null;
    escalatedBy: string | null;
    escalationReason: string | null;
    resolutionSummary: string | null;
    resolutionAction: string | null;
    resolutionSubmittedAt: Date | null;
    resolutionSubmittedBy: string | null;
    approvedAt: Date | null;
    approvedBy: string | null;
    rejectionReason: string | null;
    resolvedAt: Date | null;
    resolvedBy: string | null;
    closedAt: Date | null;
    closedBy: string | null;
    closureReason: string | null;
    reopenCount: number;
    lastReopenedAt: Date | null;
    csatScore: number | null;
    csatFeedback: string | null;
    csatSubmittedAt: Date | null;
    emailThreadId: string | null;
    lastAgentEmailReplyAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

export interface CaseCreationAttributes extends Optional<
    CaseAttributes,
    | 'id'
    | 'caseNumber'
    | 'customerEmail'
    | 'loanAccountNumber'
    | 'assignedQueueId'
    | 'assignedTo'
    | 'assignedAt'
    | 'pickedAt'
    | 'isEscalated'
    | 'isSensitive'
    | 'humanHandover'
    | 'escalationCount'
    | 'escalatedAt'
    | 'escalatedBy'
    | 'escalationReason'
    | 'resolutionSummary'
    | 'resolutionAction'
    | 'resolutionSubmittedAt'
    | 'resolutionSubmittedBy'
    | 'approvedAt'
    | 'approvedBy'
    | 'rejectionReason'
    | 'resolvedAt'
    | 'resolvedBy'
    | 'closedAt'
    | 'closedBy'
    | 'closureReason'
    | 'reopenCount'
    | 'lastReopenedAt'
    | 'csatScore'
    | 'csatFeedback'
    | 'csatSubmittedAt'
    | 'emailThreadId'
    | 'lastAgentEmailReplyAt'
    | 'createdAt'
    | 'updatedAt'
    | 'deletedAt'
> {}

export class Case extends Model<CaseAttributes, CaseCreationAttributes> implements CaseAttributes {
    declare id: string;
    declare caseNumber: string;
    declare customerId: string;
    declare customerName: string;
    declare customerMobile: string;
    declare customerEmail: string | null;
    declare loanAccountNumber: string | null;
    declare categoryId: string;
    declare priority: CasePriority;
    declare channel: ChannelType;
    declare status: CaseStatus;
    declare assignedQueueId: string | null;
    declare assignedTo: string | null;
    declare assignedAt: Date | null;
    declare pickedAt: Date | null;
    declare isEscalated: boolean;
    declare isSensitive: boolean;
    declare humanHandover: boolean;
    declare escalationCount: number;
    declare escalatedAt: Date | null;
    declare escalatedBy: string | null;
    declare escalationReason: string | null;
    declare resolutionSummary: string | null;
    declare resolutionAction: string | null;
    declare resolutionSubmittedAt: Date | null;
    declare resolutionSubmittedBy: string | null;
    declare approvedAt: Date | null;
    declare approvedBy: string | null;
    declare rejectionReason: string | null;
    declare resolvedAt: Date | null;
    declare resolvedBy: string | null;
    declare closedAt: Date | null;
    declare closedBy: string | null;
    declare closureReason: string | null;
    declare reopenCount: number;
    declare lastReopenedAt: Date | null;
    declare csatScore: number | null;
    declare csatFeedback: string | null;
    declare csatSubmittedAt: Date | null;
    declare emailThreadId: string | null;
    declare lastAgentEmailReplyAt: Date | null;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date | null;
}

Case.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        caseNumber: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true,
            field: 'case_number',
        },
        customerId: {
            type: DataTypes.STRING(50),
            allowNull: false,
            field: 'customer_id',
        },
        customerName: {
            type: DataTypes.STRING(200),
            allowNull: false,
            field: 'customer_name',
        },
        customerMobile: {
            type: DataTypes.STRING(15),
            allowNull: false,
            field: 'customer_mobile',
        },
        customerEmail: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: 'customer_email',
        },
        loanAccountNumber: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'loan_account_number',
        },
        categoryId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'category_id',
            references: {
                model: 'categories',
                key: 'id',
            },
        },
        priority: {
            type: DataTypes.ENUM(...Object.values(CasePriority)),
            allowNull: false,
            defaultValue: CasePriority.MEDIUM,
        },
        channel: {
            type: DataTypes.ENUM(...Object.values(ChannelType)),
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM(...Object.values(CaseStatus)),
            allowNull: false,
            defaultValue: CaseStatus.NEW,
        },
        assignedQueueId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'assigned_queue_id',
            references: {
                model: 'queues',
                key: 'id',
            },
        },
        assignedTo: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'assigned_to',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        assignedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'assigned_at',
        },
        pickedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'picked_at',
        },
        isEscalated: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_escalated',
        },
        isSensitive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_sensitive',
        },
        humanHandover: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'human_handover',
        },
        escalationCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: 'escalation_count',
        },
        escalatedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'escalated_at',
        },
        escalatedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'escalated_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        escalationReason: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'escalation_reason',
        },
        resolutionSummary: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'resolution_summary',
        },
        resolutionAction: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'resolution_action',
        },
        resolutionSubmittedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'resolution_submitted_at',
        },
        resolutionSubmittedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'resolution_submitted_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        approvedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'approved_at',
        },
        approvedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'approved_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        rejectionReason: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'rejection_reason',
        },
        resolvedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'resolved_at',
        },
        resolvedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'resolved_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        closedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'closed_at',
        },
        closedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'closed_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        closureReason: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'closure_reason',
        },
        reopenCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: 'reopen_count',
        },
        lastReopenedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'last_reopened_at',
        },
        csatScore: {
            type: DataTypes.INTEGER,
            allowNull: true,
            field: 'csat_score',
            validate: {
                min: 1,
                max: 5,
            },
        },
        csatFeedback: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'csat_feedback',
        },
        csatSubmittedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'csat_submitted_at',
        },
        emailThreadId: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: 'email_thread_id',
        },
        lastAgentEmailReplyAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'last_agent_email_reply_at',
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
            field: 'created_at',
        },
        updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
            field: 'updated_at',
        },
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'deleted_at',
        },
    },
    {
        sequelize,
        tableName: 'cases',
        timestamps: true,
        paranoid: true,
        underscored: true,
        indexes: [
            { fields: ['case_number'], unique: true },
            { fields: ['customer_id'] },
            { fields: ['customer_mobile'] },
            { fields: ['status'] },
            { fields: ['priority'] },
            { fields: ['assigned_queue_id'] },
            { fields: ['assigned_to'] },
            { fields: ['is_escalated'] },
            { fields: ['is_sensitive'] },
            { fields: ['created_at'] },
            { fields: ['status', 'assigned_to'] },
            { fields: ['status', 'assigned_queue_id'] },
        ],
    }
);

export default Case;
