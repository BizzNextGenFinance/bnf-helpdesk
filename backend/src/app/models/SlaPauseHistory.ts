import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface SlaPauseHistoryAttributes {
    id: string;
    caseSlaId: string;
    reason: string;
    pauseStart: Date;
    pauseEnd: Date | null;
    pausedMinutes: number | null;
    pausedBy: string;
    resumedBy: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface SlaPauseHistoryCreationAttributes extends Optional<
    SlaPauseHistoryAttributes,
    'id' | 'pauseEnd' | 'pausedMinutes' | 'resumedBy' | 'createdAt' | 'updatedAt'
> {}

export class SlaPauseHistory
    extends Model<SlaPauseHistoryAttributes, SlaPauseHistoryCreationAttributes>
    implements SlaPauseHistoryAttributes
{
    declare id: string;
    declare caseSlaId: string;
    declare reason: string;
    declare pauseStart: Date;
    declare pauseEnd: Date | null;
    declare pausedMinutes: number | null;
    declare pausedBy: string;
    declare resumedBy: string | null;
    declare createdAt: Date;
    declare updatedAt: Date;
}

SlaPauseHistory.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        caseSlaId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'case_sla_id',
            references: {
                model: 'case_sla_records',
                key: 'id',
            },
        },
        reason: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        pauseStart: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'pause_start',
        },
        pauseEnd: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'pause_end',
        },
        pausedMinutes: {
            type: DataTypes.INTEGER,
            allowNull: true,
            field: 'paused_minutes',
        },
        pausedBy: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'paused_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        resumedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'resumed_by',
            references: {
                model: 'users',
                key: 'id',
            },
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
        tableName: 'sla_pause_history',
        timestamps: true,
        underscored: true,
        indexes: [{ fields: ['case_sla_id'] }, { fields: ['pause_end'] }],
    }
);

export default SlaPauseHistory;
