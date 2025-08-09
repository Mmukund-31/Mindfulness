import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL;
const useSqlite = process.env.USE_SQLITE === 'true' || (!databaseUrl && process.env.NODE_ENV === 'production');

if (!databaseUrl && !useSqlite) {
  console.warn("No database configured. Use DATABASE_URL for PostgreSQL or USE_SQLITE=true for SQLite");
}

export default defineConfig({
  out: "./migrations",
  schema: useSqlite ? "./shared/sqlite-schema.ts" : "./shared/schema.ts",
  dialect: useSqlite ? "sqlite" : "postgresql",
  dbCredentials: useSqlite 
    ? { url: process.env.SQLITE_PATH || "./mindease.db" }
    : { url: databaseUrl! },
});
