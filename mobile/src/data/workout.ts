import * as SQLite from 'expo-sqlite';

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

const databasePromise = SQLite.openDatabaseAsync('vigora.db');
async function db() {
  const database = await databasePromise;
  await database.execAsync(`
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
  await database.execAsync('PRAGMA foreign_keys = ON;');
  return database;
}
const id = () => `workout-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;

export async function startWorkoutSession(ownerId: string, title: string, exercises: string[]) {
  if (!ownerId.trim() || !title.trim() || exercises.length === 0) throw new Error('Invalid workout session');
  const database = await db();
  const sessionId = id();
  await database.withTransactionAsync(async () => {
    await database.runAsync(
      'INSERT INTO workout_sessions (id, owner_id, title, started_at) VALUES (?, ?, ?, ?)',
      sessionId, ownerId, title.trim(), new Date().toISOString(),
    );
    for (const exercise of exercises) {
      for (let set = 1; set <= 3; set++) {
        await database.runAsync(
          'INSERT INTO workout_sets (id, session_id, exercise_name, set_number) VALUES (?, ?, ?, ?)',
          id(), sessionId, exercise, set,
        );
      }
    }
  });
  return sessionId;
}
export async function getWorkoutSets(sessionId: string) {
  const database = await db();
  return database.getAllAsync<WorkoutSet>(
    'SELECT id, session_id, exercise_name, set_number, reps, weight_kg, completed FROM workout_sets WHERE session_id = ? ORDER BY rowid',
    sessionId,
  );
}
export async function updateWorkoutSet(setId: string, reps: number, weightKg: number, completed: boolean) {
  if (!Number.isInteger(reps) || reps < 0 || !Number.isFinite(weightKg) || weightKg < 0) throw new Error('Invalid set');
  const database = await db();
  await database.runAsync('UPDATE workout_sets SET reps = ?, weight_kg = ?, completed = ? WHERE id = ?', reps, weightKg, completed ? 1 : 0, setId);
}
export async function finishWorkoutSession(sessionId: string, notes: string) {
  const database = await db();
  const session = await database.getFirstAsync<{started_at:string}>('SELECT started_at FROM workout_sessions WHERE id = ?', sessionId);
  if (!session) throw new Error('Session not found');
  const finishedAt = new Date();
  const duration = Math.max(0, Math.floor((finishedAt.getTime() - new Date(session.started_at).getTime()) / 1000));
  await database.runAsync(
    'UPDATE workout_sessions SET finished_at = ?, duration_seconds = ?, notes = ? WHERE id = ? AND finished_at IS NULL',
    finishedAt.toISOString(), duration, notes.trim(), sessionId,
  );
  return duration;
}
export async function getWorkoutHistory(ownerId: string) {
  const database = await db();
  return database.getAllAsync<WorkoutSession>(
    'SELECT id, owner_id, title, started_at, finished_at, duration_seconds, notes FROM workout_sessions WHERE owner_id = ? ORDER BY started_at DESC',
    ownerId,
  );
}
