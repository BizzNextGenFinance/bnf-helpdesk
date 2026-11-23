import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { NotificationPriority } from './enums';

export interface InAppNotificationAttributes {
    id: string;
    userId: string;
    type: string;
    title: string;
    message: string;
    priority: NotificationPriority;
    caseId: string | null;
    linkUrl: string | null;
    isRead: boolean;
    readAt: Date | null;
    createdAt: Date;
}

export interface InAppNotificationCreationAttributes extends Optional<
    InAppNotificationAttributes,
    'id' | 'priority' | 'caseId' | 'linkUrl' | 'isRead' | 'readAt' | 'createdAt'
> {}

export class InAppNotification
    extends Model<InAppNotificationAttributes, InAppNotificationCreationAttributes>
    implements InAppNotificationAttributes
{
    declare id: string;
    declare userId: string;
    declare type: string;
    declare title: string;
    declare message: string;
    declare priority: NotificationPriority;
    declare caseId: string | null;
    declare linkUrl: string | null;
    declare isRead: boolean;
    declare readAt: Date | null;
    declare createdAt: Date;
}

InAppNotification.init(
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
        type: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        priority: {
            type: DataTypes.ENUM(...Object.values(NotificationPriority)),
            allowNull: false,
            defaultValue: NotificationPriority.MEDIUM,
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
        linkUrl: {
            type: DataTypes.STRING(500),
            allowNull: true,
            field: 'link_url',
        },
        isRead: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_read',
        },
        readAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'read_at',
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
        tableName: 'in_app_notifications',
        timestamps: false,
        underscored: true,
        indexes: [
            { fields: ['user_id'] },
            { fields: ['is_read'] },
            { fields: ['user_id', 'is_read'] },
            { fields: ['created_at'] },
        ],
    }
);

export default InAppNotification;
