import { useRouter } from "expo-router";
import { useState } from "react";
import { WeeklyPlanner } from "../../features/workout/planner";
import {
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

import { useCatalog } from "../../features/workout/catalog";
import { MuscleMap } from "../../features/workout/muscle-map";
import { TrainingOverview } from "../../features/workout/overview";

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
  const styles = useStyles();
  const s = useDashboardStyles();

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

export default function WorkoutScreen() {
  const colors = useColors();
  const styles = useStyles();
  const s = useDashboardStyles();

  const router = useRouter();
  const exercises = useCatalog();
  const [panel, setPanel] = useState("Gerakan");
  const [level, setLevel] = useState("Semua");
  const muscles = ["Semua", ...new Set(exercises.map((e) => e.muscle))];
  const equipmentOptions = [
    "Semua",
    ...new Set(exercises.map((e) => e.equipment)),
  ];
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
      (level === "Semua" || exercise.level === level) &&
      (muscle === "Semua" || exercise.muscle === muscle) &&
      (equipment === "Semua" || exercise.equipment === equipment)
    );
  });

  return (
    <ProfilePage>
      {(profile) => (
        <>
          <Heading title="Workout" />
          <TrainingOverview
            owner={profile.owner_id}
            subtitle={
              label(profile.workout_program) +
              " · " +
              number(profile.workout_days) +
              " hari/minggu"
            }
          />
          <View style={s.metricsRow}>
            {["Gerakan", "Jadwal"].map((value) => (
              <View key={value} style={s.metric}>
                <Action
                  secondary={panel !== value}
                  text={value}
                  icon={value === "Gerakan" ? "book" : "calendar"}
                  onPress={() => setPanel(value)}
                />
              </View>
            ))}
          </View>
          {panel === "Jadwal" ? (
            <WeeklyPlanner
              target={profile.workout_days}
              key={profile.owner_id}
              ownerId={profile.owner_id}
            />
          ) : (
            <>
              <Section title="Pustaka gerakan" />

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

              <Filter
                title="Tingkat kesulitan"
                options={["Semua", "Pemula", "Menengah", "Mahir"]}
                selected={level}
                onChange={setLevel}
              />
              <Text style={s.secondary}>{results.length} gerakan</Text>

              {results.length === 0 && (
                <Card>
                  <Text style={s.secondary}>
                    Coba kata kunci atau filter lain.
                  </Text>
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
                        <View style={s.row}>
                          <MuscleMap muscle={exercise.muscle} />
                          <View style={{ flex: 1, gap: 6 }}>
                            <Text style={s.rowTitle}>{exercise.level}</Text>
                            <Text style={s.secondary}>
                              Otot pendukung · {exercise.secondary}
                            </Text>
                            <Text style={s.secondary}>
                              Contoh · {exercise.sets} set × {exercise.reps}{" "}
                              reps
                            </Text>
                          </View>
                        </View>
                        <Text style={s.rowTitle}>Panduan gerakan</Text>

                        {exercise.steps.map((step, index) => (
                          <Text key={step} style={s.secondary}>
                            {index + 1}. {step}
                          </Text>
                        ))}
                        <Action
                          icon="workout"
                          text="Tambahkan ke latihan"
                          onPress={() =>
                            router.push({
                              pathname: "/workout-session",
                              params: { ids: exercise.id },
                            })
                          }
                        />
                      </View>
                    )}
                  </Card>
                );
              })}
            </>
          )}
        </>
      )}
    </ProfilePage>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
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
      minHeight: 48,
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
  }),
);
