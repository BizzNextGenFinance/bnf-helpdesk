import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface QueueAttributes {
    id: string;
    code: string;
    name: string;
    description: string | null;
    isGroQueue: boolean;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

export interface QueueCreationAttributes extends Optional<
    QueueAttributes,
    'id' | 'description' | 'isGroQueue' | 'isActive' | 'createdAt' | 'updatedAt' | 'deletedAt'
> {}

export class Queue
    extends Model<QueueAttributes, QueueCreationAttributes>
    implements QueueAttributes
{
    declare id: string;
    declare code: string;
    declare name: string;
    declare description: string | null;
    declare isGroQueue: boolean;
    declare isActive: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date | null;
}

Queue.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        code: {
            type: DataTypes.STRING(20),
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
        isGroQueue: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'is_gro_queue',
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
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'deleted_at',
        },
    },
    {
        sequelize,
        tableName: 'queues',
        timestamps: true,
        paranoid: true,
        underscored: true,
        indexes: [
            { fields: ['code'], unique: true, where: { deleted_at: null } },
            { fields: ['is_gro_queue'] },
            { fields: ['is_active'] },
        ],
    }
);

export default Queue;
