import { Sequelize, Options, Transaction } from 'sequelize';
import { env } from '../common/config';
import logger from '../common/logger';

const dbLogger = logger.child({ context: 'database' });

const sequelizeOptions: Options = {
    host: env.db.host,
    port: env.db.port,
    dialect: 'postgres',
    logging: env.isDevelopment ? (sql) => dbLogger.debug(sql) : false,
    pool: {
        max: 20,
        min: 5,
        acquire: 30000,
        idle: 10000,
    },
    dialectOptions: env.db.ssl
        ? {
              ssl: {
                  require: true,
                  rejectUnauthorized: false,
              },
          }
        : {},
    define: {
        timestamps: true,
        underscored: true,
        freezeTableName: true,
    },
};

export const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, sequelizeOptions);

export const query = async <T = unknown>(
    sql: string,
    replacements: unknown[] = []
): Promise<T[]> => {
    const [results] = await sequelize.query(sql, { replacements });
    return results as T[];
};

export const queryOne = async <T = unknown>(
    sql: string,
    replacements: unknown[] = []
): Promise<T | null> => {
    const results = await query<T>(sql, replacements);
    return results[0] || null;
};

export const execute = async (sql: string, replacements: unknown[] = []) => {
    return sequelize.query(sql, { replacements });
};

export const withTransaction = async <T>(
    callback: (transaction: Transaction) => Promise<T>
): Promise<T> => {
    const transaction = await sequelize.transaction();
    try {
        const result = await callback(transaction);
        await transaction.commit();
        return result;
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
};

export const connectDatabase = async (): Promise<void> => {
    try {
        await sequelize.authenticate();
        dbLogger.info('Database connection established successfully');

        // Dynamic import to avoid circular dependency
        const { setupAssociations } = await import('../models/associations');
        setupAssociations();
        dbLogger.info('Model associations configured');
    } catch (error) {
        dbLogger.error({ error }, 'Unable to connect to the database');
        throw error;
    }
};

export const disconnectDatabase = async (): Promise<void> => {
    try {
        await sequelize.close();
        dbLogger.info('Database connection closed');
    } catch (error) {
        dbLogger.error({ error }, 'Error closing database connection');
        throw error;
    }
};
