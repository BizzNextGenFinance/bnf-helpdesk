import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface AttachmentAttributes {
    id: string;
    caseId: string | null;
    messageId: string | null;
    fileName: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    storageUrl: string;
    uploadedBy: string | null;
    createdAt: Date;
}

export interface AttachmentCreationAttributes extends Optional<
    AttachmentAttributes,
    'id' | 'caseId' | 'messageId' | 'uploadedBy' | 'createdAt'
> {}

export class Attachment
    extends Model<AttachmentAttributes, AttachmentCreationAttributes>
    implements AttachmentAttributes
{
    declare id: string;
    declare caseId: string | null;
    declare messageId: string | null;
    declare fileName: string;
    declare originalName: string;
    declare mimeType: string;
    declare sizeBytes: number;
    declare storageUrl: string;
    declare uploadedBy: string | null;
    declare createdAt: Date;
}

Attachment.init(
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
        messageId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'message_id',
            references: {
                model: 'messages',
                key: 'id',
            },
        },
        fileName: {
            type: DataTypes.STRING(255),
            allowNull: false,
            field: 'file_name',
        },
        originalName: {
            type: DataTypes.STRING(255),
            allowNull: false,
            field: 'original_name',
        },
        mimeType: {
            type: DataTypes.STRING(100),
            allowNull: false,
            field: 'mime_type',
        },
        sizeBytes: {
            type: DataTypes.INTEGER,
            allowNull: false,
            field: 'size_bytes',
        },
        storageUrl: {
            type: DataTypes.STRING(500),
            allowNull: false,
            field: 'storage_url',
        },
        uploadedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'uploaded_by',
            references: {
                model: 'users',
                key: 'id',
            },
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
        tableName: 'attachments',
        timestamps: false,
        underscored: true,
        indexes: [{ fields: ['case_id'] }, { fields: ['message_id'] }],
    }
);

export default Attachment;
