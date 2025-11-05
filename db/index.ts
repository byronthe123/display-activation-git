import 'dotenv/config';

// db/index.ts - ✅ FIXED VERSION
import { Knex, knex } from 'knex';

// ✅ CRITICAL: Import the knex types file specifically
import type {} from '../types/knex';

const config: Knex.Config = {
    client: 'mssql',
    connection: {
        user: process.env.db_username,
        password: process.env.db_password,
        server: process.env.server,
        database: process.env.database,
        options: {
            encrypt: true,
            trustServerCertificate: true
        }
    },
    pool: {
        min: 0,
        max: 14000,
        idleTimeoutMillis: 30000
    }
};

// ✅ Simple knex instance - types are auto-applied
const db = knex(config);

export { db };