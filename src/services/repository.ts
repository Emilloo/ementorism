import type { AppDatabase, AuthSession } from '../types/domain';
import { createDemoDatabase } from './seedData';

const DB_STORAGE_KEY = 'mentorism_db_v7';
const SESSION_STORAGE_KEY = 'mentorism_session_v3';

/**
 * DataRepository abstracts persistence so the frontend MVP uses localStorage today
 * and can be swapped cleanly to Firebase Firestore or Supabase in production.
 */
export interface DataRepository {
  loadDatabase(): AppDatabase;
  saveDatabase(db: AppDatabase): void;
  resetDemoDatabase(): AppDatabase;
  loadSession(): AuthSession | null;
  saveSession(session: AuthSession | null): void;
}

class LocalStorageRepository implements DataRepository {
  loadDatabase(): AppDatabase {
    try {
      const raw = window.localStorage.getItem(DB_STORAGE_KEY);
      if (!raw) {
        const seed = createDemoDatabase();
        this.saveDatabase(seed);
        return seed;
      }
      const parsed = JSON.parse(raw) as AppDatabase;
      if (!parsed || !Array.isArray(parsed.groups) || !Array.isArray(parsed.students)) {
        const seed = createDemoDatabase();
        this.saveDatabase(seed);
        return seed;
      }
      const seed = createDemoDatabase();
      return {
        ...parsed,
        extraSessions: Array.isArray(parsed.extraSessions)
          ? parsed.extraSessions
          : seed.extraSessions,
        examResults: Array.isArray(parsed.examResults) ? parsed.examResults : seed.examResults,
        officialExams: Array.isArray(parsed.officialExams)
          ? parsed.officialExams
          : seed.officialExams,
      };
    } catch {
      const seed = createDemoDatabase();
      this.saveDatabase(seed);
      return seed;
    }
  }

  saveDatabase(db: AppDatabase): void {
    try {
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Handle storage quota gracefully if large base64 files were uploaded
    }
  }

  resetDemoDatabase(): AppDatabase {
    const seed = createDemoDatabase();
    this.saveDatabase(seed);
    return seed;
  }

  loadSession(): AuthSession | null {
    try {
      const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  }

  saveSession(session: AuthSession | null): void {
    try {
      if (!session) {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      } else {
        window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      }
    } catch {
      // Ignore storage write errors
    }
  }
}

export const repository: DataRepository = new LocalStorageRepository();
