import * as SQLite from "expo-sqlite";

export type WorkoutSession = {
  id: string;
  owner_id: string;
  title: string;
  started_at: string;
  finished_at: string | null;
  duration_seconds: number;
  notes: string;
};

export type WorkoutSet = {
  id: string;
  session_id: string;
  exercise_name: string;
  set_number: number;
  reps: number;
  weight_kg: number;
  completed: number;
};

const databasePromise = SQLite.openDatabaseAsync("vigora.db");
let initialized: Promise<SQLite.SQLiteDatabase> | undefined;
export function workoutDb() {
  if (!initialized)
    initialized = initialize().catch((error) => {
      initialized = undefined;
      throw error;
    });
  return initialized;
}
async function initialize() {
  const database = await databasePromise;
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS workout_drafts(owner_id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS workout_synced(owner_id TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY(owner_id,id));
    CREATE TABLE IF NOT EXISTS training_plans(owner_id TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL, dirty INTEGER NOT NULL, PRIMARY KEY(owner_id,id));
    CREATE TABLE IF NOT EXISTS workout_remote(owner_id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS workout_sessions (
      id TEXT PRIMARY KEY NOT NULL, owner_id TEXT NOT NULL, title TEXT NOT NULL,
      started_at TEXT NOT NULL, finished_at TEXT, duration_seconds INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS workout_sessions_owner_idx ON workout_sessions(owner_id, started_at DESC);
    CREATE TABLE IF NOT EXISTS workout_sets (
      id TEXT PRIMARY KEY NOT NULL, session_id TEXT NOT NULL,
      exercise_name TEXT NOT NULL, set_number INTEGER NOT NULL,
      reps INTEGER NOT NULL DEFAULT 0, weight_kg REAL NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY(session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS workout_sets_session_idx ON workout_sets(session_id);
  `);
  await database.execAsync("PRAGMA foreign_keys = ON;");
  return database;
}
export async function getWorkoutHistory(ownerId: string) {
  const database = await workoutDb();
  return database.getAllAsync<WorkoutSession>(
    "SELECT id, owner_id, title, started_at, finished_at, duration_seconds, notes FROM workout_sessions WHERE owner_id = ? ORDER BY started_at DESC",
    ownerId,
  );
}
