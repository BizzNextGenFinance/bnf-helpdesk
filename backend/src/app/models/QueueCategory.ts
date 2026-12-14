import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface QueueCategoryAttributes {
    id: string;
    queueId: string;
    categoryId: string;
    createdAt: Date;
}

export interface QueueCategoryCreationAttributes extends Optional<
    QueueCategoryAttributes,
    'id' | 'createdAt'
> {}

export class QueueCategory
    extends Model<QueueCategoryAttributes, QueueCategoryCreationAttributes>
    implements QueueCategoryAttributes
{
    declare id: string;
    declare queueId: string;
    declare categoryId: string;
    declare createdAt: Date;
}

QueueCategory.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        queueId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'queue_id',
            references: { model: 'queues', key: 'id' },
        },
        categoryId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'category_id',
            references: { model: 'categories', key: 'id' },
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
        tableName: 'queue_categories',
        timestamps: false,
        underscored: true,
        indexes: [
            { fields: ['queue_id', 'category_id'], unique: true },
            { fields: ['category_id'] },
        ],
    }
);

export default QueueCategory;
