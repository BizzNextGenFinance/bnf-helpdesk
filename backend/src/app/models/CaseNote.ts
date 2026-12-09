import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface CaseNoteAttributes {
    id: string;
    caseId: string;
    content: string;
    isInternal: boolean;
    createdBy: string | null;
    createdAt: Date;
}

export interface CaseNoteCreationAttributes extends Optional<
    CaseNoteAttributes,
    'id' | 'isInternal' | 'createdAt' | 'createdBy'
> {}

export class CaseNote
    extends Model<CaseNoteAttributes, CaseNoteCreationAttributes>
    implements CaseNoteAttributes
{
    declare id: string;
    declare caseId: string;
    declare content: string;
    declare isInternal: boolean;
    declare createdBy: string | null;
    declare createdAt: Date;
}

CaseNote.init(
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
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        isInternal: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
            field: 'is_internal',
        },
        createdBy: {
            type: DataTypes.UUID,
            allowNull: true, // Allow null for system-generated notes
            field: 'created_by',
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
    },
    {
        sequelize,
        tableName: 'case_notes',
        timestamps: false,
        underscored: true,
        indexes: [
            { fields: ['case_id'] },
            { fields: ['created_by'] },
            { fields: ['is_internal'] },
            { fields: ['created_at'] },
        ],
    }
);

export default CaseNote;
