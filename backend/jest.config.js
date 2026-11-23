/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    roots: ['<rootDir>/src'],
    testMatch: ['**/__tests__/**/*.test.ts'],
    moduleFileExtensions: ['ts', 'js', 'json'],
    collectCoverageFrom: [
        'src/**/*.ts',
        '!src/**/*.d.ts',
        '!src/database/**',
        '!src/app/server.ts',
    ],
    coverageDirectory: 'coverage',
    coverageReporters: ['text', 'lcov'],
    setupFiles: ['<rootDir>/src/__tests__/setup.ts'],
    testTimeout: 10000,
    clearMocks: true,
    restoreMocks: true,
    forceExit: true,
    moduleNameMapper: {
        '^../app/connections/database$': '<rootDir>/src/__tests__/__mocks__/database.ts',
        '^../../app/connections/database$': '<rootDir>/src/__tests__/__mocks__/database.ts',
    },
};
