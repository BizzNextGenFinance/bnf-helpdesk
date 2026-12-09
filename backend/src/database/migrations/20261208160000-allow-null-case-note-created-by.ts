import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
    await queryInterface.changeColumn('case_notes', 'created_by', {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
            model: 'users',
            key: 'id',
        },
    });
}

export async function down(queryInterface: QueryInterface): Promise<void> {
    await queryInterface.changeColumn('case_notes', 'created_by', {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id',
        },
    });
}
