import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { CasePriority, SlaType } from './enums';

export interface SlaConfigAttributes {
    id: string;
    categoryId: string | null;
    priority: CasePriority | null;
    slaType: SlaType;
    slaMinutes: number;
    warningThresholdPercent: number;
    useBusinessHours: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface SlaConfigCreationAttributes extends Optional<
    SlaConfigAttributes,
    | 'id'
    | 'categoryId'
    | 'priority'
    | 'warningThresholdPercent'
    | 'useBusinessHours'
    | 'isActive'
    | 'createdAt'
    | 'updatedAt'
> {}

export class SlaConfig
    extends Model<SlaConfigAttributes, SlaConfigCreationAttributes>
    implements SlaConfigAttributes
{
    declare id: string;
    declare categoryId: string | null;
    declare priority: CasePriority | null;
    declare slaType: SlaType;
    declare slaMinutes: number;
    declare warningThresholdPercent: number;
    declare useBusinessHours: boolean;
    declare isActive: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
}

SlaConfig.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        categoryId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'category_id',
            references: {
                model: 'categories',
                key: 'id',
            },
        },
        priority: {
            type: DataTypes.ENUM(...Object.values(CasePriority)),
            allowNull: true,
        },
        slaType: {
            type: DataTypes.ENUM(...Object.values(SlaType)),
            allowNull: false,
            field: 'sla_type',
        },
        slaMinutes: {
            type: DataTypes.INTEGER,
            allowNull: false,
            field: 'sla_minutes',
        },
        warningThresholdPercent: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 80,
            field: 'warning_threshold_percent',
        },
        useBusinessHours: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
            field: 'use_business_hours',
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
            field: 'is_active',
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
        tableName: 'sla_configs',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['category_id', 'priority', 'sla_type'], unique: true },
            { fields: ['sla_type'] },
            { fields: ['is_active'] },
        ],
    }
);

export default SlaConfig;
