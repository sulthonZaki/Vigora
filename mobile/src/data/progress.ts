import * as SQLite from "expo-sqlite";

export type WeightEntry = {
  id: string;
  owner_id: string;
  weight_kg: number;
  measured_on: string;
  created_at: string;
};

export type PersonalRecord = {
  id: string;
  owner_id: string;
  exercise_name: string;
  weight_kg: number;
  reps: number;
  achieved_on: string;
  created_at: string;
};

const databasePromise = SQLite.openDatabaseAsync("vigora.db");

export async function getDatabase() {
  const db = await databasePromise;
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS body_sizes(id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, measured_on TEXT NOT NULL, cm TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS progress_deleted(owner_id TEXT NOT NULL,id TEXT NOT NULL,PRIMARY KEY(owner_id,id));
    CREATE TABLE IF NOT EXISTS progress_sent(owner_id TEXT NOT NULL,id TEXT NOT NULL,PRIMARY KEY(owner_id,id));
    CREATE TABLE IF NOT EXISTS weight_entries (
      id TEXT PRIMARY KEY NOT NULL,
      owner_id TEXT NOT NULL,
      weight_kg REAL NOT NULL CHECK(weight_kg > 0),
      measured_on TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS weight_entries_owner_date_idx
      ON weight_entries(owner_id, measured_on DESC);
    CREATE TABLE IF NOT EXISTS personal_records (
      id TEXT PRIMARY KEY NOT NULL,
      owner_id TEXT NOT NULL,
      exercise_name TEXT NOT NULL,
      weight_kg REAL NOT NULL CHECK(weight_kg >= 0),
      reps INTEGER NOT NULL CHECK(reps > 0),
      achieved_on TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS personal_records_owner_date_idx
      ON personal_records(owner_id, achieved_on DESC);
  `);
  return db;
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function getWeightEntries(ownerId: string) {
  const db = await getDatabase();
  return db.getAllAsync<WeightEntry>(
    `SELECT id, owner_id, weight_kg, measured_on, created_at
     FROM weight_entries WHERE owner_id = ?
     ORDER BY measured_on DESC, created_at DESC`,
    ownerId,
  );
}

export async function addWeightEntry(
  ownerId: string,
  weightKg: number,
  measuredOn: string,
) {
  if (!ownerId.trim() || !Number.isFinite(weightKg) || weightKg <= 0) {
    throw new Error("Invalid weight entry");
  }
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO weight_entries (id, owner_id, weight_kg, measured_on, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    makeId("weight"),
    ownerId,
    weightKg,
    measuredOn,
    new Date().toISOString(),
  );
}

export async function deleteWeightEntry(id: string, ownerId: string) {
  await removeProgress(ownerId, id, "weight_entries");
}

export async function getPersonalRecords(ownerId: string) {
  const db = await getDatabase();
  return db.getAllAsync<PersonalRecord>(
    `SELECT id, owner_id, exercise_name, weight_kg, reps, achieved_on, created_at
     FROM personal_records WHERE owner_id = ?
     ORDER BY achieved_on DESC, created_at DESC`,
    ownerId,
  );
}

export async function addPersonalRecord(
  ownerId: string,
  exerciseName: string,
  weightKg: number,
  reps: number,
  achievedOn: string,
) {
  if (
    !ownerId.trim() ||
    !exerciseName.trim() ||
    !Number.isFinite(weightKg) ||
    weightKg < 0 ||
    !Number.isInteger(reps) ||
    reps <= 0
  ) {
    throw new Error("Invalid personal record");
  }
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO personal_records
      (id, owner_id, exercise_name, weight_kg, reps, achieved_on, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    makeId("record"),
    ownerId,
    exerciseName.trim(),
    weightKg,
    reps,
    achievedOn,
    new Date().toISOString(),
  );
}

export async function deletePersonalRecord(id: string, ownerId: string) {
  await removeProgress(ownerId, id, "personal_records");
}

export const sizes = {
  chest: "Dada",
  waist: "Pinggang",
  hips: "Pinggul",
  arms: "Lengan",
  thighs: "Paha",
  calves: "Betis",
};
export type Size = keyof typeof sizes;
export type BodyEntry = {
  id: string;
  measured_on: string;
  cm: Partial<Record<Size, number>>;
  created_at: string;
};
export async function getBody(owner: string) {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Omit<BodyEntry, "cm"> & { cm: string }>(
    "SELECT * FROM body_sizes WHERE owner_id=? ORDER BY measured_on DESC,created_at DESC",
    owner,
  );
  return rows.map((row) => ({
    ...row,
    cm: JSON.parse(row.cm) as BodyEntry["cm"],
  }));
}
export async function addBody(owner: string, day: string, cm: BodyEntry["cm"]) {
  const db = await getDatabase();
  await db.runAsync(
    "INSERT INTO body_sizes VALUES(?,?,?,?,?)",
    makeId("measure"),
    owner,
    day,
    JSON.stringify(cm),
    new Date().toISOString(),
  );
}
export async function removeProgress(
  owner: string,
  id: string,
  table: "weight_entries" | "body_sizes" | "personal_records",
) {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (tx) => {
    const result = await tx.runAsync(
      "DELETE FROM " + table + " WHERE owner_id=? AND id=?",
      owner,
      id,
    );
    if (result.changes)
      await tx.runAsync(
        "INSERT OR IGNORE INTO progress_deleted VALUES(?,?)",
        owner,
        id,
      );
  });
}
