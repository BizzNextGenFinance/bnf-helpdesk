import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';

export interface CustomerAttributes {
    id: string;
    mobile: string;
    name: string;
    email: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface CustomerCreationAttributes extends Optional<
    CustomerAttributes,
    'id' | 'email' | 'createdAt' | 'updatedAt'
> {}

export class Customer
    extends Model<CustomerAttributes, CustomerCreationAttributes>
    implements CustomerAttributes
{
    declare id: string;
    declare mobile: string;
    declare name: string;
    declare email: string | null;
    declare createdAt: Date;
    declare updatedAt: Date;
}

Customer.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        mobile: {
            type: DataTypes.STRING(15),
            allowNull: false,
            unique: true,
        },
        name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: true,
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
        tableName: 'customers',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['mobile'], unique: true },
        ],
    }
);

export default Customer;
