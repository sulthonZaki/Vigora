// Run against an isolated test server. Creates disposable accounts, never uses the app's configured URL.
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { randomUUID } = require("node:crypto");
const ts = require("typescript");
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");

global.__DEV__ = true;
process.env.EXPO_PUBLIC_API_URL = "http://127.0.0.1:18745/api/v1";

const storage = new Map();
const databases = new Map();
const modules = new Map([
  [
    "expo-secure-store",
    {
      setItemAsync: async (k, v) => storage.set(k, v),
      getItemAsync: async (k) => storage.get(k),
      deleteItemAsync: async (k) => storage.delete(k),
    },
  ],
  [
    "@react-native-google-signin/google-signin",
    { GoogleSignin: { signOut: async () => {} } },
  ],
  [
    "expo-sqlite",
    {
      openDatabaseAsync: async (file) => {
        if (!databases.has(file))
          databases.set(file, new DatabaseSync(":memory:"));
        const db = databases.get(file);
        return {
          async withExclusiveTransactionAsync(callback) {
            db.exec("BEGIN IMMEDIATE");
            try {
              await callback(this);
              db.exec("COMMIT");
            } catch (error) {
              db.exec("ROLLBACK");
              throw error;
            }
          },
          execAsync: async (sql) => db.exec(sql),
          runAsync: async (sql, ...args) => db.prepare(sql).run(...args),
          getFirstAsync: async (sql, ...args) => db.prepare(sql).get(...args),
          getAllAsync: async (sql, ...args) => db.prepare(sql).all(...args),
        };
      },
    },
  ],
]);

// Use the app's actual HTTP, session and SQL code with in-memory native adapters.
function load(file) {
  if (modules.has(file)) return modules.get(file);
  const filename = file + ".ts";
  const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const exports = {};
  modules.set(file, exports);
  const localRequire = createRequire(filename);
  function resolve(id) {
    if (id.startsWith("."))
      return load(path.resolve(path.dirname(filename), id));
    return modules.get(id) ?? localRequire(id);
  }
  new Function("require", "exports", code)(resolve, exports);
  return exports;
}

async function test() {
  const source = (folder) => load(path.resolve(__dirname, "../src", folder));
  const auth = source("services/auth");
  const session = source("stores/session");
  const profile = source("data/profile");
  const journal = source("data/nutrition");
  const email = randomUUID() + "@example.org";
  const password = randomUUID();
  const input = {
    name: "Alex",
    email,
    password,
    password_confirmation: password,
  };
  assert.equal(await auth.authenticate("register", input), "/profile-setup");
  const owner = session.currentAccount().id;
  await profile.saveProfile({
    owner_id: owner,
    name: "Alex",
    weight_kg: 68,
    height_cm: 175,
    age: 26,
    experience: "intermediate",
  });
  assert.equal(await auth.restoreSession(), "/goal");
  await profile.saveGoal(owner, "build_muscle");
  assert.equal(await auth.restoreSession(), "/workout-preferences");
  await profile.saveWorkoutPreference(owner, "ppl", 4, "gym");
  assert.equal(await auth.restoreSession(), "/nutrition-target");
  await profile.saveNutritionTarget(owner, 2300, 100, 260, 60);
  assert.equal(await auth.restoreSession(), "/home");
  const day = "2027-01-01";
  const oldJournal = new DatabaseSync(":memory:");
  databases.set("journal-" + owner + ".db", oldJournal);
  oldJournal.exec(`CREATE TABLE nutrition_entries(id TEXT PRIMARY KEY, food_name TEXT, serving_label TEXT, servings REAL, calories REAL, protein_g REAL, carbs_g REAL, fat_g REAL, logged_on TEXT, created_at TEXT);
  INSERT INTO nutrition_entries VALUES ('legacy','Tempe','100 g',0.5,200,20,8,10,'2025-01-01','2025-01-01T01:00:00.000Z');`);
  const previous = await journal.getNutritionEntries("2025-01-01");
  assert.equal(previous[0].category, "other");
  assert.equal(previous[0].servings, 0.5);
  await journal.addWaterAmount(day, -250);
  assert.equal(await journal.getWaterAmount(day), 0);
  await journal.addWaterAmount(day, 250);
  await journal.addNutritionEntry({
    food_name: "Nasi",
    serving_label: "porsi",
    servings: 1,
    calories: 100,
    protein_g: 2,
    carbs_g: 20,
    fat_g: 1,
    logged_on: day,
  });
  const dashboard = source("services/dashboard");
  const progress = source("data/progress");
  const workouts = source("data/workout");
  await workouts.getWorkoutHistory(owner);
  const db = databases.get("vigora.db");
  db.prepare(
    "INSERT INTO workout_sessions (id,owner_id,title,started_at,finished_at,duration_seconds) VALUES (?,?,?,?,?,?)",
  ).run(
    "test-session",
    owner,
    "Full Body",
    "2027-01-01T08:30:00.000Z",
    "2027-01-01T09:00:00.000Z",
    1800,
  );
  await progress.addWeightEntry(owner, 69.5, day);
  await dashboard.setWeightTarget(owner, 72);
  const food = (await journal.getNutritionEntries(day))[0];
  await journal.updateNutritionServings(food.id, 1.5);
  for (let i = 0; i < 2; i++) {
    const result = await dashboard.refreshDashboard(owner, day);
    assert.equal(result.cached, false);
    assert.equal(result.data.weekly_seconds, 1800);
    assert.equal(result.data.sessions, 1);
    assert.equal(result.data.active_days, 1);
    assert.equal(result.data.nutrition.calories, 150);
    assert.equal(result.data.nutrition.water_ml, 250);
    assert.equal(result.data.weight_kg, 69.5);
    assert.equal(result.data.target_weight_kg, 72);
  }
  const api = source("services/api").default;
  const fail = api.interceptors.request.use(() => {
    throw new Error("offline");
  });
  try {
    assert.equal((await dashboard.refreshDashboard(owner, day)).cached, true);
    await assert.rejects(dashboard.refreshDashboard(owner, "2027-01-02"));
  } finally {
    api.interceptors.request.eject(fail);
  }
  const meals = source("services/nutrition");
  await meals.syncMeals(owner, "2025-01-01");
  assert.equal(meals.totals(await journal.getNutritionEntries("2025-01-01")).calories, 100);
  console.log("PASS legacy journal import and remote reload");
  const catalog = await meals.catalog(owner);
  assert.equal(catalog.find((f) => f.food_name === "Nasi").calories, 180);
  await meals.syncMeals(owner, day);
  assert.equal((await journal.getNutritionEntries(day)).length, 1);
  await meals.saveGoals(owner, {
    calorie_target: 2200,
    protein_target: 110,
    carb_target: 250,
    fat_target: 65,
  });
  assert.equal((await profile.getProfile(owner)).calorie_target, 2200);
  const mealOffline = api.interceptors.request.use(() => {
    throw Error("offline");
  });
  await journal.editNutritionEntry({
    ...food,
    category: "breakfast",
    servings: 0.75,
  });
  await assert.rejects(meals.syncMeals(owner, day));
  assert.equal(
    meals.totals(await journal.getNutritionEntries(day)).calories,
    75,
  );
  api.interceptors.request.eject(mealOffline);
  await meals.syncMeals(owner, day);
  assert.equal(
    (await journal.getNutritionEntries(day))[0].category,
    "breakfast",
  );
  await journal.deleteNutritionEntry(food.id);
  await meals.syncMeals(owner, day);
  assert.equal((await journal.getNutritionEntries(day)).length, 0);
  assert.equal(
    (await dashboard.refreshDashboard(owner, day)).data.nutrition.calories,
    0,
  );
  await journal.addNutritionEntry({ ...food, servings: 1.5 });
  await meals.syncMeals(owner, day);
  const planner = source("services/planner");
  assert.equal(planner.notificationDay(7), 1);
  assert.equal(planner.notificationDay(1), 2);
  db.exec(
    "CREATE TABLE weekly_workout_plans(owner_id TEXT,weekday TEXT,title TEXT,exercise_ids TEXT)",
  );
  db.prepare("INSERT INTO weekly_workout_plans VALUES (?,?,?,?)").run(
    owner,
    "Senin",
    "Push",
    JSON.stringify(["push-up"]),
  );
  assert.equal((await planner.readWeek(owner))[0].title, "Push");
  await planner.syncWeek(owner);
  const scheduled = {
    weekday: 7,
    title: "Upper",
    exercises: ["curl"],
    reminder: "17:30",
  };
  const disconnected = api.interceptors.request.use(() => {
    throw new Error("offline");
  });
  try {
    await planner.saveDay(owner, scheduled);
    await assert.rejects(planner.syncWeek(owner));
    assert.equal((await planner.readWeek(owner))[1].reminder, "17:30");
  } finally {
    api.interceptors.request.eject(disconnected);
  }
  await planner.syncWeek(owner);
  await planner.syncWeek(owner);
  assert.equal((await api.get("workout-schedules")).data.data.length, 2);
  let permitted = false;
  const scheduledAlerts = new Map();
  modules.set("react-native", { Platform: { OS: "android" } });
  modules.set("expo-notifications", {
    setNotificationHandler() {},
    AndroidImportance: { DEFAULT: 3, NONE: 0 },
    SchedulableTriggerInputTypes: { WEEKLY: "weekly" },
    setNotificationChannelAsync: async () => {},
    getNotificationChannelAsync: async () => ({ importance: 3 }),
    getPermissionsAsync: async () => ({ granted: permitted }),
    getAllScheduledNotificationsAsync: async () => [
      ...scheduledAlerts.values(),
    ],
    scheduleNotificationAsync: async (item) => {
      assert.equal(scheduledAlerts.has(item.identifier), false);
      scheduledAlerts.set(item.identifier, item);
    },
    cancelScheduledNotificationAsync: async (id) => scheduledAlerts.delete(id),
  });
  const reminders = source("services/reminders");
  assert.equal(await reminders.reconcile(), false);
  assert.equal(scheduledAlerts.size, 0);
  permitted = true;
  await reminders.reconcile();
  await reminders.reconcile();
  assert.equal(scheduledAlerts.size, 1);
  const trigger = [...scheduledAlerts.values()][0].trigger;
  assert.deepEqual(
    [trigger.weekday, trigger.hour, trigger.minute],
    [1, 17, 30],
  );
  await planner.saveDay(owner, planner.emptyDay(7));
  await reminders.reconcile();
  assert.equal(scheduledAlerts.size, 0);
  await planner.syncWeek(owner);
  assert.equal((await planner.readWeek(owner))[1].reminder, null);
  await planner.saveDay(owner, planner.emptyDay(1), true);
  await planner.syncWeek(owner);
  assert.equal((await planner.readWeek(owner)).length, 1);
  console.log(
    "PASS weekly import, offline retry, deduplication, rest and removal",
  );
  const training = source("services/training");
  db.prepare(
    "INSERT INTO workout_sessions (id,owner_id,title,started_at) VALUES (?,?,?,?)",
  ).run("old-draft", owner, "Phase 3", new Date().toISOString());
  db.prepare(
    "INSERT INTO workout_sets (id,session_id,exercise_name,set_number,reps,weight_kg,completed) VALUES (?,?,?,?,?,?,?)",
  ).run("old-set", "old-draft", "Push-up", 1, 10, 0, 1);
  const restored = await training.resume(owner);
  assert.equal(restored.sets[0].reps, 10);
  await training.discard(owner, restored);
  assert.equal(await training.resume(owner), null);
  assert.equal(
    db
      .prepare("SELECT count(*) AS count FROM workout_sets WHERE id='old-set'")
      .get().count,
    0,
  );
  const plan = {
    id: training.uid(),
    title: "Test day",
    exercises: ["bench-press", "curl"],
  };
  const draft = {
    id: training.uid(),
    title: plan.title,
    started_at: new Date(Date.now() - 60000).toISOString(),
    finished_at: null,
    notes: "A",
    duration_seconds: 0,
    restLength: 60,
    restUntil: Date.now() + 30000,
    sets: [
      { exercise_name: "Bench Press", reps: 8, weight_kg: 20.5, completed: 1 },
      { exercise_name: "Bench Press", reps: 12, weight_kg: 30, completed: 0 },
      { exercise_name: "Dumbbell Curl", reps: 10, weight_kg: 5, completed: 1 },
    ],
  };
  const offline = api.interceptors.request.use(() => {
    throw new Error("offline");
  });
  try {
    await training.savePlan(owner, plan);
    await Promise.all([
      training.persist(owner, draft),
      training.persist(owner, { ...draft, notes: "last change" }),
    ]);
    const resumed = await training.resume(owner);
    assert.equal(resumed.notes, "last change");
    assert.equal(resumed.restUntil, draft.restUntil);
    assert.deepEqual(training.totals(resumed.sets), {
      exercises: 2,
      count: 2,
      reps: 18,
      volume: 214,
    });
    await training.finish(owner, resumed);
    assert.equal(await training.resume(owner), null);
    await assert.rejects(training.finish(owner, resumed));
    await assert.rejects(training.syncTraining(owner));
    assert.equal((await training.readTraining(owner)).plans.length, 1);
  } finally {
    api.interceptors.request.eject(offline);
  }
  await training.syncTraining(owner);
  await training.syncTraining(owner);
  const logs = (await api.get("workouts")).data.data;
  assert.equal(logs.length, 1);
  assert.equal(logs[0].volume_kg, 214);
  assert.equal(logs[0].notes, "last change");
  assert.equal(training.records(logs[0], []).length, 2);
  assert.equal(
    training.records(
      {
        ...logs[0],
        finished_at: "2099-01-01",
        sets: logs[0].sets.map((item) => ({ ...item })),
      },
      logs,
    ).length,
    0,
  );
  assert.equal(
    (await training.readTraining(owner)).history.filter(
      (item) => item.id === draft.id,
    ).length,
    1,
  );
  await training.savePlan(owner, { ...plan, title: "Updated" });
  await training.syncTraining(owner);
  assert.equal((await api.get("workout-plans")).data.data[0].title, "Updated");
  await training.savePlan(owner, plan, true);
  await training.syncTraining(owner);
  assert.equal((await api.get("workout-plans")).data.data.length, 0);
  assert.equal((await api.get("exercises")).data.data.length, 22);
  console.log(
    "PASS draft resume, offline finish, volume, records, upload retries, plans and catalog",
  );
  const analysis = source("services/progress");
  assert.equal(analysis.validDate("2024-02-29"), true);
  assert.equal(analysis.validDate("2025-02-29"), false);
  assert.equal(analysis.validDate("2025-04-31"), false);
  assert.equal(analysis.firstDay("7 hari", "2024-03-01"), "2024-02-24");
  assert.equal(analysis.firstDay("30 hari", "2024-03-01"), "2024-02-01");
  assert.equal(analysis.firstDay("3 bulan", "2024-05-31"), "2024-03-01");
  assert.equal(analysis.firstDay("1 tahun", "2024-02-29"), "2023-03-01");
  const stats = analysis.trainingStats(
    logs,
    "2000-01-01",
    "2099-01-01",
    "Bench Press",
  );
  assert.equal(stats.volume, 214);
  assert.equal(stats.strength[0].value, 20.5);
  assert.equal(stats.sessions, 1);
  await progress.addBody(owner, "2024-02-29", { chest: 90, waist: 78.5 });
  await progress.addPersonalRecord(owner, "Bench Press", 27.5, 8, "2024-02-29");
  await analysis.syncProgress(owner);
  await analysis.syncProgress(owner);
  const remote = (await api.get("progress/overview")).data;
  assert.equal(
    remote.entries.filter((item) => item.kind === "record").length,
    1,
  );
  assert.equal(
    remote.entries.find((item) => item.kind === "measure").cm.waist,
    78.5,
  );
  db.exec("DELETE FROM body_sizes; DELETE FROM progress_sent;");
  await analysis.syncProgress(owner);
  const measure = (await progress.getBody(owner))[0];
  assert.equal(measure.cm.chest, 90);
  await progress.removeProgress(owner, measure.id, "body_sizes");
  await analysis.syncProgress(owner);
  assert.equal(
    (await api.get("progress/overview")).data.removed[0],
    measure.id,
  );
  console.log("PASS progress ranges, strength, remote restore and deletion");
  assert.equal(await auth.logout(), true);
  assert.equal(storage.size, 0);
  await auth.authenticate("register", {
    ...input,
    email: randomUUID() + "@example.org",
  });
  assert.equal(await journal.getWaterAmount(day), 0);
  assert.equal((await journal.getNutritionEntries(day)).length, 0);
  assert.equal(
    (await training.readTraining(session.currentAccount().id)).history.length,
    0,
  );
  await assert.rejects(training.syncTraining(owner));
  assert.equal((await api.get("progress/overview")).data.entries.length, 0);
  await assert.rejects(profile.saveGoal(owner, "strength"));
  await auth.logout();
  databases.get("vigora.db").exec("DELETE FROM profiles");
  assert.equal(await auth.authenticate("login", { email, password }), "/home");
  assert.equal((await profile.getProfile(owner)).workout_days, 4);
  assert.equal((await journal.getNutritionEntries(day)).length, 1);
  assert.equal(await journal.getWaterAmount(day), 250);
  await auth.logout();
  const theme = source("theme/tokens");
  await theme.setTheme("light");
  theme.useTheme.setState({ mode: "dark" });
  await theme.restoreTheme();
  assert.equal(theme.useTheme.getState().mode, "light");
  await theme.setTheme("dark");
  await theme.restoreTheme();
  assert.equal(theme.useTheme.getState().mode, "dark");
  console.log(
    "PASS dashboard, portions, repeated sync, offline snapshot, theme persistence",
  );
  console.log(
    "PASS registration, onboarding, restore, account isolation, remote profile recovery, logout",
  );
}
test().catch((error) => {
  console.error(
    error.response?.status ?? error.name,
    error.response?.data?.message ?? error.message,
  );
  process.exitCode = 1;
});
