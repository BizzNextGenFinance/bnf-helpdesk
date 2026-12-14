import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../connections/database';
import { UserRole, UserStatus } from './enums';

export interface UserAttributes {
    id: string;
    employeeId: string;
    email: string;
    passwordHash: string | null;
    firstName: string;
    lastName: string;
    mobile: string | null;
    role: UserRole;
    status: UserStatus;
    avatarUrl: string | null;
    invitationToken: string | null;
    invitationExpiresAt: Date | null;
    lastLoginAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

export interface UserCreationAttributes extends Optional<
    UserAttributes,
    | 'id'
    | 'mobile'
    | 'avatarUrl'
    | 'passwordHash'
    | 'invitationToken'
    | 'invitationExpiresAt'
    | 'lastLoginAt'
    | 'createdAt'
    | 'updatedAt'
    | 'deletedAt'
> {}

export class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
    declare id: string;
    declare employeeId: string;
    declare email: string;
    declare passwordHash: string | null;
    declare firstName: string;
    declare lastName: string;
    declare mobile: string | null;
    declare role: UserRole;
    declare status: UserStatus;
    declare avatarUrl: string | null;
    declare invitationToken: string | null;
    declare invitationExpiresAt: Date | null;
    declare lastLoginAt: Date | null;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date | null;

    get fullName(): string {
        return `${this.firstName} ${this.lastName}`;
    }
}

User.init(
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        employeeId: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
            field: 'employee_id',
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true,
            validate: {
                isEmail: true,
            },
        },
        passwordHash: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: 'password_hash',
        },
        firstName: {
            type: DataTypes.STRING(100),
            allowNull: false,
            field: 'first_name',
        },
        lastName: {
            type: DataTypes.STRING(100),
            allowNull: false,
            field: 'last_name',
        },
        mobile: {
            type: DataTypes.STRING(15),
            allowNull: true,
        },
        role: {
            type: DataTypes.ENUM(...Object.values(UserRole)),
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM(...Object.values(UserStatus)),
            allowNull: false,
            defaultValue: UserStatus.ACTIVE,
        },
        avatarUrl: {
            type: DataTypes.STRING(500),
            allowNull: true,
            field: 'avatar_url',
        },
        invitationToken: {
            type: DataTypes.STRING(255),
            allowNull: true,
            field: 'invitation_token',
        },
        invitationExpiresAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'invitation_expires_at',
        },
        lastLoginAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'last_login_at',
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
        tableName: 'users',
        timestamps: true,
        paranoid: true,
        underscored: true,
        indexes: [
            { fields: ['email'], unique: true, where: { deleted_at: null } },
            { fields: ['employee_id'], unique: true, where: { deleted_at: null } },
            { fields: ['invitation_token'], unique: true, where: { deleted_at: null } },
            { fields: ['role'] },
            { fields: ['status'] },
        ],
    }
);

export default User;
