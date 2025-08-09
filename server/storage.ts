import {
  users,
  moodEntries,
  memories,
  chatMessages,
  gratitudeEntries,
  challenges,
  challengeProgress,
  type User,
  type UpsertUser,
  type MoodEntry,
  type InsertMoodEntry,
  type Memory,
  type InsertMemory,
  type ChatMessage,
  type InsertChatMessage,
  type GratitudeEntry,
  type InsertGratitudeEntry,
  type Challenge,
  type ChallengeProgress
} from "@shared/schema";
import { db, dbType, currentSchema } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByPhone(phoneNumber: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  createMoodEntry(moodEntry: InsertMoodEntry): Promise<MoodEntry>;
  getMoodEntriesByUser(userId: string): Promise<MoodEntry[]>;
  getRecentMoodEntry(userId: string): Promise<MoodEntry | undefined>;
  
  createMemory(memory: InsertMemory): Promise<Memory>;
  getMemoriesByUser(userId: string): Promise<Memory[]>;
  getMemoriesByCategory(userId: string, category: string): Promise<Memory[]>;
  updateMemoryFavorite(id: number, isFavorite: boolean): Promise<Memory | undefined>;
  
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getChatMessagesByUser(userId: string): Promise<ChatMessage[]>;
  
  createGratitudeEntry(entry: InsertGratitudeEntry): Promise<GratitudeEntry>;
  getGratitudeEntriesByUser(userId: string): Promise<GratitudeEntry[]>;
  
  getActiveChallengesByUser(userId: string): Promise<Challenge[]>;
  getAvailableChallenges(userId: string): Promise<Challenge[]>;
  getCompletedChallengesByUser(userId: string): Promise<Challenge[]>;
  joinChallenge(userId: string, challengeId: string): Promise<ChallengeProgress>;
  updateChallengeProgress(userId: string, challengeId: string, completed: boolean, date?: string): Promise<ChallengeProgress>;
  
  updateUserLanguage(userId: string, language: string): Promise<User>;
  getAllUsers(): Promise<User[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(currentSchema.users).where(eq(currentSchema.users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(currentSchema.users).where(eq(currentSchema.users.email, email));
    return user;
  }

  async getUserByPhone(phoneNumber: string): Promise<User | undefined> {
    const [user] = await db.select().from(currentSchema.users).where(eq(currentSchema.users.phoneNumber, phoneNumber));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(currentSchema.users)
      .values(userData)
      .onConflictDoUpdate({
        target: currentSchema.users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async createMoodEntry(insertMoodEntry: InsertMoodEntry): Promise<MoodEntry> {
    const [moodEntry] = await db
      .insert(currentSchema.moodEntries)
      .values({
        ...insertMoodEntry,
        note: insertMoodEntry.note || null,
      })
      .returning();
    return moodEntry;
  }

  async getMoodEntriesByUser(userId: string): Promise<MoodEntry[]> {
    return await db
      .select()
      .from(currentSchema.moodEntries)
      .where(eq(currentSchema.moodEntries.userId, userId))
      .orderBy(desc(currentSchema.moodEntries.timestamp)); // Most recent first
  }

  async getRecentMoodEntry(userId: string): Promise<MoodEntry | undefined> {
    const [entry] = await db
      .select()
      .from(currentSchema.moodEntries)
      .where(eq(currentSchema.moodEntries.userId, userId))
      .orderBy(desc(currentSchema.moodEntries.timestamp))
      .limit(1);
    return entry;
  }

  async createMemory(insertMemory: InsertMemory): Promise<Memory> {
    const [memory] = await db
      .insert(currentSchema.memories)
      .values({
        ...insertMemory,
        description: insertMemory.description || null,
        isFavorite: insertMemory.isFavorite || false,
      })
      .returning();
    return memory;
  }

  async getMemoriesByUser(userId: string): Promise<Memory[]> {
    return await db
      .select()
      .from(currentSchema.memories)
      .where(eq(currentSchema.memories.userId, userId))
      .orderBy(currentSchema.memories.timestamp);
  }

  async getMemoriesByCategory(userId: string, category: string): Promise<Memory[]> {
    return await db
      .select()
      .from(currentSchema.memories)
      .where(and(eq(currentSchema.memories.userId, userId), eq(currentSchema.memories.category, category)))
      .orderBy(currentSchema.memories.timestamp);
  }

  async updateMemoryFavorite(id: number, isFavorite: boolean): Promise<Memory | undefined> {
    const [memory] = await db
      .update(currentSchema.memories)
      .set({ isFavorite })
      .where(eq(currentSchema.memories.id, id))
      .returning();
    return memory;
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const [message] = await db
      .insert(currentSchema.chatMessages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async getChatMessagesByUser(userId: string): Promise<ChatMessage[]> {
    return await db
      .select()
      .from(currentSchema.chatMessages)
      .where(eq(currentSchema.chatMessages.userId, userId))
      .orderBy(currentSchema.chatMessages.timestamp);
  }

  async createGratitudeEntry(insertEntry: InsertGratitudeEntry): Promise<GratitudeEntry> {
    const [entry] = await db
      .insert(currentSchema.gratitudeEntries)
      .values(insertEntry)
      .returning();
    return entry;
  }

  async getGratitudeEntriesByUser(userId: string): Promise<GratitudeEntry[]> {
    return await db
      .select()
      .from(currentSchema.gratitudeEntries)
      .where(eq(currentSchema.gratitudeEntries.userId, userId))
      .orderBy(currentSchema.gratitudeEntries.date);
  }

  async getActiveChallengesByUser(userId: string): Promise<any[]> {
    try {
      // Use raw SQL to query the actual database structure
      const result = await db.execute(
        sql.raw(`SELECT * FROM challenge_progress WHERE user_id = '${userId}'`)
      );
      
      // Return progress data with predefined challenge info and daily streak count
      const challengesWithProgress = await Promise.all(
        (result.rows || []).map(async (p: any) => {
          // Get daily completion count for streak tracking
          const streakResult = await db.execute(
            sql.raw(`
              SELECT COUNT(*) as total_days
              FROM challenge_daily_progress 
              WHERE user_id = '${userId}' AND challenge_id = '${p.challenge_id}' AND completed = true
            `)
          );
          
          const totalDays = (streakResult.rows && streakResult.rows[0]) ? Number((streakResult.rows[0] as any).total_days) : 0;
          
          return {
            challengeId: p.challenge_id,
            progress: { completed: totalDays },
            ...this.getPredefinedChallengeInfo(p.challenge_id)
          };
        })
      );
      
      return challengesWithProgress;
    } catch (error) {
      console.error("Error fetching active challenges:", error);
      return [];
    }
  }

  async getAvailableChallenges(userId: string): Promise<any[]> {
    try {
      // Get user's started challenges using raw SQL
      const result = await db.execute(
        sql.raw(`SELECT challenge_id FROM challenge_progress WHERE user_id = '${userId}'`)
      );
      
      const startedChallengeIds = (result.rows || []).map((row: any) => row.challenge_id);
      const predefinedChallenges = this.getAllPredefinedChallenges();
      
      return predefinedChallenges.filter(c => !startedChallengeIds.includes(c.id));
    } catch (error) {
      console.error("Error fetching available challenges:", error);
      return this.getAllPredefinedChallenges();
    }
  }

  async getCompletedChallengesByUser(userId: string): Promise<any[]> {
    try {
      // Get completed challenges using raw SQL
      const result = await db.execute(
        sql.raw(`
          SELECT challenge_id, date, completed 
          FROM challenge_progress 
          WHERE user_id = '${userId}' AND completed = true
        `)
      );
      
      // Return completed challenges with proper info
      return (result.rows || []).map((p: any) => ({
        ...this.getPredefinedChallengeInfo(p.challenge_id),
        completedAt: p.date,
        progress: { completed: 1 }
      }));
    } catch (error) {
      console.error("Error fetching completed challenges:", error);
      return [];
    }
  }

  async joinChallenge(userId: string, challengeId: string): Promise<ChallengeProgress> {
    try {
      // Execute direct SQL insertion to handle the schema properly
      await db.execute(
        sql.raw(`
          INSERT INTO challenge_progress (challenge_id, user_id, date, completed)
          VALUES ('${challengeId}', '${userId}', NOW(), false)
          ON CONFLICT DO NOTHING
        `)
      );
      
      return {
        id: Date.now(),
        challengeId,
        userId,
        completed: 0,
        startDate: new Date(),
        lastActivityDate: null,
        timestamp: new Date(),
      };
    } catch (error) {
      console.error("Error joining challenge:", error);
      throw error;
    }
  }

  async updateUserLanguage(userId: string, language: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ preferredLanguage: language, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.createdAt);
  }

  async updateChallengeProgress(userId: string, challengeId: string, completed: boolean, date?: string): Promise<ChallengeProgress> {
    try {
      const targetDate = date ? new Date(date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
      
      if (completed) {
        // Record daily progress
        await db.execute(
          sql.raw(`
            INSERT INTO challenge_daily_progress (challenge_id, user_id, date, completed)
            VALUES ('${challengeId}', '${userId}', '${targetDate}', true)
            ON CONFLICT (challenge_id, user_id, date) 
            DO UPDATE SET completed = true
          `)
        );
        
        // Update main progress table
        await db.execute(
          sql.raw(`
            UPDATE challenge_progress 
            SET completed = true, date = NOW() 
            WHERE user_id = '${userId}' AND challenge_id = '${challengeId}'
          `)
        );
      }
      
      // Get current streak and completion count
      const streakResult = await db.execute(
        sql.raw(`
          SELECT COUNT(*) as total_days
          FROM challenge_daily_progress 
          WHERE user_id = '${userId}' AND challenge_id = '${challengeId}' AND completed = true
        `)
      );
      
      const totalDays = (streakResult.rows && streakResult.rows[0]) ? Number((streakResult.rows[0] as any).total_days) : 0;
      
      return {
        id: Date.now(),
        challengeId,
        userId,
        completed: totalDays,
        startDate: new Date(),
        lastActivityDate: new Date(),
        timestamp: new Date(),
      };
    } catch (error) {
      console.error("Error updating challenge progress:", error);
      throw error;
    }
  }

  private getPredefinedChallengeInfo(challengeId: string) {
    const challenges = this.getAllPredefinedChallenges();
    return challenges.find(c => c.id === challengeId) || { 
      id: challengeId, 
      title: "Unknown Challenge", 
      duration: 7,
      points: 50,
      icon: "🎯"
    };
  }

  private getAllPredefinedChallenges() {
    return [
      {
        id: "mindful-week",
        title: "7-Day Mindfulness Challenge",
        description: "Practice 5 minutes of mindful breathing daily for one week",
        duration: 7,
        type: "breathing",
        difficulty: "Beginner",
        points: 50,
        icon: "🧘‍♀️"
      },
      {
        id: "gratitude-streak", 
        title: "14-Day Gratitude Streak",
        description: "Write 3 things you're grateful for every day for 2 weeks",
        duration: 14,
        type: "gratitude", 
        difficulty: "Easy",
        points: 70,
        icon: "🙏"
      },
      {
        id: "mood-tracker",
        title: "21-Day Mood Awareness", 
        description: "Log your mood twice daily and reflect on patterns",
        duration: 21,
        type: "mood",
        difficulty: "Easy", 
        points: 80,
        icon: "😊"
      },
      {
        id: "stress-buster",
        title: "10-Day Stress Relief",
        description: "Use stress management tools daily when feeling overwhelmed", 
        duration: 10,
        type: "wellness",
        difficulty: "Intermediate",
        points: 60,
        icon: "🌟"
      }
    ];
  }
}

class InMemoryStorage implements IStorage {
  private userMap = new Map<string, User>();
  private moodList: MoodEntry[] = [];
  private memoryList: Memory[] = [];
  private chatList: ChatMessage[] = [];
  private gratitudeList: GratitudeEntry[] = [];
  private challengeStarts = new Map<string, { userId: string; challengeId: string; startDate: Date; completedAt?: Date; days: Set<string> }>();
  private idCounters = { mood: 1, memory: 1, chat: 1, gratitude: 1 };

  async getUser(id: string): Promise<User | undefined> {
    return this.userMap.get(id);
  }
  async getUserByEmail(_email: string): Promise<User | undefined> { return undefined; }
  async getUserByPhone(_phoneNumber: string): Promise<User | undefined> { return undefined; }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existing = this.userMap.get(userData.id as string);
    const now = new Date();
    const user: User = {
      id: userData.id as string,
      email: (userData as any).email ?? null,
      phoneNumber: (userData as any).phoneNumber ?? null,
      firstName: (userData as any).firstName ?? null,
      lastName: (userData as any).lastName ?? null,
      profileImageUrl: (userData as any).profileImageUrl ?? null,
      name: (userData as any).name ?? existing?.name ?? null,
      age: (userData as any).age ?? existing?.age ?? null,
      wellnessGoals: (userData as any).wellnessGoals ?? existing?.wellnessGoals ?? null,
      preferredTime: (userData as any).preferredTime ?? existing?.preferredTime ?? null,
      motivation: (userData as any).motivation ?? existing?.motivation ?? null,
      preferredLanguage: (userData as any).preferredLanguage ?? existing?.preferredLanguage ?? 'en',
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    } as User;
    this.userMap.set(user.id, user);
    return user;
  }

  async createMoodEntry(m: InsertMoodEntry): Promise<MoodEntry> {
    const entry: MoodEntry = {
      id: this.idCounters.mood++,
      userId: m.userId,
      mood: m.mood,
      emoji: (m as any).emoji,
      note: (m as any).note ?? null,
      rating: m.rating,
      timestamp: new Date(),
    } as MoodEntry;
    this.moodList.unshift(entry);
    return entry;
  }
  async getMoodEntriesByUser(userId: string): Promise<MoodEntry[]> {
    return this.moodList.filter(m => m.userId === userId).sort((a,b)=>+b.timestamp - +a.timestamp);
  }
  async getRecentMoodEntry(userId: string): Promise<MoodEntry | undefined> {
    return (await this.getMoodEntriesByUser(userId))[0];
  }

  async createMemory(m: InsertMemory): Promise<Memory> {
    const mem: Memory = {
      id: this.idCounters.memory++,
      userId: m.userId,
      title: m.title,
      description: (m as any).description ?? null,
      imageUrl: m.imageUrl,
      category: m.category,
      isFavorite: (m as any).isFavorite ?? false,
      timestamp: new Date(),
    } as Memory;
    this.memoryList.unshift(mem);
    return mem;
  }
  async getMemoriesByUser(userId: string): Promise<Memory[]> {
    return this.memoryList.filter(m => m.userId === userId).sort((a,b)=>+a.timestamp - +b.timestamp);
  }
  async getMemoriesByCategory(userId: string, category: string): Promise<Memory[]> {
    return (await this.getMemoriesByUser(userId)).filter(m => m.category === category);
  }
  async updateMemoryFavorite(id: number, isFavorite: boolean): Promise<Memory | undefined> {
    const mem = this.memoryList.find(m => m.id === id);
    if (mem) mem.isFavorite = isFavorite as any;
    return mem;
  }

  async createChatMessage(m: InsertChatMessage): Promise<ChatMessage> {
    const msg: ChatMessage = {
      id: this.idCounters.chat++,
      userId: m.userId,
      message: m.message,
      isFromUser: m.isFromUser,
      timestamp: new Date(),
    } as ChatMessage;
    this.chatList.push(msg);
    return msg;
  }
  async getChatMessagesByUser(userId: string): Promise<ChatMessage[]> {
    return this.chatList.filter(c => c.userId === userId).sort((a,b)=>+a.timestamp - +b.timestamp);
  }

  async createGratitudeEntry(e: InsertGratitudeEntry): Promise<GratitudeEntry> {
    const entry: GratitudeEntry = {
      id: this.idCounters.gratitude++,
      userId: e.userId,
      content: (e as any).content,
      date: new Date((e as any).date ?? Date.now()),
      timestamp: new Date(),
    } as GratitudeEntry;
    this.gratitudeList.unshift(entry);
    return entry;
  }
  async getGratitudeEntriesByUser(userId: string): Promise<GratitudeEntry[]> {
    return this.gratitudeList.filter(g => g.userId === userId).sort((a,b)=>+b.date! - +a.date!);
  }

  private predefinedInfo(challengeId: string) {
    return new DatabaseStorage()["getPredefinedChallengeInfo" as unknown as keyof DatabaseStorage]
      ? (new (DatabaseStorage as any)()).getPredefinedChallengeInfo(challengeId)
      : { id: challengeId, title: "Unknown Challenge", duration: 7, points: 50, icon: "🎯" };
  }
  private predefinedAll() {
    return (new (DatabaseStorage as any)()).getAllPredefinedChallenges();
  }

  async getActiveChallengesByUser(userId: string): Promise<any[]> {
    const started = Array.from(this.challengeStarts.values()).filter(c => c.userId === userId);
    return started.map(p => ({
      challengeId: p.challengeId,
      progress: { completed: p.days.size },
      ...this.predefinedInfo(p.challengeId),
    }));
  }
  async getAvailableChallenges(userId: string): Promise<any[]> {
    const startedIds = new Set(Array.from(this.challengeStarts.values()).filter(c => c.userId === userId).map(c => c.challengeId));
    return this.predefinedAll().filter((c: any) => !startedIds.has(c.id));
  }
  async getCompletedChallengesByUser(userId: string): Promise<any[]> {
    const done = Array.from(this.challengeStarts.values()).filter(c => c.userId === userId && c.completedAt);
    return done.map(c => ({
      ...this.predefinedInfo(c.challengeId),
      completedAt: c.completedAt,
      progress: { completed: 1 }
    }));
  }
  async joinChallenge(userId: string, challengeId: string): Promise<ChallengeProgress> {
    const key = `${userId}:${challengeId}`;
    if (!this.challengeStarts.has(key)) this.challengeStarts.set(key, { userId, challengeId, startDate: new Date(), days: new Set<string>() });
    return {
      id: Date.now(), challengeId, userId, completed: 0, startDate: new Date(), lastActivityDate: null, timestamp: new Date()
    } as ChallengeProgress;
  }
  async updateChallengeProgress(userId: string, challengeId: string, completed: boolean, date?: string): Promise<ChallengeProgress> {
    const key = `${userId}:${challengeId}`;
    if (!this.challengeStarts.has(key)) this.challengeStarts.set(key, { userId, challengeId, startDate: new Date(), days: new Set<string>() });
    const rec = this.challengeStarts.get(key)!;
    if (completed) {
      const d = (date ? new Date(date) : new Date()).toISOString().split('T')[0];
      rec.days.add(d);
      const info = this.predefinedInfo(challengeId);
      if (rec.days.size >= (info.duration || 7)) {
        rec.completedAt = new Date();
      }
    }
    return {
      id: Date.now(), challengeId, userId, completed: rec.days.size, startDate: rec.startDate, lastActivityDate: new Date(), timestamp: new Date()
    } as ChallengeProgress;
  }
  async updateUserLanguage(userId: string, language: string): Promise<User> {
    const user = this.userMap.get(userId);
    if (user) {
      (user as any).preferredLanguage = language;
      user.updatedAt = new Date();
      this.userMap.set(userId, user);
      return user;
    }
    return this.upsertUser({ id: userId, preferredLanguage: language } as any);
  }
  async getAllUsers(): Promise<User[]> {
    return Array.from(this.userMap.values()).sort((a,b)=>+a.createdAt! - +b.createdAt!);
  }
}

const useInMemory = !process.env.DATABASE_URL;
export let storage: IStorage = useInMemory ? new InMemoryStorage() : new DatabaseStorage();
export function switchToInMemoryStorage() {
  storage = new InMemoryStorage();
}
