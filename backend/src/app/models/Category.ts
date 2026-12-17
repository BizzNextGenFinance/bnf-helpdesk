import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface CategoryAttributes {
    id: string;
    code: string;
    name: string;
    description: string | null;
    parentId: string | null;
    defaultQueueId: string | null;
    isSensitive: boolean;
    requiresLoan: boolean;
    isActive: boolean;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

export interface CategoryCreationAttributes extends Optional<
    CategoryAttributes,
    | 'id'
    | 'description'
    | 'parentId'
    | 'defaultQueueId'
    | 'isSensitive'
    | 'requiresLoan'
    | 'isActive'
    | 'sortOrder'
    | 'createdAt'
    | 'updatedAt'
    | 'deletedAt'
> {}

export class Category
    extends Model<CategoryAttributes, CategoryCreationAttributes>
    implements CategoryAttributes
{
    declare id: string;
    declare code: string;
    declare name: string;
    declare description: string | null;
    declare parentId: string | null;
    declare defaultQueueId: string | null;
    declare isSensitive: boolean;
    declare requiresLoan: boolean;
    declare isActive: boolean;
    declare sortOrder: number;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date | null;
}

Category.init(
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
        description: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        parentId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'parent_id',
            references: {
                model: 'categories',
                key: 'id',
            },
        },
        defaultQueueId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'default_queue_id',
            references: {
                model: 'queues',
                key: 'id',
            },
        },
        isSensitive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_sensitive',
        },
        requiresLoan: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
            field: 'requires_loan',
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
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'deleted_at',
        },
    },
    {
        sequelize,
        tableName: 'categories',
        timestamps: true,
        paranoid: true,
        underscored: true,
        indexes: [
            { fields: ['code'], unique: true, where: { deleted_at: null } },
            { fields: ['parent_id'] },
            { fields: ['is_active'] },
            { fields: ['is_sensitive'] },
        ],
    }
);

export default Category;
