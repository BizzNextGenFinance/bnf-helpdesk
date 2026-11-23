import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { ChannelType } from './enums';

export interface CustomerSessionAttributes {
    id: string;
    sessionId: string;
    mobile: string;
    channel: ChannelType;
    customerId: string | null;
    customerName: string | null;
    isAuthenticated: boolean;
    otpCode: string | null;
    otpExpiresAt: Date | null;
    otpAttempts: number;
    lastActivityAt: Date;
    expiresAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

export interface CustomerSessionCreationAttributes extends Optional<
    CustomerSessionAttributes,
    | 'id'
    | 'customerId'
    | 'customerName'
    | 'isAuthenticated'
    | 'otpCode'
    | 'otpExpiresAt'
    | 'otpAttempts'
    | 'createdAt'
    | 'updatedAt'
> {}

export class CustomerSession
    extends Model<CustomerSessionAttributes, CustomerSessionCreationAttributes>
    implements CustomerSessionAttributes
{
    declare id: string;
    declare sessionId: string;
    declare mobile: string;
    declare channel: ChannelType;
    declare customerId: string | null;
    declare customerName: string | null;
    declare isAuthenticated: boolean;
    declare otpCode: string | null;
    declare otpExpiresAt: Date | null;
    declare otpAttempts: number;
    declare lastActivityAt: Date;
    declare expiresAt: Date;
    declare createdAt: Date;
    declare updatedAt: Date;
}

CustomerSession.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        sessionId: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
            field: 'session_id',
        },
        mobile: {
            type: DataTypes.STRING(15),
            allowNull: false,
        },
        channel: {
            type: DataTypes.ENUM(...Object.values(ChannelType)),
            allowNull: false,
        },
        customerId: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'customer_id',
        },
        customerName: {
            type: DataTypes.STRING(200),
            allowNull: true,
            field: 'customer_name',
        },
        isAuthenticated: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_authenticated',
        },
        otpCode: {
            type: DataTypes.STRING(10),
            allowNull: true,
            field: 'otp_code',
        },
        otpExpiresAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'otp_expires_at',
        },
        otpAttempts: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: 'otp_attempts',
        },
        lastActivityAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'last_activity_at',
        },
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'expires_at',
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
        tableName: 'customer_sessions',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['session_id'], unique: true },
            { fields: ['mobile'] },
            { fields: ['expires_at'] },
        ],
    }
);

export default CustomerSession;
