import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { SettingDataType } from './enums';

export interface SystemSettingAttributes {
    id: string;
    key: string;
    value: string;
    dataType: SettingDataType;
    description: string | null;
    isEditable: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface SystemSettingCreationAttributes extends Optional<
    SystemSettingAttributes,
    'id' | 'description' | 'isEditable' | 'createdAt' | 'updatedAt'
> {}

export class SystemSetting
    extends Model<SystemSettingAttributes, SystemSettingCreationAttributes>
    implements SystemSettingAttributes
{
    declare id: string;
    declare key: string;
    declare value: string;
    declare dataType: SettingDataType;
    declare description: string | null;
    declare isEditable: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;

    getTypedValue(): string | number | boolean | object {
        switch (this.dataType) {
            case SettingDataType.NUMBER:
                return parseFloat(this.value);
            case SettingDataType.BOOLEAN:
                return this.value === 'true';
            case SettingDataType.JSON:
                return JSON.parse(this.value);
            default:
                return this.value;
        }
    }
}

SystemSetting.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        key: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
        },
        value: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        dataType: {
            type: DataTypes.ENUM(...Object.values(SettingDataType)),
            allowNull: false,
            defaultValue: SettingDataType.STRING,
            field: 'data_type',
        },
        description: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        isEditable: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
            field: 'is_editable',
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
        tableName: 'system_settings',
        timestamps: true,
        underscored: true,
        indexes: [{ fields: ['key'], unique: true }],
    }
);

export default SystemSetting;
