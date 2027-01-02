import { currentAccount } from "../stores/session";
import * as SQLite from "expo-sqlite";

export const categories = {
  breakfast: "Sarapan",
  lunch: "Makan siang",
  dinner: "Makan malam",
  snack: "Camilan",
  other: "Tanpa kategori",
};
export type Category = keyof typeof categories;
export type NutritionEntry = {
  category: Category;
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

export async function getDatabase() {
  const owner = currentAccount()?.id;
  if (!owner) throw new Error("Masuk kembali.");
  if (!journals.has(owner))
    journals.set(
      owner,
      initialize(owner).catch((e) => {
        journals.delete(owner);
        throw e;
      }),
    );
  return journals.get(owner)!;
}
async function initialize(owner: string) {
  const database = await SQLite.openDatabaseAsync("journal-" + owner + ".db");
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
    CREATE TABLE IF NOT EXISTS meals(id TEXT PRIMARY KEY,day TEXT NOT NULL,payload TEXT,dirty INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS meals_day ON meals(day);
    CREATE TABLE IF NOT EXISTS catalog(id INTEGER PRIMARY KEY,payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS water_logs (
      logged_on TEXT PRIMARY KEY NOT NULL,
      amount_ml INTEGER NOT NULL DEFAULT 0
    );
  `);
  await database.withExclusiveTransactionAsync(async (tx) => {
    // The original account-specific table had no meal categories.
    await tx.execAsync(`INSERT OR IGNORE INTO meals
    SELECT id,logged_on,json_object('id',id,'category','other','food_name',food_name,'serving_label',serving_label,'servings',servings,'calories',calories,'protein_g',protein_g,'carbs_g',carbs_g,'fat_g',fat_g,'logged_on',logged_on,'created_at',created_at),1 FROM nutrition_entries;
    DELETE FROM nutrition_entries;`);
  });
  return database;
}
export async function getNutritionEntries(
  day: string,
): Promise<NutritionEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ payload: string }>(
    "SELECT payload FROM meals WHERE day=? AND payload IS NOT NULL ORDER BY json_extract(payload,'$.created_at') DESC",
    day,
  );
  return rows.map((r) => JSON.parse(r.payload));
}
export type MealInput = Omit<
  NutritionEntry,
  "id" | "created_at" | "category"
> & { category?: Category };
export async function addNutritionEntry(entry: MealInput) {
  const db = await getDatabase();
  const id =
    "food-" + Date.now() + "-" + Math.random().toString(36).slice(2, 9);
  await db.runAsync(
    "INSERT INTO meals VALUES(?,?,?,1)",
    id,
    entry.logged_on,
    JSON.stringify({
      ...entry,
      id,
      category: entry.category ?? "other",
      created_at: new Date().toISOString(),
    }),
  );
}
export async function editNutritionEntry(entry: NutritionEntry) {
  const db = await getDatabase();
  await db.runAsync(
    "UPDATE meals SET payload=?,dirty=1 WHERE id=? AND day=? AND payload IS NOT NULL",
    JSON.stringify(entry),
    entry.id,
    entry.logged_on,
  );
}
export async function updateNutritionServings(id: string, servings: number) {
  if (servings <= 0) return deleteNutritionEntry(id);
  const db = await getDatabase();
  await db.runAsync(
    "UPDATE meals SET payload=json_set(payload,'$.servings',?),dirty=1 WHERE id=? AND payload IS NOT NULL",
    servings,
    id,
  );
}
export async function deleteNutritionEntry(id: string) {
  const db = await getDatabase();
  await db.runAsync("UPDATE meals SET payload=NULL,dirty=1 WHERE id=?", id);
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
    `INSERT INTO water_logs (logged_on, amount_ml) VALUES (?, MAX(0,?))
     ON CONFLICT(logged_on) DO UPDATE SET
       amount_ml = MAX(0, water_logs.amount_ml + ?)`,
    day,
    amount,
    amount,
  );
}
