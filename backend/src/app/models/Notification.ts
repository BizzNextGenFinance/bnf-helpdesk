import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { NotificationChannel, NotificationStatus } from './enums';

export interface NotificationAttributes {
    id: string;
    channel: NotificationChannel;
    recipientType: 'CUSTOMER' | 'STAFF';
    recipientId: string;
    recipientEmail: string | null;
    recipientMobile: string | null;
    templateId: string | null;
    subject: string | null;
    body: string;
    caseId: string | null;
    status: NotificationStatus;
    sentAt: Date | null;
    deliveredAt: Date | null;
    failedAt: Date | null;
    failureReason: string | null;
    attempts: number;
    externalId: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface NotificationCreationAttributes extends Optional<
    NotificationAttributes,
    | 'id'
    | 'recipientEmail'
    | 'recipientMobile'
    | 'templateId'
    | 'subject'
    | 'caseId'
    | 'status'
    | 'sentAt'
    | 'deliveredAt'
    | 'failedAt'
    | 'failureReason'
    | 'attempts'
    | 'externalId'
    | 'createdAt'
    | 'updatedAt'
> {}

export class Notification
    extends Model<NotificationAttributes, NotificationCreationAttributes>
    implements NotificationAttributes
{
    declare id: string;
    declare channel: NotificationChannel;
    declare recipientType: 'CUSTOMER' | 'STAFF';
    declare recipientId: string;
    declare recipientEmail: string | null;
    declare recipientMobile: string | null;
    declare templateId: string | null;
    declare subject: string | null;
    declare body: string;
    declare caseId: string | null;
    declare status: NotificationStatus;
    declare sentAt: Date | null;
    declare deliveredAt: Date | null;
    declare failedAt: Date | null;
    declare failureReason: string | null;
    declare attempts: number;
    declare externalId: string | null;
    declare createdAt: Date;
    declare updatedAt: Date;
}

Notification.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        channel: {
            type: DataTypes.ENUM(...Object.values(NotificationChannel)),
            allowNull: false,
        },
        recipientType: {
            type: DataTypes.ENUM('CUSTOMER', 'STAFF'),
            allowNull: false,
            field: 'recipient_type',
        },
        recipientId: {
            type: DataTypes.STRING(50),
            allowNull: false,
            field: 'recipient_id',
        },
        recipientEmail: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: 'recipient_email',
        },
        recipientMobile: {
            type: DataTypes.STRING(15),
            allowNull: true,
            field: 'recipient_mobile',
        },
        templateId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'template_id',
            references: {
                model: 'notification_templates',
                key: 'id',
            },
        },
        subject: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        body: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        caseId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'case_id',
            references: {
                model: 'cases',
                key: 'id',
            },
        },
        status: {
            type: DataTypes.ENUM(...Object.values(NotificationStatus)),
            allowNull: false,
            defaultValue: NotificationStatus.PENDING,
        },
        sentAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'sent_at',
        },
        deliveredAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'delivered_at',
        },
        failedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'failed_at',
        },
        failureReason: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'failure_reason',
        },
        attempts: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        externalId: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'external_id',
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
        tableName: 'notifications',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['status'] },
            { fields: ['channel'] },
            { fields: ['case_id'] },
            { fields: ['recipient_id'] },
            { fields: ['created_at'] },
        ],
    }
);

export default Notification;
