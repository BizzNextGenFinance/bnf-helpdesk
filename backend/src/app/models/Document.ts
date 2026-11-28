import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export enum DocumentStatus {
    PENDING = 'PENDING',
    PROCESSING = 'PROCESSING',
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED',
}

export enum DocumentFileType {
    PDF = 'pdf',
    DOCX = 'docx',
}

export enum DocumentCategory {
    FAQ = 'FAQ',
    POLICY = 'Policy',
    PRODUCT = 'Product',
    PROCESS = 'Process',
}

export interface DocumentAttributes {
    id: string;
    title: string;
    originalFilename: string;
    s3Key: string;
    fileType: DocumentFileType;
    fileSize: number;
    category: DocumentCategory | null;
    tags: string[];
    status: DocumentStatus;
    errorMessage: string | null;
    chunkCount: number | null;
    uploadedBy: string;
    createdAt: Date;
    updatedAt: Date;
    processedAt: Date | null;
}

export interface DocumentCreationAttributes
    extends Optional<
        DocumentAttributes,
        | 'id'
        | 'category'
        | 'tags'
        | 'status'
        | 'errorMessage'
        | 'chunkCount'
        | 'createdAt'
        | 'updatedAt'
        | 'processedAt'
    > {}

export class Document
    extends Model<DocumentAttributes, DocumentCreationAttributes>
    implements DocumentAttributes
{
    declare id: string;
    declare title: string;
    declare originalFilename: string;
    declare s3Key: string;
    declare fileType: DocumentFileType;
    declare fileSize: number;
    declare category: DocumentCategory | null;
    declare tags: string[];
    declare status: DocumentStatus;
    declare errorMessage: string | null;
    declare chunkCount: number | null;
    declare uploadedBy: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare processedAt: Date | null;
}

Document.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        originalFilename: {
            type: DataTypes.STRING(255),
            allowNull: false,
            field: 'original_filename',
        },
        s3Key: {
            type: DataTypes.STRING(500),
            allowNull: false,
            unique: true,
            field: 's3_key',
        },
        fileType: {
            type: DataTypes.ENUM(...Object.values(DocumentFileType)),
            allowNull: false,
            field: 'file_type',
        },
        fileSize: {
            type: DataTypes.INTEGER,
            allowNull: false,
            field: 'file_size',
        },
        category: {
            type: DataTypes.ENUM(...Object.values(DocumentCategory)),
            allowNull: true,
        },
        tags: {
            type: DataTypes.ARRAY(DataTypes.TEXT),
            defaultValue: [],
        },
        status: {
            type: DataTypes.ENUM(...Object.values(DocumentStatus)),
            defaultValue: DocumentStatus.PENDING,
        },
        errorMessage: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'error_message',
        },
        chunkCount: {
            type: DataTypes.INTEGER,
            allowNull: true,
            field: 'chunk_count',
        },
        uploadedBy: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'uploaded_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'created_at',
        },
        updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'updated_at',
        },
        processedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'processed_at',
        },
    },
    {
        sequelize,
        tableName: 'documents',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['status'], name: 'idx_documents_status' },
            { fields: ['category'], name: 'idx_documents_category' },
            { fields: ['uploaded_by'], name: 'idx_documents_uploaded_by' },
        ],
        scopes: {
            active: {
                where: {
                    status: [DocumentStatus.COMPLETED],
                },
            },
            pending: {
                where: {
                    status: DocumentStatus.PENDING,
                },
            },
            failed: {
                where: {
                    status: DocumentStatus.FAILED,
                },
            },
        },
    }
);

export default Document;
