import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { SlaType, SlaStatus, SlaState } from './enums';

export interface CaseSlaRecordAttributes {
    id: string;
    caseId: string;
    slaType: SlaType;
    startTime: Date;
    originalDueTime: Date;
    adjustedDueTime: Date;
    completedTime: Date | null;
    status: SlaStatus;
    state: SlaState;
    breachTime: Date | null;
    totalPausedMinutes: number;
    isPaused: boolean;
    slaMinutes: number;
    usedBusinessHours: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CaseSlaRecordCreationAttributes extends Optional<
    CaseSlaRecordAttributes,
    | 'id'
    | 'completedTime'
    | 'status'
    | 'state'
    | 'breachTime'
    | 'totalPausedMinutes'
    | 'isPaused'
    | 'createdAt'
    | 'updatedAt'
> {}

export class CaseSlaRecord
    extends Model<CaseSlaRecordAttributes, CaseSlaRecordCreationAttributes>
    implements CaseSlaRecordAttributes
{
    declare id: string;
    declare caseId: string;
    declare slaType: SlaType;
    declare startTime: Date;
    declare originalDueTime: Date;
    declare adjustedDueTime: Date;
    declare completedTime: Date | null;
    declare status: SlaStatus;
    declare state: SlaState;
    declare breachTime: Date | null;
    declare totalPausedMinutes: number;
    declare isPaused: boolean;
    declare slaMinutes: number;
    declare usedBusinessHours: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
}

CaseSlaRecord.init(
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
        slaType: {
            type: DataTypes.ENUM(...Object.values(SlaType)),
            allowNull: false,
            field: 'sla_type',
        },
        startTime: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'start_time',
        },
        originalDueTime: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'original_due_time',
        },
        adjustedDueTime: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'adjusted_due_time',
        },
        completedTime: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'completed_time',
        },
        status: {
            type: DataTypes.ENUM(...Object.values(SlaStatus)),
            allowNull: false,
            defaultValue: SlaStatus.PENDING,
        },
        state: {
            type: DataTypes.ENUM(...Object.values(SlaState)),
            allowNull: false,
            defaultValue: SlaState.GREEN,
        },
        breachTime: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'breach_time',
        },
        totalPausedMinutes: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: 'total_paused_minutes',
        },
        isPaused: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_paused',
        },
        slaMinutes: {
            type: DataTypes.INTEGER,
            allowNull: false,
            field: 'sla_minutes',
        },
        usedBusinessHours: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            field: 'used_business_hours',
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
    },
    {
        sequelize,
        tableName: 'case_sla_records',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['case_id', 'sla_type'], unique: true },
            { fields: ['status'] },
            { fields: ['state'] },
            { fields: ['adjusted_due_time'] },
            { fields: ['is_paused'] },
        ],
    }
);

export default CaseSlaRecord;
