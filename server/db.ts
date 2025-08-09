import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from '@shared/schema';

const hasDatabaseUrl = !!process.env.DATABASE_URL;

// Create pool if configured
export const pool: Pool | undefined = hasDatabaseUrl
  ? new Pool({
      connectionString: process.env.DATABASE_URL as string,
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 60000,
      connectionTimeoutMillis: 10000,
    })
  : undefined;

if (!hasDatabaseUrl) {
  console.warn('DATABASE_URL not set. Running in DEMO mode with no database connection.');
}

if (pool) {
  pool.on('error', (err) => {
    console.error('Database pool error:', err);
  });
}

// Initialize Drizzle or provide minimal shim
export const db: any = pool ? drizzle(pool, { schema }) : {
  async execute(_query: any) {
    // No-op shim for demo mode
    return { rows: [] };
  },
};
