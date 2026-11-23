import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface QueueMemberAttributes {
    id: string;
    queueId: string;
    userId: string;
    addedBy: string;
    addedAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

export interface QueueMemberCreationAttributes extends Optional<
    QueueMemberAttributes,
    'id' | 'addedAt' | 'createdAt' | 'updatedAt'
> {}

export class QueueMember
    extends Model<QueueMemberAttributes, QueueMemberCreationAttributes>
    implements QueueMemberAttributes
{
    declare id: string;
    declare queueId: string;
    declare userId: string;
    declare addedBy: string;
    declare addedAt: Date;
    declare createdAt: Date;
    declare updatedAt: Date;
}

QueueMember.init(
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
            references: {
                model: 'queues',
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
        tableName: 'queue_members',
        timestamps: true,
        underscored: true,
        indexes: [{ fields: ['queue_id', 'user_id'], unique: true }, { fields: ['user_id'] }],
    }
);

export default QueueMember;
