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
  assert.equal(await auth.logout(), true);
  assert.equal(storage.size, 0);
  await auth.authenticate("register", {
    ...input,
    email: randomUUID() + "@example.org",
  });
  assert.equal(await journal.getWaterAmount(day), 0);
  assert.equal((await journal.getNutritionEntries(day)).length, 0);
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
