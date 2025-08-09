import { db, dbType, currentSchema } from './db';
import { sql } from 'drizzle-orm';

export async function initializeDatabase() {
  try {
    console.log(`🔄 Initializing ${dbType} database...`);
    
    if (dbType === 'memory') {
      console.log('📝 Running in memory mode - no database initialization needed');
      return true;
    }

    // Test connection
    await db.execute(sql`SELECT 1`);
    console.log('✅ Database connection established');

    // Create tables if they don't exist
    if (dbType === 'sqlite') {
      console.log('📁 Setting up SQLite tables...');
      
      // Create tables manually for SQLite
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY NOT NULL,
          email TEXT UNIQUE,
          phone_number TEXT UNIQUE,
          first_name TEXT,
          last_name TEXT,
          profile_image_url TEXT,
          name TEXT,
          age TEXT,
          wellness_goals TEXT,
          preferred_time TEXT,
          motivation TEXT,
          preferred_language TEXT DEFAULT 'en',
          created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
          updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
        )
      `);

      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS mood_entries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          mood TEXT NOT NULL,
          emoji TEXT NOT NULL,
          note TEXT,
          rating INTEGER NOT NULL,
          timestamp INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
        )
      `);

      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS memories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          description TEXT,
          image_url TEXT NOT NULL,
          category TEXT NOT NULL,
          is_favorite INTEGER DEFAULT 0,
          timestamp INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
        )
      `);

      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS chat_messages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          message TEXT NOT NULL,
          is_from_user INTEGER NOT NULL,
          timestamp INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
        )
      `);

      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS gratitude_entries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          content TEXT NOT NULL,
          date INTEGER DEFAULT (strftime('%s', 'now')),
          timestamp INTEGER DEFAULT (strftime('%s', 'now'))
        )
      `);

      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS challenges (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          challenge_id TEXT NOT NULL,
          title TEXT NOT NULL,
          description TEXT,
          duration INTEGER NOT NULL,
          type TEXT NOT NULL,
          difficulty TEXT NOT NULL,
          points INTEGER NOT NULL,
          icon TEXT,
          start_date INTEGER DEFAULT (strftime('%s', 'now')),
          completed_at INTEGER,
          is_active INTEGER DEFAULT 1
        )
      `);

      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS challenge_progress (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          challenge_id TEXT NOT NULL,
          date TEXT NOT NULL,
          completed INTEGER DEFAULT 0,
          timestamp INTEGER DEFAULT (strftime('%s', 'now'))
        )
      `);

      console.log('✅ SQLite tables created successfully');
    } else {
      console.log('🐘 PostgreSQL database ready');
    }

    // Create indexes for better performance
    try {
      if (dbType === 'sqlite') {
        await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_mood_entries_user_id ON mood_entries(user_id)`);
        await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id)`);
        await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON chat_messages(user_id)`);
        await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_gratitude_entries_user_id ON gratitude_entries(user_id)`);
        await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_challenge_progress_user_id ON challenge_progress(user_id)`);
      } else {
        await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_mood_entries_user_id ON mood_entries(user_id)`);
        await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id)`);
        await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON chat_messages(user_id)`);
        await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_gratitude_entries_user_id ON gratitude_entries(user_id)`);
        await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_challenge_progress_user_id ON challenge_progress(user_id)`);
      }
      console.log('✅ Database indexes created');
    } catch (error) {
      console.log('⚠️ Some indexes may already exist:', error);
    }

    return true;
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}
