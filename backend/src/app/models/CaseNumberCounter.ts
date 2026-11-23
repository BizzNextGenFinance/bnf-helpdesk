import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface CaseNumberCounterAttributes {
    id: string;
    year: number;
    lastNumber: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface CaseNumberCounterCreationAttributes extends Optional<
    CaseNumberCounterAttributes,
    'id' | 'lastNumber' | 'createdAt' | 'updatedAt'
> {}

export class CaseNumberCounter
    extends Model<CaseNumberCounterAttributes, CaseNumberCounterCreationAttributes>
    implements CaseNumberCounterAttributes
{
    declare id: string;
    declare year: number;
    declare lastNumber: number;
    declare createdAt: Date;
    declare updatedAt: Date;
}

CaseNumberCounter.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        year: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true,
        },
        lastNumber: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
            field: 'last_number',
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
        tableName: 'case_number_counters',
        timestamps: true,
        underscored: true,
        indexes: [{ fields: ['year'], unique: true }],
    }
);

export default CaseNumberCounter;
