import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { ChannelType, ConversationResolutionType } from './enums';

export interface ConversationAttributes {
    id: string;
    caseId: string | null;
    sessionId: string;
    channel: ChannelType;
    customerId: string | null;
    customerMobile: string;
    customerName: string | null;
    isAuthenticated: boolean;
    authenticatedAt: Date | null;
    isAiHandling: boolean;
    aiHandoverAt: Date | null;
    handoverReason: string | null;
    handledBy: string | null;
    isActive: boolean;
    endedAt: Date | null;
    lastMessageAt: Date | null;
    resolutionType: ConversationResolutionType;
    resolvedAt: Date | null;
    aiMessagesCount: number;
    agentMessagesCount: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface ConversationCreationAttributes extends Optional<
    ConversationAttributes,
    | 'id'
    | 'caseId'
    | 'customerId'
    | 'customerName'
    | 'isAuthenticated'
    | 'authenticatedAt'
    | 'isAiHandling'
    | 'aiHandoverAt'
    | 'handoverReason'
    | 'handledBy'
    | 'isActive'
    | 'endedAt'
    | 'lastMessageAt'
    | 'resolutionType'
    | 'resolvedAt'
    | 'aiMessagesCount'
    | 'agentMessagesCount'
    | 'createdAt'
    | 'updatedAt'
> {}

export class Conversation
    extends Model<ConversationAttributes, ConversationCreationAttributes>
    implements ConversationAttributes
{
    declare id: string;
    declare caseId: string | null;
    declare sessionId: string;
    declare channel: ChannelType;
    declare customerId: string | null;
    declare customerMobile: string;
    declare customerName: string | null;
    declare isAuthenticated: boolean;
    declare authenticatedAt: Date | null;
    declare isAiHandling: boolean;
    declare aiHandoverAt: Date | null;
    declare handoverReason: string | null;
    declare handledBy: string | null;
    declare isActive: boolean;
    declare endedAt: Date | null;
    declare lastMessageAt: Date | null;
    declare resolutionType: ConversationResolutionType;
    declare resolvedAt: Date | null;
    declare aiMessagesCount: number;
    declare agentMessagesCount: number;
    declare createdAt: Date;
    declare updatedAt: Date;
}

Conversation.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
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
        sessionId: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
            field: 'session_id',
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
        customerMobile: {
            type: DataTypes.STRING(15),
            allowNull: false,
            field: 'customer_mobile',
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
        authenticatedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'authenticated_at',
        },
        isAiHandling: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
            field: 'is_ai_handling',
        },
        aiHandoverAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'ai_handover_at',
        },
        handoverReason: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'handover_reason',
        },
        handledBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'handled_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
            field: 'is_active',
        },
        endedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'ended_at',
        },
        lastMessageAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'last_message_at',
        },
        resolutionType: {
            type: DataTypes.ENUM(...Object.values(ConversationResolutionType)),
            allowNull: false,
            defaultValue: ConversationResolutionType.ONGOING,
            field: 'resolution_type',
        },
        resolvedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'resolved_at',
        },
        aiMessagesCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: 'ai_messages_count',
        },
        agentMessagesCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: 'agent_messages_count',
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
        tableName: 'conversations',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['session_id'], unique: true },
            { fields: ['case_id'] },
            { fields: ['customer_mobile'] },
            { fields: ['is_active'] },
            { fields: ['handled_by'] },
        ],
    }
);

export default Conversation;
