import { useRef } from "react";
import { Action } from "../../components/Dashboard";
import {
  Chart,
  Choices,
  daily,
  Measurements,
  TrainingAnalytics,
} from "../../features/progress/analytics";
import { Photos } from "../../features/progress/photos";
import {
  getBody,
  addBody,
  removeProgress,
  type BodyEntry,
} from "../../data/progress";
import { readTraining, syncTraining, type Log } from "../../services/training";
import {
  syncProgress,
  validDate,
  firstDay,
  periods,
  type Period,
} from "../../services/progress";
import { BestLifts } from "../../features/workout/overview";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  Card,
  Heading,
  Metric,
  ProfilePage,
  Section,
  useDashboardStyles,
} from "../../components/Dashboard";
import {
  addPersonalRecord,
  addWeightEntry,
  deletePersonalRecord,
  deleteWeightEntry,
  getPersonalRecords,
  getWeightEntries,
  type PersonalRecord,
  type WeightEntry,
} from "../../data/progress";
import { useColors, themedStyles } from "../../theme/tokens";

const today = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const formatDate = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const formatNumber = (value: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(value);
const parse = (value: string) => Number(value.trim().replace(",", "."));

function ProgressContent({
  ownerId,
  initialWeight,
  height,
  target,
}: {
  target: number;
  ownerId: string;
  initialWeight: number;
  height: number;
}) {
  const colors = useColors();
  const styles = useStyles();
  const s = useDashboardStyles();

  const [panel, setPanel] = useState("Berat");
  const [period, setPeriod] = useState<Period>("30 hari");
  const [body, setBody] = useState<BodyEntry[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const version = useRef(0);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [weight, setWeight] = useState("");
  const [weightDate, setWeightDate] = useState(today());
  const [exercise, setExercise] = useState("");
  const [recordWeight, setRecordWeight] = useState("");
  const [reps, setReps] = useState("1");
  const [recordDate, setRecordDate] = useState(today());

  const refresh = useCallback(
    async (workouts = false) => {
      const request = ++version.current;
      async function load() {
        const [weightRows, recordRows, sizes, training] = await Promise.all([
          getWeightEntries(ownerId),
          getPersonalRecords(ownerId),
          getBody(ownerId),
          readTraining(ownerId),
        ]);
        if (request !== version.current) return;
        setWeights(weightRows);
        setRecords(recordRows);
        setBody(sizes);
        setLogs(training.history);
        setFailed(false);
        setLoading(false);
      }
      try {
        await load();
      } catch {
        setLoading(false);
        setFailed(true);
        return;
      }
      if (request !== version.current) return;
      setStatus("Menyinkronkan…");
      void Promise.allSettled([
        syncProgress(ownerId),
        workouts ? syncTraining(ownerId) : Promise.resolve(),
      ])
        .then(async (results) => {
          if (request !== version.current) return;
          await load();
          if (request === version.current)
            setStatus(
              results.some((row) => row.status === "rejected")
                ? "Sinkronisasi tertunda. Ketuk untuk mencoba lagi."
                : "",
            );
        })
        .catch(() =>
          setStatus("Sinkronisasi tertunda. Ketuk untuk mencoba lagi."),
        );
    },
    [ownerId],
  );
  useEffect(() => {
    void refresh(true);
    return () => {
      version.current++;
    };
  }, [refresh]);

  async function saveWeight() {
    const value = parse(weight);
    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      value > 1000 ||
      !validDate(weightDate)
    ) {
      Alert.alert(
        "Periksa data",
        "Masukkan berat badan yang valid dan tanggal dengan format YYYY-MM-DD.",
      );
      return;
    }
    setSaving(true);
    try {
      await addWeightEntry(ownerId, value, weightDate);
      setWeight("");
      setWeightDate(today());
      await refresh();
    } catch {
      Alert.alert("Gagal menyimpan", "Pengukuran belum tersimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  async function saveRecord() {
    const load = parse(recordWeight);
    const repCount = Number(reps);
    if (
      !exercise.trim() ||
      !Number.isFinite(load) ||
      load < 0 ||
      !Number.isInteger(repCount) ||
      repCount <= 0 ||
      repCount > 9999 ||
      !recordWeight.trim() ||
      load > 5000 ||
      exercise.trim().length > 120 ||
      !validDate(recordDate)
    ) {
      Alert.alert(
        "Periksa data",
        "Isi nama gerakan, beban nol atau lebih, repetisi bilangan bulat, dan tanggal YYYY-MM-DD.",
      );
      return;
    }
    setSaving(true);
    try {
      await addPersonalRecord(ownerId, exercise, load, repCount, recordDate);
      setExercise("");
      setRecordWeight("");
      setReps("1");
      setRecordDate(today());
      await refresh();
    } catch {
      Alert.alert("Gagal menyimpan", "Rekor belum tersimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  function confirmDeleteWeight(item: WeightEntry) {
    Alert.alert("Hapus pengukuran?", "Data berat badan ini akan dihapus.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteWeightEntry(item.id, ownerId);
            await refresh();
          } catch {
            Alert.alert("Gagal menghapus", "Coba lagi.");
          }
        },
      },
    ]);
  }
  function confirmDeleteRecord(item: PersonalRecord) {
    Alert.alert("Hapus rekor?", "Catatan rekor ini akan dihapus.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await deletePersonalRecord(item.id, ownerId);
            await refresh();
          } catch {
            Alert.alert("Gagal menghapus", "Coba lagi.");
          }
        },
      },
    ]);
  }

  if (loading)
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={s.secondary}>Memuat progres…</Text>
      </View>
    );

  if (failed)
    return (
      <Action text="Muat ulang progres" onPress={() => void refresh(true)} />
    );
  const to = today(),
    from = firstDay(period, to);
  const points = daily(weights, (i) => weights[i].weight_kg, from, to);
  const latest = weights[0]?.weight_kg ?? initialWeight;
  return (
    <>
      <Heading
        title="Progress"
        description="Pantau perubahan tubuh dan performa latihan."
      />
      <Choices
        items={["Berat", "Ukuran", "Latihan", "Rekor", "Foto"]}
        value={panel}
        select={setPanel}
      />
      {!!status && (
        <Pressable
          disabled={status.endsWith("…")}
          accessibilityRole="button"
          onPress={() => void refresh(true)}
        >
          <Text style={s.secondary}>{status}</Text>
        </Pressable>
      )}
      {["Berat", "Ukuran", "Latihan"].includes(panel) && (
        <Choices
          items={periods}
          value={period}
          select={(v) => setPeriod(v as Period)}
        />
      )}
      {panel === "Foto" && <Photos owner={ownerId} />}
      {panel === "Ukuran" && (
        <Measurements
          rows={body}
          from={from}
          to={to}
          save={async (day, cm) => {
            await addBody(ownerId, day, cm);
            await refresh();
          }}
          remove={(row) =>
            Alert.alert("Hapus ukuran?", formatDate(row.measured_on), [
              { text: "Batal", style: "cancel" },
              {
                text: "Hapus",
                style: "destructive",
                onPress: () =>
                  void removeProgress(ownerId, row.id, "body_sizes")
                    .then(() => refresh())
                    .catch(() => Alert.alert("Gagal menghapus")),
              },
            ])
          }
        />
      )}
      {panel === "Latihan" && (
        <TrainingAnalytics logs={logs} from={from} to={to} target={target} />
      )}
      {panel === "Berat" && (
        <>
          <Card>
            <View style={s.metricsRow}>
              <Metric
                caption="Berat kini"
                value={formatNumber(latest)}
                unit="kg"
              />
              <Metric caption="Tinggi" value={formatNumber(height)} unit="cm" />
              <Metric
                caption="BMI"
                unit=""
                value={
                  height > 0 ? formatNumber(latest / (height / 100) ** 2) : "—"
                }
              />
            </View>
          </Card>
          <Chart title="Tren berat badan" unit="kg" points={points} />
          <Section title="Catat berat badan" />
          <Card>
            <Text style={styles.help}>
              Catat pengukuran baru. Gunakan tanggal YYYY-MM-DD.
            </Text>
            <Field
              label="Berat badan (kg)"
              value={weight}
              onChange={setWeight}
              placeholder="Contoh: 68,5"
              numeric
            />
            <Field
              label="Tanggal pengukuran"
              value={weightDate}
              onChange={setWeightDate}
              placeholder="YYYY-MM-DD"
            />
            <PrimaryButton
              label={saving ? "Menyimpan…" : "Simpan pengukuran"}
              disabled={saving}
              onPress={() => void saveWeight()}
            />
          </Card>
          {weights.length === 0 ? (
            <Card>
              <Text style={styles.help}>
                Belum ada riwayat pengukuran. Berat dari profil digunakan
                sebagai data awal tampilan.
              </Text>
            </Card>
          ) : (
            weights.map((item) => (
              <View key={item.id} style={styles.entry}>
                <View style={styles.entryMain}>
                  <Text style={styles.entryTitle}>
                    {formatNumber(item.weight_kg)} kg
                  </Text>
                  <Text style={styles.help}>
                    {formatDate(item.measured_on)}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => confirmDeleteWeight(item)}
                >
                  <Text style={styles.delete}>Hapus</Text>
                </Pressable>
              </View>
            ))
          )}
        </>
      )}
      {panel === "Rekor" && (
        <>
          <BestLifts key={logs.length} owner={ownerId} />
          <Section title="Personal record manual" />
          <Card>
            <Text style={styles.help}>
              Simpan beban dan jumlah repetisi terbaik untuk setiap gerakan.
            </Text>
            <Field
              label="Nama gerakan"
              value={exercise}
              onChange={setExercise}
              placeholder="Contoh: Bench Press"
            />
            <View style={styles.row}>
              <View style={styles.half}>
                <Field
                  label="Beban (kg)"
                  value={recordWeight}
                  onChange={setRecordWeight}
                  placeholder="40"
                  numeric
                />
              </View>
              <View style={styles.half}>
                <Field
                  label="Repetisi"
                  value={reps}
                  onChange={setReps}
                  placeholder="8"
                  numeric
                />
              </View>
            </View>
            <Field
              label="Tanggal rekor"
              value={recordDate}
              onChange={setRecordDate}
              placeholder="YYYY-MM-DD"
            />
            <PrimaryButton
              label={saving ? "Menyimpan…" : "Simpan rekor"}
              disabled={saving}
              onPress={() => void saveRecord()}
            />
          </Card>
          {records.length === 0 ? (
            <Card>
              <Text style={styles.help}>
                Belum ada personal record yang dicatat.
              </Text>
            </Card>
          ) : (
            records.map((item) => (
              <View key={item.id} style={styles.entry}>
                <View style={styles.entryMain}>
                  <Text style={styles.entryTitle}>{item.exercise_name}</Text>
                  <Text style={styles.help}>
                    {formatNumber(item.weight_kg)} kg × {item.reps} repetisi ·{" "}
                    {formatDate(item.achieved_on)}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => confirmDeleteRecord(item)}
                >
                  <Text style={styles.delete}>Hapus</Text>
                </Pressable>
              </View>
            ))
          )}
        </>
      )}
    </>
  );
}

export default function ProgressScreen() {
  return (
    <ProfilePage>
      {(profile) => (
        <ProgressContent
          ownerId={profile.owner_id}
          target={profile.workout_days ?? 0}
          initialWeight={profile.weight_kg}
          height={profile.height_cm}
        />
      )}
    </ProfilePage>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  numeric = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  numeric?: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        keyboardType={numeric ? "decimal-pad" : "default"}
        style={styles.input}
      />
    </View>
  );
}
function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && { opacity: 0.5 }]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}
const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    help: { fontSize: 12, lineHeight: 18, color: colors.textSecondary },
    field: { flex: 1, gap: 5 },
    label: { fontSize: 12, fontWeight: "700", color: colors.ink },
    input: {
      minHeight: 44,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 11,
      color: colors.ink,
      backgroundColor: colors.background,
      fontSize: 14,
    },
    row: { flexDirection: "row", gap: 8 },
    half: { flex: 1 },
    button: {
      minHeight: 48,
      borderRadius: 8,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    buttonText: { fontWeight: "800", color: colors.onPrimary },
    entry: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      padding: 14,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    entryMain: { flex: 1, gap: 3 },
    entryTitle: { fontSize: 15, fontWeight: "800", color: colors.ink },
    delete: { fontSize: 12, fontWeight: "700", color: colors.error },
    footer: {
      fontSize: 11,
      lineHeight: 17,
      textAlign: "center",
      color: colors.textSecondary,
    },
  }),
);
