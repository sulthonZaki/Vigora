import * as SQLite from "expo-sqlite";
import { z } from "zod";
import { getNutritionEntries, getWaterAmount } from "../data/nutrition";
import { getWorkoutHistory } from "../data/workout";
import { getWeightEntries } from "../data/progress";
import { currentAccount } from "../stores/session";
import api from "./api";

const metrics = z.object({
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
});
const summary = z.object({
  day: z.string(),
  name: z.string(),
  goal: z.string().nullable(),
  week: z
    .array(
      z.object({ day: z.string(), count: z.number(), seconds: z.number() }),
    )
    .length(7),
  active_days: z.number(),
  target_days: z.number().nullable(),
  sessions: z.number(),
  weekly_seconds: z.number(),
  total_seconds: z.number(),
  streak: z.number(),
  recent: z
    .object({ title: z.string(), seconds: z.number(), day: z.string() })
    .nullable(),
  weight_kg: z.number(),
  target_weight_kg: z.number().nullable(),
  weighed_on: z.string().nullable(),
  nutrition: metrics.extend({ water_ml: z.number() }),
  targets: metrics,
});
export type Summary = z.infer<typeof summary>;

export function localDay(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

const storage = SQLite.openDatabaseAsync("vigora.db");
async function database(owner: string) {
  const db = await storage;
  await db.execAsync(
    "CREATE TABLE IF NOT EXISTS dashboard_cache (owner TEXT PRIMARY KEY, device TEXT NOT NULL, payload TEXT, refreshed TEXT)",
  );
  await db.runAsync(
    "INSERT OR IGNORE INTO dashboard_cache(owner,device) VALUES (?,lower(hex(randomblob(16))))",
    owner,
  );
  return db;
}

function checkOwner(owner: string) {
  if (currentAccount()?.id !== owner) throw new Error("Sesi berubah.");
}

export async function refreshDashboard(
  owner: string,
  day: string,
  signal?: AbortSignal,
) {
  checkOwner(owner);
  const [db, sessions, weights, food, water] = await Promise.all([
    database(owner),
    getWorkoutHistory(owner),
    getWeightEntries(owner),
    getNutritionEntries(day),
    getWaterAmount(day),
  ]);
  const source = await db.getFirstAsync<{
    device: string;
    payload: string | null;
    refreshed: string | null;
  }>("SELECT * FROM dashboard_cache WHERE owner=?", owner);
  if (!source) throw new Error("Penyimpanan tidak tersedia.");
  const activity = new Map<
    string,
    { day: string; count: number; seconds: number }
  >();
  let recent = null;
  for (const session of sessions) {
    if (!session.finished_at) continue;
    const date = localDay(new Date(session.finished_at));
    if (date > day) continue;
    const row = activity.get(date) ?? { day: date, count: 0, seconds: 0 };
    row.count++;
    row.seconds += session.duration_seconds;
    activity.set(date, row);
    if (!recent || recent.finished_at < session.finished_at)
      recent = {
        day: date,
        title: session.title,
        seconds: session.duration_seconds,
        finished_at: session.finished_at,
      };
  }
  const weight = weights.find((entry) => entry.measured_on <= day);
  const nutrition = food.reduce(
    (totals, item) => ({
      calories: totals.calories + item.calories * item.servings,
      protein: totals.protein + item.protein_g * item.servings,
      carbs: totals.carbs + item.carbs_g * item.servings,
      fat: totals.fat + item.fat_g * item.servings,
      water_ml: totals.water_ml,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, water_ml: Math.max(0, water) },
  );
  checkOwner(owner);
  try {
    const result = await api.put(
      "dashboard/snapshot",
      {
        device: source.device,
        day,
        activity: Array.from(activity.values()),
        recent,
        nutrition,
        weight: weight
          ? {
              kg: weight.weight_kg,
              day: weight.measured_on,
              created_at: weight.created_at,
            }
          : null,
      },
      {
        signal,
        headers: { Authorization: "Bearer " + currentAccount()!.token },
      },
    );
    const data = summary.parse(result.data.data);
    checkOwner(owner);
    const refreshed = new Date().toISOString();
    await db.runAsync(
      "UPDATE dashboard_cache SET payload=?,refreshed=? WHERE owner=?",
      JSON.stringify(data),
      refreshed,
      owner,
    );
    return { data, refreshed, cached: false };
  } catch (error) {
    checkOwner(owner);
    if (!signal?.aborted && source.payload && source.refreshed) {
      const cached = summary.safeParse(JSON.parse(source.payload));
      if (cached.success && cached.data.day === day)
        return { data: cached.data, refreshed: source.refreshed, cached: true };
    }
    throw error;
  }
}

export async function setWeightTarget(owner: string, kg: number | null) {
  checkOwner(owner);
  await api.put(
    "dashboard/target",
    { target_weight_kg: kg },
    { headers: { Authorization: "Bearer " + currentAccount()!.token } },
  );
}
