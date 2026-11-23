import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface HolidayAttributes {
    id: string;
    date: Date;
    name: string;
    isFullDay: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface HolidayCreationAttributes extends Optional<
    HolidayAttributes,
    'id' | 'isFullDay' | 'createdAt' | 'updatedAt'
> {}

export class Holiday
    extends Model<HolidayAttributes, HolidayCreationAttributes>
    implements HolidayAttributes
{
    declare id: string;
    declare date: Date;
    declare name: string;
    declare isFullDay: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
}

Holiday.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        date: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            unique: true,
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        isFullDay: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
            field: 'is_full_day',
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
        tableName: 'holidays',
        timestamps: true,
        underscored: true,
        indexes: [{ fields: ['date'], unique: true }],
    }
);

export default Holiday;
