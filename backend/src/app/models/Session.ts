import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface SessionAttributes {
    id: string;
    userId: string;
    refreshToken: string;
    deviceInfo: string | null;
    ipAddress: string | null;
    userAgent: string | null;
    expiresAt: Date;
    isRevoked: boolean;
    lastUsedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface SessionCreationAttributes extends Optional<
    SessionAttributes,
    | 'id'
    | 'deviceInfo'
    | 'ipAddress'
    | 'userAgent'
    | 'isRevoked'
    | 'lastUsedAt'
    | 'createdAt'
    | 'updatedAt'
> {}

export class Session
    extends Model<SessionAttributes, SessionCreationAttributes>
    implements SessionAttributes
{
    declare id: string;
    declare userId: string;
    declare refreshToken: string;
    declare deviceInfo: string | null;
    declare ipAddress: string | null;
    declare userAgent: string | null;
    declare expiresAt: Date;
    declare isRevoked: boolean;
    declare lastUsedAt: Date | null;
    declare createdAt: Date;
    declare updatedAt: Date;

    get isExpired(): boolean {
        return new Date() > this.expiresAt;
    }

    get isValid(): boolean {
        return !this.isRevoked && !this.isExpired;
    }
}

Session.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'user_id',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        refreshToken: {
            type: DataTypes.STRING(500),
            allowNull: false,
            unique: true,
            field: 'refresh_token',
        },
        deviceInfo: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: 'device_info',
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
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'expires_at',
        },
        isRevoked: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_revoked',
        },
        lastUsedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'last_used_at',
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
        tableName: 'sessions',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['user_id'] },
            { fields: ['refresh_token'], unique: true },
            { fields: ['expires_at'] },
            { fields: ['is_revoked'] },
        ],
    }
);

export default Session;
