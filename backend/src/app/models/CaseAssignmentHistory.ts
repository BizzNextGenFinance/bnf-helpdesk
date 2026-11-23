import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { AssignmentType } from './enums';

export interface CaseAssignmentHistoryAttributes {
    id: string;
    caseId: string;
    assignmentType: AssignmentType;
    fromQueueId: string | null;
    toQueueId: string | null;
    fromUserId: string | null;
    toUserId: string | null;
    reason: string | null;
    assignedBy: string | null;
    isSystem: boolean;
    createdAt: Date;
}

export interface CaseAssignmentHistoryCreationAttributes extends Optional<
    CaseAssignmentHistoryAttributes,
    | 'id'
    | 'fromQueueId'
    | 'toQueueId'
    | 'fromUserId'
    | 'toUserId'
    | 'reason'
    | 'assignedBy'
    | 'isSystem'
    | 'createdAt'
> {}

export class CaseAssignmentHistory
    extends Model<CaseAssignmentHistoryAttributes, CaseAssignmentHistoryCreationAttributes>
    implements CaseAssignmentHistoryAttributes
{
    declare id: string;
    declare caseId: string;
    declare assignmentType: AssignmentType;
    declare fromQueueId: string | null;
    declare toQueueId: string | null;
    declare fromUserId: string | null;
    declare toUserId: string | null;
    declare reason: string | null;
    declare assignedBy: string | null;
    declare isSystem: boolean;
    declare createdAt: Date;
}

CaseAssignmentHistory.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        caseId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'case_id',
            references: {
                model: 'cases',
                key: 'id',
            },
        },
        assignmentType: {
            type: DataTypes.ENUM(...Object.values(AssignmentType)),
            allowNull: false,
            field: 'assignment_type',
        },
        fromQueueId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'from_queue_id',
            references: {
                model: 'queues',
                key: 'id',
            },
        },
        toQueueId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'to_queue_id',
            references: {
                model: 'queues',
                key: 'id',
            },
        },
        fromUserId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'from_user_id',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        toUserId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'to_user_id',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        reason: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        assignedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'assigned_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        isSystem: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_system',
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
            field: 'created_at',
        },
    },
    {
        sequelize,
        tableName: 'case_assignment_history',
        timestamps: false,
        underscored: true,
        indexes: [
            { fields: ['case_id'] },
            { fields: ['to_user_id'] },
            { fields: ['to_queue_id'] },
            { fields: ['created_at'] },
        ],
    }
);

export default CaseAssignmentHistory;
