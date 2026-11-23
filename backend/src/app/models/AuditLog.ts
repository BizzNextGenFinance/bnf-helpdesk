import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { AuditAction, UserRole } from './enums';

export interface AuditLogAttributes {
    id: string;
    userId: string | null;
    userName: string | null;
    userRole: UserRole | null;
    action: AuditAction;
    entityType: string;
    entityId: string;
    description: string;
    oldValues: Record<string, unknown> | null;
    newValues: Record<string, unknown> | null;
    metadata: Record<string, unknown> | null;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: Date;
}

export interface AuditLogCreationAttributes extends Optional<
    AuditLogAttributes,
    | 'id'
    | 'userId'
    | 'userName'
    | 'userRole'
    | 'oldValues'
    | 'newValues'
    | 'metadata'
    | 'ipAddress'
    | 'userAgent'
    | 'createdAt'
> {}

export class AuditLog
    extends Model<AuditLogAttributes, AuditLogCreationAttributes>
    implements AuditLogAttributes
{
    declare id: string;
    declare userId: string | null;
    declare userName: string | null;
    declare userRole: UserRole | null;
    declare action: AuditAction;
    declare entityType: string;
    declare entityId: string;
    declare description: string;
    declare oldValues: Record<string, unknown> | null;
    declare newValues: Record<string, unknown> | null;
    declare metadata: Record<string, unknown> | null;
    declare ipAddress: string | null;
    declare userAgent: string | null;
    declare createdAt: Date;
}

AuditLog.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'user_id',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        userName: {
            type: DataTypes.STRING(200),
            allowNull: true,
            field: 'user_name',
        },
        userRole: {
            type: DataTypes.ENUM(...Object.values(UserRole)),
            allowNull: true,
            field: 'user_role',
        },
        action: {
            type: DataTypes.ENUM(...Object.values(AuditAction)),
            allowNull: false,
        },
        entityType: {
            type: DataTypes.STRING(50),
            allowNull: false,
            field: 'entity_type',
        },
        entityId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'entity_id',
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        oldValues: {
            type: DataTypes.JSONB,
            allowNull: true,
            field: 'old_values',
        },
        newValues: {
            type: DataTypes.JSONB,
            allowNull: true,
            field: 'new_values',
        },
        metadata: {
            type: DataTypes.JSONB,
            allowNull: true,
        },
        ipAddress: {
            type: DataTypes.STRING(45),
            allowNull: true,
            field: 'ip_address',
        },
        userAgent: {
            type: DataTypes.STRING(500),
            allowNull: true,
            field: 'user_agent',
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
        tableName: 'audit_logs',
        timestamps: false,
        underscored: true,
        indexes: [
            { fields: ['user_id'] },
            { fields: ['action'] },
            { fields: ['entity_type', 'entity_id'] },
            { fields: ['created_at'] },
        ],
    }
);

export default AuditLog;
