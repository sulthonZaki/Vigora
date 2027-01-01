import {
  workoutDb,
  type WorkoutSession,
  type WorkoutSet,
} from "../data/workout";
import { currentAccount } from "../stores/session";
import api from "./api";

export type Plan = { id: string; title: string; exercises: string[] };
export type Entry = Pick<
  WorkoutSet,
  "exercise_name" | "reps" | "weight_kg" | "completed"
>;
export type Log = Omit<WorkoutSession, "owner_id"> & { sets: Entry[] };
export type Draft = Log & { restUntil: number; restLength: number };
export const uid = () =>
  "w-" + Date.now() + "-" + Math.random().toString(36).slice(2);
export const blank = (exercise_name: string): Entry => ({
  exercise_name,
  reps: 0,
  weight_kg: 0,
  completed: 0,
});

export function totals(sets: Entry[]) {
  const done = sets.filter((set) => set.completed);
  return {
    exercises: new Set(done.map((set) => set.exercise_name)).size,
    count: done.length,
    reps: done.reduce((sum, item) => sum + item.reps, 0),
    volume:
      Math.round(
        done.reduce((sum, item) => sum + item.reps * item.weight_kg, 0) * 100,
      ) / 100,
  };
}

export function records(log: Log, history: Log[]) {
  const best = new Map<string, Entry>();
  function track(set: Entry) {
    const previous = best.get(set.exercise_name);
    if (
      set.completed &&
      (!previous ||
        set.weight_kg > previous.weight_kg ||
        (set.weight_kg === previous.weight_kg && set.reps > previous.reps))
    )
      best.set(set.exercise_name, set);
  }
  for (const older of history)
    if (older.finished_at && older.finished_at < (log.finished_at ?? ""))
      older.sets.forEach(track);
  log.sets.forEach(track);
  return [...best.values()].filter((item) => log.sets.includes(item));
}

export function checkOwner(owner: string) {
  const account = currentAccount();
  if (account?.id !== owner) throw new Error("Sesi akun berubah.");
  return { headers: { Authorization: "Bearer " + account.token } };
}

// Serialize changes so an older keystroke cannot overwrite the final saved session.
let pending: Promise<unknown> = Promise.resolve();
function enqueue<T>(write: () => Promise<T>) {
  const next = pending.then(write, write);
  pending = next.catch(() => undefined);
  return next;
}

export async function resume(owner: string): Promise<Draft | null> {
  await pending;
  const db = await workoutDb();
  const saved = await db.getFirstAsync<{ payload: string }>(
    "SELECT payload FROM workout_drafts WHERE owner_id=?",
    owner,
  );
  if (saved) return JSON.parse(saved.payload);
  // Phase 3 stored unfinished sessions directly in workout_sessions.
  const old = await db.getFirstAsync<WorkoutSession>(
    "SELECT * FROM workout_sessions WHERE owner_id=? AND finished_at IS NULL ORDER BY started_at DESC LIMIT 1",
    owner,
  );
  if (!old) return null;
  const sets = await db.getAllAsync<Entry>(
    "SELECT exercise_name,reps,weight_kg,completed FROM workout_sets WHERE session_id=? ORDER BY rowid",
    old.id,
  );
  return { ...old, sets, restUntil: 0, restLength: 90 };
}

export function persist(owner: string, draft: Draft) {
  return enqueue(async () => {
    const db = await workoutDb();
    await db.runAsync(
      "INSERT INTO workout_drafts(owner_id,payload) VALUES(?,?) ON CONFLICT(owner_id) DO UPDATE SET payload=excluded.payload",
      owner,
      JSON.stringify(draft),
    );
  });
}

export function discard(owner: string, draft: Draft) {
  return enqueue(async () => {
    const db = await workoutDb();
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync(
        "DELETE FROM workout_sets WHERE session_id IN (SELECT id FROM workout_sessions WHERE id=? AND owner_id=? AND finished_at IS NULL)",
        draft.id,
        owner,
      );
      await tx.runAsync(
        "DELETE FROM workout_sessions WHERE id=? AND owner_id=? AND finished_at IS NULL",
        draft.id,
        owner,
      );
      await tx.runAsync("DELETE FROM workout_drafts WHERE owner_id=?", owner);
    });
  });
}

export function finish(owner: string, draft: Draft) {
  return enqueue(async () => {
    if (
      !draft.title.trim() ||
      !draft.sets.some((item) => item.completed) ||
      draft.sets.some((item) => item.completed && !item.reps)
    )
      throw new Error("Selesaikan minimal satu set.");
    const now = new Date();
    const log: Log = {
      id: draft.id,
      title: draft.title.trim(),
      started_at: draft.started_at,
      finished_at: now.toISOString(),
      duration_seconds: Math.max(
        0,
        Math.floor((now.getTime() - Date.parse(draft.started_at)) / 1000),
      ),
      notes: draft.notes.trim(),
      sets: draft.sets,
    };
    const db = await workoutDb();
    await db.withExclusiveTransactionAsync(async (tx) => {
      const exists = await tx.getFirstAsync<WorkoutSession>(
        "SELECT owner_id,finished_at FROM workout_sessions WHERE id=?",
        draft.id,
      );
      if (exists && (exists.owner_id !== owner || exists.finished_at))
        throw new Error("Sesi tidak aktif.");
      await tx.runAsync(
        "INSERT INTO workout_sessions(id,owner_id,title,started_at,finished_at,duration_seconds,notes) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,finished_at=excluded.finished_at,duration_seconds=excluded.duration_seconds,notes=excluded.notes",
        log.id,
        owner,
        log.title,
        log.started_at,
        log.finished_at,
        log.duration_seconds,
        log.notes,
      );
      await tx.runAsync("DELETE FROM workout_sets WHERE session_id=?", log.id);
      const counts = new Map<string, number>();
      for (const item of log.sets) {
        const index = (counts.get(item.exercise_name) ?? 0) + 1;
        counts.set(item.exercise_name, index);
        await tx.runAsync(
          "INSERT INTO workout_sets(id,session_id,exercise_name,set_number,reps,weight_kg,completed) VALUES(?,?,?,?,?,?,?)",
          uid(),
          log.id,
          item.exercise_name,
          index,
          item.reps,
          item.weight_kg,
          item.completed,
        );
      }
      await tx.runAsync("DELETE FROM workout_drafts WHERE owner_id=?", owner);
    });
    return log;
  });
}

export async function savePlan(owner: string, plan: Plan, remove = false) {
  if (!plan.title.trim() || !plan.exercises.length)
    throw new Error("Program belum lengkap.");
  const db = await workoutDb();
  await db.runAsync(
    "INSERT INTO training_plans(owner_id,id,payload,dirty) VALUES(?,?,?,?) ON CONFLICT(owner_id,id) DO UPDATE SET payload=excluded.payload,dirty=excluded.dirty",
    owner,
    plan.id,
    JSON.stringify(plan),
    remove ? 2 : 1,
  );
}

type Stored = { id: string; payload: string; dirty: number };
async function localLogs(owner: string) {
  const db = await workoutDb();
  const rows = await db.getAllAsync<WorkoutSession>(
    "SELECT * FROM workout_sessions WHERE owner_id=? AND finished_at IS NOT NULL ORDER BY finished_at DESC",
    owner,
  );
  const sets = await db.getAllAsync<WorkoutSet>(
    "SELECT s.* FROM workout_sets s JOIN workout_sessions w ON w.id=s.session_id WHERE w.owner_id=? AND w.finished_at IS NOT NULL ORDER BY s.rowid",
    owner,
  );
  const groups = new Map<string, Entry[]>();
  for (const {
    session_id,
    exercise_name,
    reps,
    completed,
    weight_kg,
  } of sets) {
    const list = groups.get(session_id) ?? [];
    list.push({ exercise_name, reps, completed, weight_kg });
    groups.set(session_id, list);
  }
  return rows.map(
    ({ owner_id, ...row }): Log => ({ ...row, sets: groups.get(row.id) ?? [] }),
  );
}

export async function readTraining(owner: string) {
  const db = await workoutDb();
  const rows = await db.getAllAsync<Stored>(
    "SELECT * FROM training_plans WHERE owner_id=? AND dirty<>2 ORDER BY rowid DESC",
    owner,
  );
  const cached = await db.getFirstAsync<{ payload: string }>(
    "SELECT payload FROM workout_remote WHERE owner_id=?",
    owner,
  );
  const remote: Log[] = cached ? JSON.parse(cached.payload) : [];
  const all = new Map(remote.map((log) => [log.id, log]));
  for (const log of await localLogs(owner)) all.set(log.id, log);
  return {
    plans: rows.map((row) => JSON.parse(row.payload) as Plan),
    history: [...all.values()].sort((a, b) =>
      (b.finished_at ?? "").localeCompare(a.finished_at ?? ""),
    ),
  };
}

async function sync(owner: string) {
  checkOwner(owner);
  const db = await workoutDb();
  const changes = await db.getAllAsync<Stored>(
    "SELECT * FROM training_plans WHERE owner_id=? AND dirty<>0",
    owner,
  );
  for (const row of changes) {
    if (row.dirty === 2)
      await api.delete("workout-plans/" + row.id, checkOwner(owner));
    else
      await api.put(
        "workout-plans/" + row.id,
        JSON.parse(row.payload),
        checkOwner(owner),
      );
  }
  const sent = new Set(
    (
      await db.getAllAsync<{ id: string }>(
        "SELECT id FROM workout_synced WHERE owner_id=?",
        owner,
      )
    ).map((r) => r.id),
  );
  for (const log of await localLogs(owner)) {
    if (
      sent.has(log.id) ||
      !log.sets.some((set) => set.completed) ||
      log.sets.some((set) => set.completed && !set.reps)
    )
      continue;
    await api.put("workouts/" + log.id, log, checkOwner(owner));
    await db.runAsync(
      "INSERT OR IGNORE INTO workout_synced(owner_id,id) VALUES(?,?)",
      owner,
      log.id,
    );
  }
  const [plans, history] = await Promise.all([
    api.get<{ data: Plan[] }>("workout-plans", checkOwner(owner)),
    api.get<{ data: Log[] }>("workouts", checkOwner(owner)),
  ]);
  checkOwner(owner);
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (const row of changes)
      await tx.runAsync(
        "DELETE FROM training_plans WHERE owner_id=? AND id=? AND payload=? AND dirty=?",
        owner,
        row.id,
        row.payload,
        row.dirty,
      );
    await tx.runAsync(
      "DELETE FROM training_plans WHERE owner_id=? AND dirty=0",
      owner,
    );
    for (const plan of plans.data.data)
      await tx.runAsync(
        "INSERT OR IGNORE INTO training_plans(owner_id,id,payload,dirty) VALUES(?,?,?,0)",
        owner,
        plan.id,
        JSON.stringify(plan),
      );
    await tx.runAsync(
      "INSERT INTO workout_remote(owner_id,payload) VALUES(?,?) ON CONFLICT(owner_id) DO UPDATE SET payload=excluded.payload",
      owner,
      JSON.stringify(history.data.data),
    );
  });
}

const syncing = new Map<string, Promise<void>>();
export function syncTraining(owner: string) {
  const task = (syncing.get(owner) ?? Promise.resolve())
    .catch(() => undefined)
    .then(() => sync(owner));
  syncing.set(owner, task);
  const end = () => {
    if (syncing.get(owner) === task) syncing.delete(owner);
  };
  task.then(end, end);
  return task;
}
