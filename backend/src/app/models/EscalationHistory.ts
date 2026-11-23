import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { EscalationType, EscalationTrigger } from './enums';

export interface EscalationHistoryAttributes {
    id: string;
    caseId: string;
    escalationType: EscalationType;
    trigger: EscalationTrigger;
    fromUserId: string | null;
    toUserId: string;
    reasonCode: string | null;
    reasonText: string | null;
    guidance: string | null;
    acknowledgedAt: Date | null;
    createdAt: Date;
}

export interface EscalationHistoryCreationAttributes extends Optional<
    EscalationHistoryAttributes,
    'id' | 'fromUserId' | 'reasonCode' | 'reasonText' | 'guidance' | 'acknowledgedAt' | 'createdAt'
> {}

export class EscalationHistory
    extends Model<EscalationHistoryAttributes, EscalationHistoryCreationAttributes>
    implements EscalationHistoryAttributes
{
    declare id: string;
    declare caseId: string;
    declare escalationType: EscalationType;
    declare trigger: EscalationTrigger;
    declare fromUserId: string | null;
    declare toUserId: string;
    declare reasonCode: string | null;
    declare reasonText: string | null;
    declare guidance: string | null;
    declare acknowledgedAt: Date | null;
    declare createdAt: Date;
}

EscalationHistory.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        caseId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'case_id',
            references: {
                model: 'cases',
                key: 'id',
            },
        },
        escalationType: {
            type: DataTypes.ENUM(...Object.values(EscalationType)),
            allowNull: false,
            field: 'escalation_type',
        },
        trigger: {
            type: DataTypes.ENUM(...Object.values(EscalationTrigger)),
            allowNull: false,
        },
        fromUserId: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'from_user_id',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        toUserId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'to_user_id',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        reasonCode: {
            type: DataTypes.STRING(50),
            allowNull: true,
            field: 'reason_code',
        },
        reasonText: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'reason_text',
        },
        guidance: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        acknowledgedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'acknowledged_at',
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
        tableName: 'escalation_history',
        timestamps: false,
        underscored: true,
        indexes: [
            { fields: ['case_id'] },
            { fields: ['to_user_id'] },
            { fields: ['escalation_type'] },
            { fields: ['created_at'] },
        ],
    }
);

export default EscalationHistory;
