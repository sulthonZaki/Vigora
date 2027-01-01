import { currentAccount } from "../stores/session";
import * as SQLite from "expo-sqlite";

export type NutritionEntry = {
  id: string;
  food_name: string;
  serving_label: string;
  servings: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  logged_on: string;
  created_at: string;
};

// Legacy vigora.db entries have no owner. Never assign them to the first login.
const journals = new Map<string, Promise<SQLite.SQLiteDatabase>>();

async function getDatabase() {
  const owner = currentAccount()?.id;
  if (!owner) throw new Error("Masuk kembali.");
  if (!journals.has(owner))
    journals.set(owner, SQLite.openDatabaseAsync("journal-" + owner + ".db"));
  const database = await journals.get(owner)!;
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS nutrition_entries (
      id TEXT PRIMARY KEY NOT NULL,
      food_name TEXT NOT NULL,
      serving_label TEXT NOT NULL,
      servings REAL NOT NULL DEFAULT 1,
      calories REAL NOT NULL,
      protein_g REAL NOT NULL DEFAULT 0,
      carbs_g REAL NOT NULL DEFAULT 0,
      fat_g REAL NOT NULL DEFAULT 0,
      logged_on TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS nutrition_entries_day_idx
      ON nutrition_entries(logged_on);
    CREATE TABLE IF NOT EXISTS water_logs (
      logged_on TEXT PRIMARY KEY NOT NULL,
      amount_ml INTEGER NOT NULL DEFAULT 0
    );
  `);
  return database;
}

export async function getNutritionEntries(day: string) {
  const database = await getDatabase();
  return database.getAllAsync<NutritionEntry>(
    `SELECT id, food_name, serving_label, servings, calories,
            protein_g, carbs_g, fat_g, logged_on, created_at
     FROM nutrition_entries WHERE logged_on = ?
     ORDER BY created_at DESC`,
    day,
  );
}

export async function addNutritionEntry(
  entry: Omit<NutritionEntry, "id" | "created_at">,
) {
  const database = await getDatabase();
  const id = `food-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  await database.runAsync(
    `INSERT INTO nutrition_entries
      (id, food_name, serving_label, servings, calories, protein_g,
       carbs_g, fat_g, logged_on, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    entry.food_name.trim(),
    entry.serving_label.trim(),
    entry.servings,
    entry.calories,
    entry.protein_g,
    entry.carbs_g,
    entry.fat_g,
    entry.logged_on,
    new Date().toISOString(),
  );
}

export async function updateNutritionServings(id: string, servings: number) {
  const database = await getDatabase();
  if (servings <= 0) {
    await database.runAsync("DELETE FROM nutrition_entries WHERE id = ?", id);
    return;
  }
  await database.runAsync(
    "UPDATE nutrition_entries SET servings = ? WHERE id = ?",
    servings,
    id,
  );
}

export async function deleteNutritionEntry(id: string) {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM nutrition_entries WHERE id = ?", id);
}

export async function getWaterAmount(day: string) {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ amount_ml: number }>(
    "SELECT amount_ml FROM water_logs WHERE logged_on = ?",
    day,
  );
  return row?.amount_ml ?? 0;
}

export async function addWaterAmount(day: string, amount: number) {
  const database = await getDatabase();
  await database.runAsync(
    `INSERT INTO water_logs (logged_on, amount_ml) VALUES (?, ?)
     ON CONFLICT(logged_on) DO UPDATE SET
       amount_ml = MAX(0, water_logs.amount_ml + excluded.amount_ml)`,
    day,
    amount,
  );
}
