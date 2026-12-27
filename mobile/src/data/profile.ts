import * as SQLite from 'expo-sqlite';

export type Profile = {
  owner_id: string;
  name: string;
  height_cm: number;
  weight_kg: number;
  goal: string | null;
  workout_program: string | null;
  workout_days: number | null;
  equipment: string | null;
  calorie_target: number | null;
  protein_target: number | null;
  carb_target: number | null;
  fat_target: number | null;
};

const databasePromise = SQLite.openDatabaseAsync('vigora.db');

async function getDatabase() {
  const database = await databasePromise;

  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS profiles (
      owner_id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      height_cm REAL NOT NULL,
      weight_kg REAL NOT NULL
    );
  `);

  const columns = await database.getAllAsync<{ name: string }>(
    'PRAGMA table_info(profiles)'
  );
  const existing = new Set(columns.map((column) => column.name));

  const additions = [
    ['goal', 'TEXT'],
    ['workout_program', 'TEXT'],
    ['workout_days', 'INTEGER'],
    ['equipment', 'TEXT'],
    ['calorie_target', 'REAL'],
    ['protein_target', 'REAL'],
    ['carb_target', 'REAL'],
    ['fat_target', 'REAL'],
  ] as const;

  for (const [name, type] of additions) {
    if (!existing.has(name)) {
      await database.execAsync(
        `ALTER TABLE profiles ADD COLUMN ${name} ${type}`
      );
    }
  }

  return database;
}

export async function getProfile(ownerId: string) {
  const database = await getDatabase();

  return database.getFirstAsync<Profile>(
    `SELECT owner_id, name, height_cm, weight_kg, goal,
            workout_program, workout_days, equipment,
            calorie_target, protein_target, carb_target, fat_target
     FROM profiles
     WHERE owner_id = ?`,
    ownerId
  );
}

export async function saveProfile(
  profile: Pick<
    Profile,
    'owner_id' | 'name' | 'height_cm' | 'weight_kg'
  >
) {
  const database = await getDatabase();

  await database.runAsync(
    `INSERT INTO profiles (owner_id, name, height_cm, weight_kg)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(owner_id) DO UPDATE SET
       name = excluded.name,
       height_cm = excluded.height_cm,
       weight_kg = excluded.weight_kg`,
    profile.owner_id,
    profile.name,
    profile.height_cm,
    profile.weight_kg
  );
}

export async function saveGoal(ownerId: string, goal: string) {
  const database = await getDatabase();

  await database.runAsync(
    'UPDATE profiles SET goal = ? WHERE owner_id = ?',
    goal,
    ownerId
  );
}

export async function saveWorkoutPreference(
  ownerId: string,
  program: string,
  days: number,
  equipment: string
) {
  const database = await getDatabase();

  await database.runAsync(
    `UPDATE profiles
     SET workout_program = ?, workout_days = ?, equipment = ?
     WHERE owner_id = ?`,
    program,
    days,
    equipment,
    ownerId
  );
}

export async function saveNutritionTarget(
  ownerId: string,
  calories: number,
  protein: number,
  carbs: number,
  fat: number
) {
  const database = await getDatabase();

  await database.runAsync(
    `UPDATE profiles
     SET calorie_target = ?,
         protein_target = ?,
         carb_target = ?,
         fat_target = ?
     WHERE owner_id = ?`,
    calories,
    protein,
    carbs,
    fat,
    ownerId
  );
}