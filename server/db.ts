import { Pool } from 'pg';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { drizzle as drizzleSqlite } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as pgSchema from '@shared/schema';
import * as sqliteSchema from '@shared/sqlite-schema';
import path from 'path';

const databaseUrl = process.env.DATABASE_URL;
const useSqlite = process.env.USE_SQLITE === 'true' || (!databaseUrl && process.env.NODE_ENV === 'production');

let db: any;
let pool: Pool | undefined;

if (databaseUrl && !useSqlite) {
  // PostgreSQL setup
  console.log('🐘 Initializing PostgreSQL connection...');
  pool = new Pool({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 60000,
    connectionTimeoutMillis: 10000,
  });

  pool.on('error', (err) => {
    console.error('Database pool error:', err);
  });

  db = drizzlePg(pool, { schema: pgSchema });
} else if (useSqlite) {
  // SQLite setup for deployment/demo
  console.log('📁 Initializing SQLite database...');
  const dbPath = process.env.SQLITE_PATH || path.join(process.cwd(), 'mindease.db');
  const sqlite = new Database(dbPath);
  
  // Enable WAL mode for better performance
  sqlite.pragma('journal_mode = WAL');
  
  db = drizzleSqlite(sqlite, { schema: sqliteSchema });
} else {
  // Demo mode with no database
  console.warn('No database configured. Running in DEMO mode with in-memory storage.');
  db = {
    async execute(_query: any) {
      return { rows: [] };
    },
  };
}

// Export database type and current schema
export const dbType = useSqlite ? 'sqlite' : databaseUrl ? 'postgresql' : 'memory';
export const currentSchema = useSqlite ? sqliteSchema : pgSchema;

export { db, pool };
