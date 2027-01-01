import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import * as SQLite from "expo-sqlite";
import {
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  Action,
  Card,
  Heading,
  IconBox,
  font,
  label,
  number,
  ProfilePage,
  Section,
  useDashboardStyles,
} from "../../components/Dashboard";
import { VigoraIcon } from "../../components/VigoraIcon";
import { useColors, themedStyles } from "../../theme/tokens";

type Exercise = {
  id: string;
  name: string;
  muscle: string;
  equipment: string;
  steps: string[];
};

type WorkoutDay = {
  day: string;
  title: string;
  exerciseIds: string[];
};

type WorkoutDayRow = {
  weekday: string;
  title: string;
  exercise_ids: string;
};

const exercises: Exercise[] = [
  {
    id: "push-up",
    name: "Push-up",
    muscle: "Dada",
    equipment: "Tanpa alat",
    steps: [
      "Posisikan tangan sedikit lebih lebar dari bahu.",
      "Jaga badan tetap segaris saat menurunkan dada.",
      "Dorong lantai untuk kembali ke posisi awal.",
    ],
  },
  {
    id: "dumbbell-bench-press",
    name: "Dumbbell Bench Press",
    muscle: "Dada",
    equipment: "Dumbbell dan bangku",
    steps: [
      "Berbaring di bangku dengan telapak kaki menapak.",
      "Turunkan dumbbell ke sisi dada secara terkontrol.",
      "Dorong kedua dumbbell ke atas dan kembali ke posisi awal.",
    ],
  },
  {
    id: "one-arm-dumbbell-row",
    name: "One-arm Dumbbell Row",
    muscle: "Punggung",
    equipment: "Dumbbell dan bangku",
    steps: [
      "Tumpukan satu tangan pada bangku dan pegang dumbbell dengan tangan lain.",
      "Tarik siku ke arah pinggul tanpa memutar badan.",
      "Turunkan dumbbell perlahan, lalu ulangi pada sisi lain.",
    ],
  },
  {
    id: "lat-pulldown",
    name: "Lat Pulldown",
    muscle: "Punggung",
    equipment: "Mesin kabel",
    steps: [
      "Duduk dengan paha tertahan bantalan, lalu genggam batang.",
      "Tarik batang ke arah dada atas sambil mengarahkan siku ke bawah.",
      "Kembalikan batang perlahan tanpa mengayunkan badan.",
    ],
  },
  {
    id: "bodyweight-squat",
    name: "Bodyweight Squat",
    muscle: "Kaki",
    equipment: "Tanpa alat",
    steps: [
      "Berdiri dengan kaki kira-kira selebar bahu.",
      "Tekuk pinggul dan lutut sambil menjaga telapak kaki tetap menapak.",
      "Dorong lantai dengan kedua kaki untuk kembali berdiri.",
    ],
  },
  {
    id: "glute-bridge",
    name: "Glute Bridge",
    muscle: "Bokong",
    equipment: "Tanpa alat",
    steps: [
      "Telentang dengan lutut tertekuk dan telapak kaki menapak.",
      "Angkat pinggul hingga bahu, pinggul, dan lutut membentuk garis.",
      "Turunkan pinggul secara terkontrol.",
    ],
  },
  {
    id: "dumbbell-shoulder-press",
    name: "Dumbbell Shoulder Press",
    muscle: "Bahu",
    equipment: "Dumbbell",
    steps: [
      "Mulai dengan dumbbell di sisi bahu dan kaki menapak.",
      "Dorong dumbbell ke atas sambil menjaga badan tetap stabil.",
      "Turunkan kembali ke posisi awal secara terkontrol.",
    ],
  },
  {
    id: "dead-bug",
    name: "Dead Bug",
    muscle: "Otot inti",
    equipment: "Tanpa alat",
    steps: [
      "Telentang dengan lengan mengarah ke atas dan lutut ditekuk.",
      "Turunkan satu lengan dan kaki yang berlawanan secara perlahan.",
      "Kembali ke posisi awal sambil menjaga punggung bawah stabil, lalu ganti sisi.",
    ],
  },
];

const weekdays = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];

const muscles = [
  "Semua",
  ...new Set(exercises.map((exercise) => exercise.muscle)),
];

const equipmentOptions = [
  "Semua",
  ...new Set(exercises.map((exercise) => exercise.equipment)),
];

let plannerDatabase: Promise<SQLite.SQLiteDatabase> | undefined;

function getPlannerDatabase() {
  if (!plannerDatabase) {
    plannerDatabase = SQLite.openDatabaseAsync("vigora.db")
      .then(async (database) => {
        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS weekly_workout_plans (
            owner_id TEXT NOT NULL,
            weekday TEXT NOT NULL,
            title TEXT NOT NULL,
            exercise_ids TEXT NOT NULL,
            PRIMARY KEY (owner_id, weekday)
          );
        `);

        return database;
      })
      .catch((error) => {
        plannerDatabase = undefined;
        throw error;
      });
  }

  return plannerDatabase;
}

function Filter({
  title,
  options,
  selected,
  onChange,
}: {
  title: string;
  options: string[];
  selected: string;
  onChange: (option: string) => void;
}) {
  const styles=useStyles();
  const s=useDashboardStyles();

  return (
    <View style={styles.filter}>
      <Text style={s.rowTitle}>{title}</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.options}
        keyboardShouldPersistTaps="handled"
      >
        {options.map((option) => {
          const active = option === selected;

          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${title}: ${option}`}
              onPress={() => onChange(option)}
              style={[styles.chip, active && styles.activeChip]}
            >
              <Text style={active ? s.link : s.secondary}>{option}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function WeeklyPlanner({ ownerId }: { ownerId: string }) {
  const colors=useColors();
  const styles=useStyles();
  const s=useDashboardStyles();

  const [day, setDay] = useState("Senin");
  const [week, setWeek] = useState<WorkoutDay[] | null>(null);
  const [draft, setDraft] = useState<WorkoutDay | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadError(false);

    async function loadWeek() {
      try {
        const database = await getPlannerDatabase();

        const rows = await database.getAllAsync<WorkoutDayRow>(
          `SELECT weekday, title, exercise_ids
           FROM weekly_workout_plans
           WHERE owner_id = ?`,
          ownerId,
        );

        const nextWeek = rows.map((row): WorkoutDay => {
          const ids: unknown = JSON.parse(row.exercise_ids);

          return {
            day: row.weekday,
            title: row.title,
            exerciseIds: Array.isArray(ids)
              ? ids.filter((id): id is string => typeof id === "string")
              : [],
          };
        });

        if (active) setWeek(nextWeek);
      } catch {
        if (active) setLoadError(true);
      }
    }

    void loadWeek();

    return () => {
      active = false;
    };
  }, [ownerId, loadAttempt]);

  async function saveDay(nextDay: WorkoutDay) {
    if (saving) return;

    Keyboard.dismiss();
    setSaving(true);

    try {
      const database = await getPlannerDatabase();

      await database.runAsync(
        `INSERT INTO weekly_workout_plans
           (owner_id, weekday, title, exercise_ids)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(owner_id, weekday) DO UPDATE SET
           title = excluded.title,
           exercise_ids = excluded.exercise_ids`,
        ownerId,
        nextDay.day,
        nextDay.title,
        JSON.stringify(nextDay.exerciseIds),
      );

      setWeek((current) => [
        ...(current ?? []).filter((entry) => entry.day !== nextDay.day),
        nextDay,
      ]);
      setDraft(null);
    } catch {
      Alert.alert("Jadwal gagal disimpan", "Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  if (loadError) {
    return (
      <Card>
        <Text style={s.secondary}>Jadwal gagal dimuat.</Text>
        <Action
          text="Coba lagi"
          onPress={() => setLoadAttempt((count) => count + 1)}
        />
      </Card>
    );
  }

  if (!week) {
    return <Text style={s.secondary}>Memuat jadwal…</Text>;
  }

  if (draft) {
    return (
      <Card>
        <Text style={s.sectionTitle}>{draft.day}</Text>

        <Text style={s.rowTitle}>Nama sesi</Text>
        <TextInput
          accessibilityLabel="Nama sesi"
          value={draft.title}
          onChangeText={(title) =>
            setDraft((current) => (current ? { ...current, title } : null))
          }
          placeholder="Contoh: Push, Upper, atau Full Body"
          placeholderTextColor={colors.textSecondary}
          editable={!saving}
          returnKeyType="done"
          style={styles.search}
        />

        <Text style={s.rowTitle}>Pilih gerakan</Text>

        {exercises.map((exercise) => {
          const checked = draft.exerciseIds.includes(exercise.id);

          return (
            <Pressable
              key={exercise.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked, disabled: saving }}
              disabled={saving}
              style={[s.row, checked && s.tintCard]}
              onPress={() => {
                setDraft((current) => {
                  if (!current) return null;

                  const selected = current.exerciseIds.includes(exercise.id);
                  const exerciseIds = selected
                    ? current.exerciseIds.filter((id) => id !== exercise.id)
                    : [...current.exerciseIds, exercise.id];

                  return { ...current, exerciseIds };
                });
              }}
            >
              <Text style={s.link}>{checked ? "✓" : "○"}</Text>

              <View style={styles.info}>
                <Text style={s.rowTitle}>{exercise.name}</Text>
                <Text style={s.secondary}>
                  {exercise.muscle} · {exercise.equipment}
                </Text>
              </View>
            </Pressable>
          );
        })}

        <Action
          text={saving ? "Menyimpan…" : "Simpan jadwal"}
          onPress={() => {
            if (saving) return;

            const title = draft.title.trim();

            if (!title || draft.exerciseIds.length === 0) {
              Alert.alert(
                "Lengkapi sesi",
                "Isi nama sesi dan pilih minimal satu gerakan.",
              );
              return;
            }

            void saveDay({ ...draft, title });
          }}
        />

        <Action
          text="Batal"
          secondary
          onPress={() => {
            if (!saving) setDraft(null);
          }}
        />
      </Card>
    );
  }

  const currentDay = week.find((entry) => entry.day === day);

  return (
    <Card>
      <Filter
        title="Hari"
        options={weekdays}
        selected={day}
        onChange={setDay}
      />

      <Text style={s.sectionTitle}>
        {currentDay
          ? currentDay.title || "Hari istirahat"
          : "Belum dijadwalkan"}
      </Text>

      {currentDay?.exerciseIds.map((id, index) => (
        <Text key={id} style={s.secondary}>
          {index + 1}.{" "}
          {exercises.find((exercise) => exercise.id === id)?.name ?? id}
        </Text>
      ))}

      <Action
        text={currentDay?.title ? "Edit sesi" : "Atur sesi"}
        onPress={() => {
          if (!saving) {
            setDraft(currentDay ?? { day, title: "", exerciseIds: [] });
          }
        }}
      />

      {(!currentDay || currentDay.title !== "") && (
        <Action
          text={saving ? "Menyimpan…" : "Jadikan hari istirahat"}
          secondary
          onPress={() => {
            void saveDay({ day, title: "", exerciseIds: [] });
          }}
        />
      )}
    </Card>
  );
}

export default function WorkoutScreen() {
  const colors=useColors();
  const styles=useStyles();
  const s=useDashboardStyles();

  const router = useRouter();
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState("Semua");
  const [equipment, setEquipment] = useState("Semua");
  const [openId, setOpenId] = useState<string | null>(null);

  const search = query.trim().toLowerCase();

  const results = exercises.filter((exercise) => {
    const searchable =
      `${exercise.name} ${exercise.muscle} ${exercise.equipment}`.toLowerCase();

    return (
      searchable.includes(search) &&
      (muscle === "Semua" || exercise.muscle === muscle) &&
      (equipment === "Semua" || exercise.equipment === equipment)
    );
  });

  return (
    <ProfilePage>
      {(profile) => (
        <>
          <Heading title="Workout" />
          <Action text="Mulai workout session" icon="workout" onPress={() => router.push('/workout-session')} />

          <Card tint>
            <View style={s.row}>
              <IconBox name="workout" />

              <View style={styles.info}>
                <Text style={s.sectionTitle}>
                  {label(profile.workout_program)}
                </Text>
                <Text style={s.secondary}>
                  {number(profile.workout_days)} hari/minggu ·{" "}
                  {label(profile.equipment)}
                </Text>
              </View>
            </View>
          </Card>

          <Section title="Workout Planner" />
          <WeeklyPlanner key={profile.owner_id} ownerId={profile.owner_id} />

          <Section title="Exercise Library" />

          <TextInput
            accessibilityLabel="Cari gerakan"
            value={query}
            onChangeText={setQuery}
            placeholder="Cari gerakan, otot, atau alat"
            placeholderTextColor={colors.textSecondary}
            autoCorrect={false}
            returnKeyType="search"
            style={styles.search}
          />

          <Filter
            title="Target otot"
            options={muscles}
            selected={muscle}
            onChange={setMuscle}
          />

          <Filter
            title="Peralatan"
            options={equipmentOptions}
            selected={equipment}
            onChange={setEquipment}
          />

          <Text style={s.secondary}>{results.length} gerakan</Text>

          {results.length === 0 && (
            <Card>
              <Text style={s.secondary}>Coba kata kunci atau filter lain.</Text>
            </Card>
          )}

          {results.map((exercise) => {
            const expanded = openId === exercise.id;

            return (
              <Card key={exercise.id}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  onPress={() =>
                    setOpenId((current) =>
                      current === exercise.id ? null : exercise.id,
                    )
                  }
                  style={s.row}
                >
                  <IconBox name="book" />

                  <View style={styles.info}>
                    <Text style={s.rowTitle}>{exercise.name}</Text>
                    <Text style={s.secondary}>
                      {exercise.muscle} · {exercise.equipment}
                    </Text>
                  </View>

                  <View style={expanded && styles.openIcon}>
                    <VigoraIcon
                      name="chevron"
                      size={18}
                      color={colors.textSecondary}
                    />
                  </View>
                </Pressable>

                {expanded && (
                  <View style={styles.steps}>
                    <View style={s.divider} />
                    <Text style={s.rowTitle}>Panduan gerakan</Text>

                    {exercise.steps.map((step, index) => (
                      <Text key={step} style={s.secondary}>
                        {index + 1}. {step}
                      </Text>
                    ))}
                  </View>
                )}
              </Card>
            );
          })}
        </>
      )}
    </ProfilePage>
  );
}

const useStyles = themedStyles(colors=>StyleSheet.create({
  search: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
    color: colors.ink,
    paddingHorizontal: 14,
    fontFamily: font.regular,
    fontSize: 14,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  filter: {
    gap: 6,
  },
  options: {
    gap: 8,
  },
  chip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  activeChip: {
    backgroundColor: colors.tint,
    borderColor: colors.tealText,
  },
  openIcon: {
    transform: [{ rotate: "90deg" }],
  },
  steps: {
    gap: 8,
  },
}));
