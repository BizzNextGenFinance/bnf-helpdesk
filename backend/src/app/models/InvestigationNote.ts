import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { InvestigationFindingType } from './enums';

/**
 * InvestigationNote Model
 *
 * Records structured investigation findings for cases.
 * Supports audit trail, regulatory reporting, and case reopening scenarios.
 *
 * Example: For a double EMI deduction complaint:
 * - ROOT_CAUSE: "Bank returned NACH on 5th, re-presented on 7th, both got debited due to reconciliation delay"
 * - EVIDENCE: ["TXN123", "TXN456", "Bank statement screenshot"]
 * - ACTION_TAKEN: "Refund initiated for TXN456, amount Rs. 15,000"
 * - APPROVAL: "Approved by Supervisor Rahul for refund processing"
 */

export interface InvestigationNoteAttributes {
    id: string;
    caseId: string;
    findingType: InvestigationFindingType;
    title: string;
    content: string;
    evidenceLinks: string[] | null; // Transaction IDs, file URLs, reference numbers
    relatedAmount: number | null;   // If investigation involves money (refund, charge, etc.)
    relatedTransactionIds: string[] | null; // Specific transaction references
    internalTeam: string | null;    // Which internal team was involved
    approvedBy: string | null;      // User ID who approved (for APPROVAL type)
    approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | null;
    createdBy: string;
    updatedBy: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface InvestigationNoteCreationAttributes extends Optional<
    InvestigationNoteAttributes,
    | 'id'
    | 'title'
    | 'evidenceLinks'
    | 'relatedAmount'
    | 'relatedTransactionIds'
    | 'internalTeam'
    | 'approvedBy'
    | 'approvalStatus'
    | 'updatedBy'
    | 'createdAt'
    | 'updatedAt'
> {}

export class InvestigationNote
    extends Model<InvestigationNoteAttributes, InvestigationNoteCreationAttributes>
    implements InvestigationNoteAttributes
{
    declare id: string;
    declare caseId: string;
    declare findingType: InvestigationFindingType;
    declare title: string;
    declare content: string;
    declare evidenceLinks: string[] | null;
    declare relatedAmount: number | null;
    declare relatedTransactionIds: string[] | null;
    declare internalTeam: string | null;
    declare approvedBy: string | null;
    declare approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | null;
    declare createdBy: string;
    declare updatedBy: string | null;
    declare createdAt: Date;
    declare updatedAt: Date;
}

InvestigationNote.init(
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
        findingType: {
            type: DataTypes.ENUM(...Object.values(InvestigationFindingType)),
            allowNull: false,
            field: 'finding_type',
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false,
            defaultValue: '',
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        evidenceLinks: {
            type: DataTypes.JSONB,
            allowNull: true,
            field: 'evidence_links',
            defaultValue: null,
        },
        relatedAmount: {
            type: DataTypes.DECIMAL(15, 2),
            allowNull: true,
            field: 'related_amount',
        },
        relatedTransactionIds: {
            type: DataTypes.JSONB,
            allowNull: true,
            field: 'related_transaction_ids',
            defaultValue: null,
        },
        internalTeam: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'internal_team',
        },
        approvedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'approved_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        approvalStatus: {
            type: DataTypes.ENUM('PENDING', 'APPROVED', 'REJECTED'),
            allowNull: true,
            field: 'approval_status',
        },
        createdBy: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'created_by',
            references: {
                model: 'users',
                key: 'id',
            },
        },
        updatedBy: {
            type: DataTypes.UUID,
            allowNull: true,
            field: 'updated_by',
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
        updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
            field: 'updated_at',
        },
    },
    {
        sequelize,
        tableName: 'investigation_notes',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['case_id'] },
            { fields: ['finding_type'] },
            { fields: ['created_by'] },
            { fields: ['approved_by'] },
            { fields: ['approval_status'] },
            { fields: ['created_at'] },
            { fields: ['case_id', 'finding_type'] },
        ],
    }
);

export default InvestigationNote;
