import * as SQLite from "expo-sqlite";
import { checkOwner } from "./training";
import api from "./api";

export const weekdays = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];
export const isoDay = (date = new Date()) => date.getDay() || 7;
export const notificationDay = (day: number) => (day % 7) + 1;
export type Day = {
  weekday: number;
  title: string | null;
  exercises: string[];
  reminder: string | null;
};
export function emptyDay(weekday: number): Day {
  return { weekday, title: null, exercises: [], reminder: null };
}
type Stored = { day: number; payload: string; pending: number };
const storage = SQLite.openDatabaseAsync("vigora.db");
let queue = Promise.resolve();
function serial<T>(task: () => Promise<T>) {
  const next = queue.then(task);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function database(owner: string) {
  const db = await storage;
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS weekly_workout_plans(owner_id TEXT NOT NULL,weekday TEXT NOT NULL,title TEXT NOT NULL,exercise_ids TEXT NOT NULL,PRIMARY KEY(owner_id,weekday));
    CREATE TABLE IF NOT EXISTS planner_imports(owner TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS planner_days(owner TEXT NOT NULL,day INTEGER NOT NULL,payload TEXT NOT NULL,pending INTEGER NOT NULL,PRIMARY KEY(owner,day));
  `);
  if (
    !(await db.getFirstAsync(
      "SELECT owner FROM planner_imports WHERE owner=?",
      owner,
    ))
  ) {
    await db.withExclusiveTransactionAsync(async (tx) => {
      const old = await tx.getAllAsync<{
        weekday: string;
        title: string;
        exercise_ids: string;
      }>("SELECT * FROM weekly_workout_plans WHERE owner_id=?", owner);
      for (const item of old) {
        const day = weekdays.indexOf(item.weekday) + 1;
        if (!day) continue;
        const value = {
          ...emptyDay(day),
          title: item.title.trim().slice(0, 120) || null,
          exercises: JSON.parse(item.exercise_ids),
        };
        await tx.runAsync(
          "INSERT OR IGNORE INTO planner_days VALUES(?,?,?,1)",
          owner,
          day,
          JSON.stringify(value),
        );
      }
      await tx.runAsync(
        "INSERT OR IGNORE INTO planner_imports VALUES(?)",
        owner,
      );
    });
  }
  return db;
}

export function readWeek(owner: string) {
  return serial(async () => {
    const db = await database(owner);
    const rows = await db.getAllAsync<Stored>(
      "SELECT * FROM planner_days WHERE owner=? AND pending<>2 ORDER BY day",
      owner,
    );
    return rows.map((row) => JSON.parse(row.payload) as Day);
  });
}

export function saveDay(owner: string, value: Day, remove = false) {
  return serial(async () => {
    checkOwner(owner);
    const db = await database(owner);
    await db.runAsync(
      "INSERT OR REPLACE INTO planner_days VALUES(?,?,?,?)",
      owner,
      value.weekday,
      JSON.stringify(value),
      remove ? 2 : 1,
    );
  });
}

const syncing = new Map<string, Promise<void>>();
export function syncWeek(owner: string) {
  const job = (syncing.get(owner) ?? Promise.resolve())
    .catch(() => undefined)
    .then(async () => {
      const changes = await serial(async () => {
        const db = await database(owner);
        return db.getAllAsync<Stored>(
          "SELECT * FROM planner_days WHERE owner=? AND pending<>0",
          owner,
        );
      });
      for (const row of changes) {
        const url = "workout-schedules/" + row.day;
        if (row.pending === 2) await api.delete(url, checkOwner(owner));
        else await api.put(url, JSON.parse(row.payload), checkOwner(owner));
      }
      const { data } = await api.get<{ data: Day[] }>(
        "workout-schedules",
        checkOwner(owner),
      );
      checkOwner(owner);
      await serial(async () => {
        const db = await database(owner);
        await db.withExclusiveTransactionAsync(async (tx) => {
          for (const row of changes)
            await tx.runAsync(
              "DELETE FROM planner_days WHERE owner=? AND day=? AND pending=? AND payload=?",
              owner,
              row.day,
              row.pending,
              row.payload,
            );
          await tx.runAsync(
            "DELETE FROM planner_days WHERE owner=? AND pending=0",
            owner,
          );
          for (const item of data.data)
            await tx.runAsync(
              "INSERT OR IGNORE INTO planner_days VALUES(?,?,?,0)",
              owner,
              item.weekday,
              JSON.stringify(item),
            );
        });
      });
    });
  syncing.set(owner, job);
  const done = () => {
    if (syncing.get(owner) === job) syncing.delete(owner);
  };
  job.then(done, done);
  return job;
}
