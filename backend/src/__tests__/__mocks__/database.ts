export const sequelize = {
    define: jest.fn(() => ({
        init: jest.fn(),
        belongsTo: jest.fn(),
        hasMany: jest.fn(),
        hasOne: jest.fn(),
        belongsToMany: jest.fn(),
    })),
    transaction: jest.fn(() =>
        Promise.resolve({
            commit: jest.fn(),
            rollback: jest.fn(),
        })
    ),
    authenticate: jest.fn(),
    sync: jest.fn(),
    close: jest.fn(),
};

export const connectDatabase = jest.fn();
export const disconnectDatabase = jest.fn();
