import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface PasswordResetTokenAttributes {
    id: string;
    userId: string;
    token: string;
    expiresAt: Date;
    usedAt: Date | null;
    createdAt: Date;
}

export interface PasswordResetTokenCreationAttributes extends Optional<
    PasswordResetTokenAttributes,
    'id' | 'usedAt' | 'createdAt'
> {}

export class PasswordResetToken
    extends Model<PasswordResetTokenAttributes, PasswordResetTokenCreationAttributes>
    implements PasswordResetTokenAttributes
{
    declare id: string;
    declare userId: string;
    declare token: string;
    declare expiresAt: Date;
    declare usedAt: Date | null;
    declare createdAt: Date;

    get isExpired(): boolean {
        return new Date() > this.expiresAt;
    }

    get isUsed(): boolean {
        return this.usedAt !== null;
    }

    get isValid(): boolean {
        return !this.isExpired && !this.isUsed;
    }
}

PasswordResetToken.init(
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
        token: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true,
        },
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'expires_at',
        },
        usedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'used_at',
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
        tableName: 'password_reset_tokens',
        timestamps: false,
        underscored: true,
        indexes: [
            { fields: ['user_id'] },
            { fields: ['token'], unique: true },
            { fields: ['expires_at'] },
        ],
    }
);

export default PasswordResetToken;
