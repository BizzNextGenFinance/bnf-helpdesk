require('dotenv').config();

module.exports = {
    development: {
        username: process.env.DB_USER || 'bnf_user',
        password: process.env.DB_PASSWORD || 'bnf_password',
        database: process.env.DB_NAME || 'bnf_helpdesk',
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        dialect: 'postgres',
        dialectOptions: {
            ssl: process.env.DB_SSL === 'true' ? {
                require: true,
                rejectUnauthorized: false
            } : false
        },
        logging: false,
    },
    test: {
        username: process.env.DB_USER || 'bnf_user',
        password: process.env.DB_PASSWORD || 'bnf_password',
        database: process.env.DB_NAME_TEST || 'bnf_helpdesk_test',
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        dialect: 'postgres',
        logging: false,
    },
    production: {
        username: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '5432', 10),
        dialect: 'postgres',
        dialectOptions: {
            ssl: {
                require: true,
                rejectUnauthorized: false
            }
        },
        logging: false,
    }
};
