import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export enum AgentPresenceStatus {
    AVAILABLE = 'AVAILABLE',
    BUSY = 'BUSY',
    AWAY = 'AWAY',
    OFFLINE = 'OFFLINE',
}

export interface AgentPresenceAttributes {
    id: string;
    userId: string;
    status: AgentPresenceStatus;
    socketId: string | null;
    activeCaseCount: number;
    lastHeartbeat: Date;
    connectedAt: Date | null;
    disconnectedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface AgentPresenceCreationAttributes extends Optional<
    AgentPresenceAttributes,
    | 'id'
    | 'socketId'
    | 'activeCaseCount'
    | 'connectedAt'
    | 'disconnectedAt'
    | 'createdAt'
    | 'updatedAt'
> {}

export class AgentPresence
    extends Model<AgentPresenceAttributes, AgentPresenceCreationAttributes>
    implements AgentPresenceAttributes
{
    declare id: string;
    declare userId: string;
    declare status: AgentPresenceStatus;
    declare socketId: string | null;
    declare activeCaseCount: number;
    declare lastHeartbeat: Date;
    declare connectedAt: Date | null;
    declare disconnectedAt: Date | null;
    declare createdAt: Date;
    declare updatedAt: Date;

    get isOnline(): boolean {
        return this.socketId !== null && this.status !== AgentPresenceStatus.OFFLINE;
    }
}

AgentPresence.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            unique: true,
            field: 'user_id',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        status: {
            type: DataTypes.ENUM(...Object.values(AgentPresenceStatus)),
            allowNull: false,
            defaultValue: AgentPresenceStatus.OFFLINE,
        },
        socketId: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'socket_id',
        },
        activeCaseCount: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: 'active_case_count',
        },
        lastHeartbeat: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
            field: 'last_heartbeat',
        },
        connectedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'connected_at',
        },
        disconnectedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'disconnected_at',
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
        tableName: 'agent_presence',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['user_id'], unique: true },
            { fields: ['status'] },
            { fields: ['socket_id'] },
            { fields: ['last_heartbeat'] },
        ],
    }
);

export default AgentPresence;
