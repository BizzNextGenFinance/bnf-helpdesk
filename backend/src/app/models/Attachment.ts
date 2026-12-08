import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { UploaderType, AttachmentSourceChannel } from './enums';

export interface AttachmentAttributes {
    id: string;
    caseId: string | null;
    messageId: string | null;
    fileName: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    storageUrl: string;
    s3Bucket: string | null;
    s3Key: string | null;
    sourceChannel: AttachmentSourceChannel;
    uploadedByType: UploaderType;
    uploadedBy: string | null;
    createdAt: Date;
    deletedAt: Date | null;
}

export interface AttachmentCreationAttributes extends Optional<
    AttachmentAttributes,
    'id' | 'caseId' | 'messageId' | 's3Bucket' | 's3Key' | 'uploadedBy' | 'createdAt' | 'deletedAt'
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
    declare s3Bucket: string | null;
    declare s3Key: string | null;
    declare sourceChannel: AttachmentSourceChannel;
    declare uploadedByType: UploaderType;
    declare uploadedBy: string | null;
    declare createdAt: Date;
    declare deletedAt: Date | null;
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
        s3Bucket: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 's3_bucket',
        },
        s3Key: {
            type: DataTypes.STRING(500),
            allowNull: true,
            field: 's3_key',
        },
        sourceChannel: {
            type: DataTypes.STRING(50),
            allowNull: false,
            defaultValue: AttachmentSourceChannel.EMPLOYEE_PORTAL,
            field: 'source_channel',
        },
        uploadedByType: {
            type: DataTypes.STRING(20),
            allowNull: false,
            defaultValue: UploaderType.AGENT,
            field: 'uploaded_by_type',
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
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'deleted_at',
        },
    },
    {
        sequelize,
        tableName: 'attachments',
        timestamps: false,
        underscored: true,
        paranoid: false,
        indexes: [
            { fields: ['case_id'] },
            { fields: ['message_id'] },
            { fields: ['source_channel'] },
            {
                fields: ['case_id'],
                where: { deleted_at: null },
                name: 'idx_attachments_not_deleted',
            },
        ],
    }
);

export default Attachment;
