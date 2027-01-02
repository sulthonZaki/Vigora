import api from "./api";
import { checkOwner } from "./training";
import { getDatabase, type NutritionEntry } from "../data/nutrition";
import { getProfile, cacheProfile, type Profile } from "../data/profile";

export type Food = Omit<
  NutritionEntry,
  "id" | "created_at" | "logged_on" | "category" | "servings"
> & { id: number };
export type Goals = Pick<
  Profile,
  "calorie_target" | "protein_target" | "carb_target" | "fat_target"
>;
export async function catalog(owner: string): Promise<Food[]> {
  checkOwner(owner);
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ payload: string }>(
    "SELECT payload FROM catalog WHERE id=1",
  );
  if (row) return JSON.parse(row.payload);
  const result = await api.get("foods", checkOwner(owner));
  checkOwner(owner);
  await db.runAsync(
    "INSERT OR REPLACE INTO catalog VALUES(1,?)",
    JSON.stringify(result.data.data),
  );
  return result.data.data;
}

async function updateGoals(owner: string, goals: Goals) {
  const profile = await getProfile(owner);
  checkOwner(owner);
  if (profile) await cacheProfile({ ...profile, ...goals });
}

let tail = Promise.resolve();
function enqueue(work: () => Promise<void>) {
  const next = tail.then(work);
  tail = next.catch(() => {});
  return next;
}
export function saveGoals(owner: string, goals: Goals) {
  return enqueue(async () => {
    const { data } = await api.put("nutrition/goals", goals, checkOwner(owner));
    await updateGoals(owner, data.data);
  });
}

export function syncMeals(owner: string, day?: string) {
  return enqueue(async () => {
    checkOwner(owner);
    const db = await getDatabase();
    const pending = await db.getAllAsync<{
      id: string;
      payload: string | null;
    }>("SELECT id,payload FROM meals WHERE dirty=1");
    for (let i = 0; i < pending.length; i += 100) {
      const batch = pending.slice(i, i + 100);
      await api.post(
        "nutrition/sync",
        {
          entries: batch.flatMap((r) =>
            r.payload ? [JSON.parse(r.payload)] : [],
          ),
          removed: batch.filter((r) => !r.payload).map((r) => r.id),
        },
        checkOwner(owner),
      );
      checkOwner(owner);
      // Never acknowledge an edit made while this request was in flight.
      await db.withExclusiveTransactionAsync(async (tx) => {
        for (const row of batch)
          await tx.runAsync(
            "UPDATE meals SET dirty=0 WHERE id=? AND payload IS ?",
            row.id,
            row.payload,
          );
      });
    }
    if (!day) return;
    const { data } = await api.get("nutrition/daily", {
      ...checkOwner(owner),
      params: { day },
    });
    checkOwner(owner);
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync("DELETE FROM meals WHERE day=? AND dirty=0", day);
      for (const entry of data.data.entries as NutritionEntry[])
        await tx.runAsync(
          "INSERT OR IGNORE INTO meals VALUES(?,?,?,0)",
          entry.id,
          day,
          JSON.stringify(entry),
        );
    });
    if (data.data.goals) await updateGoals(owner, data.data.goals);
  });
}

export function totals(rows: NutritionEntry[]) {
  return rows.reduce(
    (a, r) => ({
      calories: a.calories + r.calories * r.servings,
      protein: a.protein + r.protein_g * r.servings,
      carbs: a.carbs + r.carbs_g * r.servings,
      fat: a.fat + r.fat_g * r.servings,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}
