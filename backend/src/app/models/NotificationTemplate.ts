import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { NotificationChannel } from './enums';

export interface NotificationTemplateAttributes {
    id: string;
    code: string;
    name: string;
    channel: NotificationChannel;
    subject: string | null;
    bodyTemplate: string;
    variables: string[];
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface NotificationTemplateCreationAttributes extends Optional<
    NotificationTemplateAttributes,
    'id' | 'subject' | 'variables' | 'isActive' | 'createdAt' | 'updatedAt'
> {}

export class NotificationTemplate
    extends Model<NotificationTemplateAttributes, NotificationTemplateCreationAttributes>
    implements NotificationTemplateAttributes
{
    declare id: string;
    declare code: string;
    declare name: string;
    declare channel: NotificationChannel;
    declare subject: string | null;
    declare bodyTemplate: string;
    declare variables: string[];
    declare isActive: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
}

NotificationTemplate.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        channel: {
            type: DataTypes.ENUM(...Object.values(NotificationChannel)),
            allowNull: false,
        },
        subject: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        bodyTemplate: {
            type: DataTypes.TEXT,
            allowNull: false,
            field: 'body_template',
        },
        variables: {
            type: DataTypes.ARRAY(DataTypes.STRING),
            allowNull: false,
            defaultValue: [],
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
        tableName: 'notification_templates',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['code'], unique: true },
            { fields: ['channel'] },
            { fields: ['is_active'] },
        ],
    }
);

export default NotificationTemplate;
