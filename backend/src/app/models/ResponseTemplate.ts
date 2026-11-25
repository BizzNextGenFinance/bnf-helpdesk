import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export enum ResponseTemplateType {
    GREETING = 'GREETING',
    ACKNOWLEDGEMENT = 'ACKNOWLEDGEMENT',
    RESOLUTION = 'RESOLUTION',
    FOLLOW_UP = 'FOLLOW_UP',
    ESCALATION = 'ESCALATION',
    GENERAL = 'GENERAL',
}

export interface ResponseTemplateAttributes {
    id: string;
    code: string;
    name: string;
    content: string;
    type: ResponseTemplateType;
    categoryId: string | null;
    tags: string[];
    isActive: boolean;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface ResponseTemplateCreationAttributes extends Optional<
    ResponseTemplateAttributes,
    'id' | 'categoryId' | 'tags' | 'isActive' | 'sortOrder' | 'createdAt' | 'updatedAt'
> {}

export class ResponseTemplate
    extends Model<ResponseTemplateAttributes, ResponseTemplateCreationAttributes>
    implements ResponseTemplateAttributes
{
    declare id: string;
    declare code: string;
    declare name: string;
    declare content: string;
    declare type: ResponseTemplateType;
    declare categoryId: string | null;
    declare tags: string[];
    declare isActive: boolean;
    declare sortOrder: number;
    declare createdAt: Date;
    declare updatedAt: Date;
}

ResponseTemplate.init(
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
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        type: {
            type: DataTypes.ENUM(...Object.values(ResponseTemplateType)),
            allowNull: false,
            defaultValue: ResponseTemplateType.GENERAL,
        },
        categoryId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'category_id',
            references: {
                model: 'categories',
                key: 'id',
            },
        },
        tags: {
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
        sortOrder: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: 'sort_order',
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
        tableName: 'response_templates',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['code'], unique: true },
            { fields: ['type'] },
            { fields: ['is_active'] },
            { fields: ['category_id'] },
            { fields: ['sort_order'] },
        ],
    }
);

export default ResponseTemplate;
