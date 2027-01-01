import {
  getDatabase,
  getBody,
  getWeightEntries,
  getPersonalRecords,
  type BodyEntry,
} from "../data/progress";
import { checkOwner, totals, type Log } from "./training";
import { localDay } from "./dashboard";
import api from "./api";

type Entry = { id: string; day: string; logged_at: string } & (
  | { kind: "weight"; kg: number }
  | { kind: "measure"; cm: BodyEntry["cm"] }
  | { kind: "record"; exercise: string; kg: number; reps: number }
);
type Result = { entries: Entry[]; removed: string[] };

export function validDate(day: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    day < "1900-01-01" ||
    day > localDay()
  )
    return false;
  const date = new Date(day + "T00:00:00Z");
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day
  );
}

async function transfer(owner: string) {
  const db = await getDatabase();
  const [weights, body, records] = await Promise.all([
    getWeightEntries(owner),
    getBody(owner),
    getPersonalRecords(owner),
  ]);
  const rows: Entry[] = [
    ...weights.map((w) => ({
      kind: "weight" as const,
      id: w.id,
      day: w.measured_on,
      kg: w.weight_kg,
      logged_at: w.created_at,
    })),
    ...body.map((b) => ({
      kind: "measure" as const,
      id: b.id,
      day: b.measured_on,
      cm: b.cm,
      logged_at: b.created_at,
    })),
    ...records.map((r) => ({
      kind: "record" as const,
      id: r.id,
      day: r.achieved_on,
      kg: r.weight_kg,
      reps: r.reps,
      exercise: r.exercise_name,
      logged_at: r.created_at,
    })),
  ];
  const sent = new Set(
    (
      await db.getAllAsync<{ id: string }>(
        "SELECT id FROM progress_sent WHERE owner_id=?",
        owner,
      )
    ).map((r) => r.id),
  );
  const removed = (
    await db.getAllAsync<{ id: string }>(
      "SELECT id FROM progress_deleted WHERE owner_id=?",
      owner,
    )
  ).map((r) => r.id);
  const entries = rows.filter((row) => !sent.has(row.id) && validDate(row.day));
  let result: Result | undefined;
  for (let i = 0; i < Math.max(entries.length, removed.length); i += 100) {
    result = (
      await api.post<Result>(
        "progress/sync",
        {
          entries: entries.slice(i, i + 100),
          removed: removed.slice(i, i + 100),
        },
        checkOwner(owner),
      )
    ).data;
  }
  result ??= (await api.get<Result>("progress/overview", checkOwner(owner)))
    .data;
  checkOwner(owner);
  const data = result;
  await db.withExclusiveTransactionAsync(async (tx) => {
    const pending = new Set(
      (
        await tx.getAllAsync<{ id: string }>(
          "SELECT id FROM progress_deleted WHERE owner_id=?",
          owner,
        )
      ).map((r) => r.id),
    );
    for (const item of data.entries) {
      if (pending.has(item.id) || sent.has(item.id)) continue;
      if (item.kind === "weight")
        await tx.runAsync(
          "INSERT OR IGNORE INTO weight_entries VALUES(?,?,?,?,?)",
          item.id,
          owner,
          item.kg,
          item.day,
          item.logged_at,
        );
      if (item.kind === "measure")
        await tx.runAsync(
          "INSERT OR IGNORE INTO body_sizes VALUES(?,?,?,?,?)",
          item.id,
          owner,
          item.day,
          JSON.stringify(item.cm),
          item.logged_at,
        );
      if (item.kind === "record")
        await tx.runAsync(
          "INSERT OR IGNORE INTO personal_records VALUES(?,?,?,?,?,?,?)",
          item.id,
          owner,
          item.exercise,
          item.kg,
          item.reps,
          item.day,
          item.logged_at,
        );
      await tx.runAsync(
        "INSERT OR IGNORE INTO progress_sent VALUES(?,?)",
        owner,
        item.id,
      );
    }
    for (const id of data.removed) {
      if (!sent.has(id) && !pending.has(id) && !rows.some((r) => r.id === id))
        continue;
      for (const table of [
        "body_sizes",
        "weight_entries",
        "personal_records",
        "progress_deleted",
        "progress_sent",
      ]) {
        await tx.runAsync(
          "DELETE FROM " + table + " WHERE owner_id=? AND id=?",
          owner,
          id,
        );
      }
    }
  });
}
let queue = Promise.resolve();
export function syncProgress(owner: string) {
  const result = queue.then(() => transfer(owner));
  queue = result.catch(() => undefined);
  return result;
}

export const periods = ["7 hari", "30 hari", "3 bulan", "1 tahun"] as const;
export type Period = (typeof periods)[number];
export function firstDay(period: Period, today: string) {
  const d = new Date(today + "T12:00:00Z");
  if (period === "7 hari" || period === "30 hari")
    d.setUTCDate(d.getUTCDate() - (period === "7 hari" ? 6 : 29));
  else {
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - (period === "3 bulan" ? 3 : 12));
    const last = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
    ).getUTCDate();
    d.setUTCDate(Math.min(day, last) + 1);
  }
  return d.toISOString().slice(0, 10);
}
export type Point = { day: string; value: number };
export function trainingStats(
  history: Log[],
  from: string,
  to: string,
  exercise: string,
) {
  const days = new Map<string, number>(),
    strength = new Map<string, number>();
  let sessions = 0,
    seconds = 0,
    volume = 0;
  for (const log of history) {
    if (!log.finished_at) continue;
    const day = localDay(new Date(log.finished_at));
    if (day < from || day > to) continue;
    sessions++;
    seconds += log.duration_seconds;
    const total = totals(log.sets).volume;
    volume += total;
    days.set(day, (days.get(day) ?? 0) + total);
    for (const set of log.sets)
      if (set.completed && set.exercise_name === exercise) {
        strength.set(day, Math.max(strength.get(day) ?? 0, set.weight_kg));
      }
  }
  const series = (map: Map<string, number>) =>
    Array.from(map, ([day, value]) => ({ day, value })).sort((a, b) =>
      a.day.localeCompare(b.day),
    );
  return {
    sessions,
    seconds,
    volume,
    active: days.size,
    volumes: series(days),
    strength: series(strength),
  };
}
