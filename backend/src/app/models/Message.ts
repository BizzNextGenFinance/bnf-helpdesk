import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { SenderType, MessageType } from './enums';

export interface MessageMetadata {
    sources?: string[];
    confidence?: number;
    intent?: string;
    toolsCalled?: string[];
}

export interface MessageAttributes {
    id: string;
    conversationId: string;
    senderType: SenderType;
    senderId: string | null;
    messageType: MessageType;
    content: string;
    mediaUrl: string | null;
    mediaMimeType: string | null;
    mediaSizeBytes: number | null;
    templateId: string | null;
    templateData: Record<string, unknown> | null;
    metadata: MessageMetadata | null;
    isInternalNote: boolean;
    isDelivered: boolean | null;
    deliveredAt: Date | null;
    isRead: boolean | null;
    readAt: Date | null;
    externalId: string | null;
    createdAt: Date;
}

export interface MessageCreationAttributes extends Optional<
    MessageAttributes,
    | 'id'
    | 'senderId'
    | 'messageType'
    | 'mediaUrl'
    | 'mediaMimeType'
    | 'mediaSizeBytes'
    | 'templateId'
    | 'templateData'
    | 'metadata'
    | 'isInternalNote'
    | 'isDelivered'
    | 'deliveredAt'
    | 'isRead'
    | 'readAt'
    | 'externalId'
    | 'createdAt'
> {}

export class Message
    extends Model<MessageAttributes, MessageCreationAttributes>
    implements MessageAttributes
{
    declare id: string;
    declare conversationId: string;
    declare senderType: SenderType;
    declare senderId: string | null;
    declare messageType: MessageType;
    declare content: string;
    declare mediaUrl: string | null;
    declare mediaMimeType: string | null;
    declare mediaSizeBytes: number | null;
    declare templateId: string | null;
    declare templateData: Record<string, unknown> | null;
    declare metadata: MessageMetadata | null;
    declare isInternalNote: boolean;
    declare isDelivered: boolean | null;
    declare deliveredAt: Date | null;
    declare isRead: boolean | null;
    declare readAt: Date | null;
    declare externalId: string | null;
    declare createdAt: Date;
}

Message.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        conversationId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'conversation_id',
            references: {
                model: 'conversations',
                key: 'id',
            },
        },
        senderType: {
            type: DataTypes.ENUM(...Object.values(SenderType)),
            allowNull: false,
            field: 'sender_type',
        },
        senderId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'sender_id',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        messageType: {
            type: DataTypes.ENUM(...Object.values(MessageType)),
            allowNull: false,
            defaultValue: MessageType.TEXT,
            field: 'message_type',
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        mediaUrl: {
            type: DataTypes.STRING(500),
            allowNull: true,
            field: 'media_url',
        },
        mediaMimeType: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'media_mime_type',
        },
        mediaSizeBytes: {
            type: DataTypes.INTEGER,
            allowNull: true,
            field: 'media_size_bytes',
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
        templateData: {
            type: DataTypes.JSONB,
            allowNull: true,
            field: 'template_data',
        },
        metadata: {
            type: DataTypes.JSONB,
            allowNull: true,
            defaultValue: null,
        },
        isInternalNote: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_internal_note',
        },
        isDelivered: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
            field: 'is_delivered',
        },
        deliveredAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'delivered_at',
        },
        isRead: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
            field: 'is_read',
        },
        readAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'read_at',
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
    },
    {
        sequelize,
        tableName: 'messages',
        timestamps: false,
        underscored: true,
        indexes: [
            { fields: ['conversation_id'] },
            { fields: ['sender_type'] },
            { fields: ['is_internal_note'] },
            { fields: ['created_at'] },
            { fields: ['conversation_id', 'created_at'] },
        ],
    }
);

export default Message;
