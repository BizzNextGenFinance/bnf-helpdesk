import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface CategoryMemberAttributes {
    id: string;
    categoryId: string;
    userId: string;
    addedBy: string;
    addedAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

export interface CategoryMemberCreationAttributes extends Optional<
    CategoryMemberAttributes,
    'id' | 'addedAt' | 'createdAt' | 'updatedAt'
> {}

export class CategoryMember
    extends Model<CategoryMemberAttributes, CategoryMemberCreationAttributes>
    implements CategoryMemberAttributes
{
    declare id: string;
    declare categoryId: string;
    declare userId: string;
    declare addedBy: string;
    declare addedAt: Date;
    declare createdAt: Date;
    declare updatedAt: Date;
}

CategoryMember.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        categoryId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'category_id',
            references: {
                model: 'categories',
                key: 'id',
            },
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
        addedBy: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'added_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        addedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
            field: 'added_at',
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
        tableName: 'category_members',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['category_id', 'user_id'], unique: true },
            { fields: ['user_id'] },
        ],
    }
);

export default CategoryMember;
