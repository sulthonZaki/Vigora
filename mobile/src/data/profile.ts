import api from "../services/api";
import { currentAccount } from "../stores/session";
import * as SQLite from "expo-sqlite";

export type Profile = {
  owner_id: string;
  name: string;
  age: number | null;
  experience: string | null;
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

const databasePromise = SQLite.openDatabaseAsync("vigora.db");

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
    "PRAGMA table_info(profiles)",
  );
  const existing = new Set(columns.map((column) => column.name));

  const additions = [
    ["age", "INTEGER"],
    ["experience", "TEXT"],
    ["goal", "TEXT"],
    ["workout_program", "TEXT"],
    ["workout_days", "INTEGER"],
    ["equipment", "TEXT"],
    ["calorie_target", "REAL"],
    ["protein_target", "REAL"],
    ["carb_target", "REAL"],
    ["fat_target", "REAL"],
  ] as const;

  for (const [name, type] of additions) {
    if (!existing.has(name)) {
      await database.execAsync(
        `ALTER TABLE profiles ADD COLUMN ${name} ${type}`,
      );
    }
  }

  return database;
}

export async function getProfile(ownerId: string) {
  const database = await getDatabase();

  return database.getFirstAsync<Profile>(
    `SELECT owner_id, name, age, experience, height_cm, weight_kg, goal,
            workout_program, workout_days, equipment,
            calorie_target, protein_target, carb_target, fat_target
     FROM profiles
     WHERE owner_id = ?`,
    ownerId,
  );
}

const fields = [
  "name",
  "age",
  "experience",
  "height_cm",
  "weight_kg",
  "goal",
  "workout_program",
  "workout_days",
  "equipment",
  "calorie_target",
  "protein_target",
  "carb_target",
  "fat_target",
] as const;

export async function cacheProfile(profile: Profile) {
  const db = await getDatabase();
  const columns = fields.join(",");
  const placeholders = fields.map(() => "?").join(",");
  const updates = fields.map((field) => field + "=excluded." + field).join(",");
  await db.runAsync(
    "INSERT INTO profiles (owner_id," +
      columns +
      ") VALUES (?," +
      placeholders +
      ") ON CONFLICT(owner_id) DO UPDATE SET " +
      updates,
    profile.owner_id,
    ...fields.map((field) => profile[field]),
  );
}

async function update(ownerId: string, changes: Partial<Profile>) {
  const previous = await getProfile(ownerId);
  if (currentAccount()?.id !== ownerId) throw new Error("Sesi berubah.");
  const { owner_id, ...payload } = {
    ...previous,
    ...changes,
    owner_id: ownerId,
  };
  const { data } = await api.put("profile", payload);
  if (data.data.owner_id !== owner_id) throw new Error("Profil tidak cocok.");
  await cacheProfile({ ...data.data.profile, owner_id, name: data.data.name });
}

export function saveProfile(
  profile: Pick<Profile, "owner_id" | "name" | "height_cm" | "weight_kg"> &
    Partial<Pick<Profile, "age" | "experience">>,
) {
  return update(profile.owner_id, profile);
}
export const saveGoal = (id: string, goal: string) => update(id, { goal });
export const saveWorkoutPreference = (
  id: string,
  workout_program: string,
  workout_days: number,
  equipment: string,
) => update(id, { workout_program, workout_days, equipment });
export const saveNutritionTarget = (
  id: string,
  calorie_target: number,
  protein_target: number,
  carb_target: number,
  fat_target: number,
) => update(id, { calorie_target, protein_target, carb_target, fat_target });
