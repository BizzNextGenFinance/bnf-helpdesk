import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { CaseStatus } from './enums';

export interface CaseStatusHistoryAttributes {
    id: string;
    caseId: string;
    fromStatus: CaseStatus | null;
    toStatus: CaseStatus;
    changedBy: string | null;
    isSystem: boolean;
    reason: string | null;
    notes: string | null;
    createdAt: Date;
}

export interface CaseStatusHistoryCreationAttributes extends Optional<
    CaseStatusHistoryAttributes,
    'id' | 'fromStatus' | 'changedBy' | 'isSystem' | 'reason' | 'notes' | 'createdAt'
> {}

export class CaseStatusHistory
    extends Model<CaseStatusHistoryAttributes, CaseStatusHistoryCreationAttributes>
    implements CaseStatusHistoryAttributes
{
    declare id: string;
    declare caseId: string;
    declare fromStatus: CaseStatus | null;
    declare toStatus: CaseStatus;
    declare changedBy: string | null;
    declare isSystem: boolean;
    declare reason: string | null;
    declare notes: string | null;
    declare createdAt: Date;
}

CaseStatusHistory.init(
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
        fromStatus: {
            type: DataTypes.ENUM(...Object.values(CaseStatus)),
            allowNull: true,
            field: 'from_status',
        },
        toStatus: {
            type: DataTypes.ENUM(...Object.values(CaseStatus)),
            allowNull: false,
            field: 'to_status',
        },
        changedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'changed_by',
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
        reason: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true,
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
        tableName: 'case_status_history',
        timestamps: false,
        underscored: true,
        indexes: [{ fields: ['case_id'] }, { fields: ['to_status'] }, { fields: ['created_at'] }],
    }
);

export default CaseStatusHistory;
