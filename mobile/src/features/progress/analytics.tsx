import { useState, useRef } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import {
  Action,
  Card,
  Section,
  Metric,
  useDashboardStyles,
  number,
} from "../../components/Dashboard";
import { useColors } from "../../theme/tokens";
import { sizes, type Size, type BodyEntry } from "../../data/progress";
import { validDate, trainingStats, type Point } from "../../services/progress";
import { type Log } from "../../services/training";
import { clock } from "../workout/active";

export function Choices({
  items,
  value,
  select,
}: {
  items: string[] | readonly string[];
  value: string;
  select: (item: string) => void;
}) {
  const c = useColors(),
    s = useDashboardStyles();
  return (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 6, flexGrow: 1 }}
    >
      {items.map((item) => (
        <Pressable
          key={item}
          accessibilityRole="button"
          accessibilityState={{ selected: value === item }}
          onPress={() => select(item)}
          style={{
            backgroundColor: value === item ? c.primary : c.surface,
            borderRadius: 12,
            paddingHorizontal: 12,
            justifyContent: "center",
            alignItems: "center",
            minHeight: 48,
            flexGrow: 1,
          }}
        >
          <Text style={[s.rowTitle, value === item && { color: c.onPrimary }]}>
            {item}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const date = (day: string) =>
  new Date(day + "T12:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "2-digit",
  });
export function Chart({
  title,
  unit,
  points,
}: {
  title: string;
  unit: string;
  points: Point[];
}) {
  const c = useColors(),
    s = useDashboardStyles();
  const width = useRef(300);
  const [selected, setSelected] = useState<Point | null>(null);
  const values = points.map((p) => p.value);
  const min = Math.min(...values),
    max = Math.max(...values);
  if (!points.length)
    return (
      <Card>
        <Section title={title} />
        <Text style={s.secondary}>Belum ada catatan pada periode ini.</Text>
      </Card>
    );
  const first = points[0],
    last = points[points.length - 1];
  const current =
    points.find((p) => p.day === selected?.day && p.value === selected.value) ??
    last;
  const duration = Date.parse(last.day) - Date.parse(first.day);
  const x = (point: Point) =>
    duration
      ? 10 + (280 * (Date.parse(point.day) - Date.parse(first.day))) / duration
      : 150;
  const y = (point: Point) =>
    max === min ? 66 : 116 - (100 * (point.value - min)) / (max - min);
  const change = last.value - first.value;
  const index = points.indexOf(current);
  return (
    <Card>
      <Section title={title} />
      <View style={s.section}>
        <Text style={s.bigNumber}>
          {number(current.value)}
          <Text style={s.metricUnit}> {unit}</Text>
        </Text>
        <Text style={s.secondary}>{date(current.day)}</Text>
      </View>
      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel={
          title +
          " " +
          date(current.day) +
          " " +
          number(current.value) +
          " " +
          unit
        }
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) =>
          setSelected(
            points[
              Math.max(
                0,
                Math.min(
                  points.length - 1,
                  index + (e.nativeEvent.actionName === "increment" ? 1 : -1),
                ),
              )
            ],
          )
        }
        onPress={(e) => {
          const target = (e.nativeEvent.locationX / width.current) * 300;
          setSelected(
            points.reduce((a, b) =>
              Math.abs(x(a) - target) < Math.abs(x(b) - target) ? a : b,
            ),
          );
        }}
        onLayout={(e) => {
          width.current = e.nativeEvent.layout.width;
        }}
      >
        <Svg
          pointerEvents="none"
          width="100%"
          height={132}
          viewBox="0 0 300 132"
          preserveAspectRatio="none"
        >
          {[16, 66, 116].map((y) => (
            <Line
              key={y}
              x1={0}
              x2={300}
              y1={y}
              y2={y}
              stroke={c.border}
              strokeDasharray="4 5"
            />
          ))}
          <Line
            x1={x(current)}
            x2={x(current)}
            y1={6}
            y2={124}
            stroke={c.textSecondary}
          />
          {points.length > 1 && (
            <Polyline
              points={points.map((p) => x(p) + "," + y(p)).join(" ")}
              fill="none"
              stroke={c.tealText}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          )}
          {points.length < 32 &&
            points.map((p) => (
              <Circle key={p.day} cx={x(p)} cy={y(p)} r={3} fill={c.tealText} />
            ))}
          <Circle
            cx={x(current)}
            cy={y(current)}
            r={6}
            stroke={c.ink}
            strokeWidth={2}
            fill={c.primary}
          />
        </Svg>
      </Pressable>
      <View style={s.section}>
        <Text style={s.secondary}>{date(first.day)}</Text>
        <Text style={s.secondary}>{date(last.day)}</Text>
      </View>
      <Text style={s.secondary}>
        {points.length === 1
          ? "Satu titik tercatat. Tambahkan catatan pada tanggal lain untuk melihat tren."
          : "Perubahan " +
            (change > 0 ? "+" : "") +
            number(change) +
            " " +
            unit +
            " · Ketuk grafik untuk melihat nilai."}
      </Text>
    </Card>
  );
}

export function daily(
  rows: { measured_on: string }[],
  value: (index: number) => number | undefined,
  from: string,
  to: string,
) {
  const seen = new Map<string, Point>();
  rows.forEach(({ measured_on: day }, i) => {
    const n = value(i);
    if (n != null && day >= from && day <= to && !seen.has(day))
      seen.set(day, { day, value: n });
  });
  return [...seen.values()].sort((a, b) => a.day.localeCompare(b.day));
}

export function Measurements({
  rows,
  from,
  to,
  save,
  remove,
}: {
  rows: BodyEntry[];
  from: string;
  to: string;
  save: (day: string, cm: BodyEntry["cm"]) => Promise<void>;
  remove: (item: BodyEntry) => void;
}) {
  const c = useColors(),
    s = useDashboardStyles();
  const keys = Object.keys(sizes) as Size[];
  const [field, setField] = useState<Size>("waist");
  const [values, setValues] = useState<Partial<Record<Size, string>>>({});
  const [day, setDay] = useState(to),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const input = {
    color: c.ink,
    backgroundColor: c.background,
    minHeight: 48,
    paddingHorizontal: 10,
    borderRadius: 10,
    fontSize: 16,
  };
  async function submit() {
    if (busy) return;
    const cm: BodyEntry["cm"] = {};
    for (const key of keys) {
      const v = values[key]?.trim();
      if (!v) continue;
      const n = Number(v.replace(",", "."));
      if (!Number.isFinite(n) || n <= 0 || n > 500) {
        setError(
          "Periksa ukuran " +
            sizes[key] +
            ". Gunakan angka positif hingga 500 cm.",
        );
        return;
      }
      cm[key] = n;
    }
    if (!Object.keys(cm).length || !validDate(day)) {
      setError("Isi minimal satu ukuran dan tanggal yang valid.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await save(day, cm);
      setField(Object.keys(cm)[0] as Size);
      setValues({});
      setDay(to);
    } catch {
      setError("Pengukuran belum tersimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Choices
        items={Object.values(sizes)}
        value={sizes[field]}
        select={(v) => setField(keys.find((k) => sizes[k] === v)!)}
      />
      <Chart
        key={field}
        title={"Lingkar " + sizes[field].toLowerCase()}
        unit="cm"
        points={daily(rows, (i) => rows[i].cm[field], from, to)}
      />
      <Card>
        <Section title="Catat lingkar tubuh" />
        <Text style={s.secondary}>
          Isi bagian yang diukur dalam sentimeter.
        </Text>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          {keys.map((key) => (
            <View key={key} style={{ width: "47%", gap: 6 }}>
              <Text style={s.rowTitle}>{sizes[key]}</Text>
              <TextInput
                style={input}
                keyboardType="decimal-pad"
                accessibilityLabel={sizes[key] + " cm"}
                value={values[key] ?? ""}
                onChangeText={(v) => setValues((old) => ({ ...old, [key]: v }))}
              />
            </View>
          ))}
        </View>
        <Text style={s.rowTitle}>Tanggal · YYYY-MM-DD</Text>
        <TextInput
          style={input}
          value={day}
          onChangeText={setDay}
          accessibilityLabel="Tanggal pengukuran"
        />
        {!!error && (
          <Text accessibilityRole="alert" style={{ color: c.error }}>
            {error}
          </Text>
        )}
        <Action
          text={busy ? "Menyimpan…" : "Simpan ukuran"}
          onPress={() => void submit()}
        />
      </Card>
      {rows.map((row) => (
        <Card key={row.id}>
          <Section
            title={date(row.measured_on)}
            action="Hapus"
            onPress={() => remove(row)}
          />
          <Text style={s.secondary}>
            {keys
              .filter((k) => row.cm[k] != null)
              .map((k) => sizes[k] + " " + number(row.cm[k]) + " cm")
              .join(" · ")}
          </Text>
        </Card>
      ))}
    </>
  );
}

export function TrainingAnalytics({
  logs,
  from,
  to,
  target,
}: {
  logs: Log[];
  from: string;
  to: string;
  target: number;
}) {
  const [exercise, choose] = useState("Bench Press");
  const items = [
    ...new Set([
      "Bench Press",
      "Squat",
      "Deadlift",
      "Dumbbell Shoulder Press",
      "Lat Pulldown",
      ...logs.flatMap((l) => l.sets.map((set) => set.exercise_name)),
    ]),
  ];
  const stats = trainingStats(logs, from, to, exercise);
  const monday = new Date(to + "T12:00:00Z");
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const weekly = trainingStats(
    logs,
    monday.toISOString().slice(0, 10),
    to,
    exercise,
  );
  const monthly = trainingStats(logs, to.slice(0, 7) + "-01", to, exercise);
  const s = useDashboardStyles();
  return (
    <>
      <Card>
        <Section title="Aktivitas periode ini" />
        <Text style={s.secondary}>
          {date(from)} – {date(to)} · {logs.length} sesi sepanjang waktu
        </Text>
        <View style={s.metricsRow}>
          <Metric caption="Sesi" unit="" value={String(stats.sessions)} />
          <Metric caption="Hari aktif" unit="" value={String(stats.active)} />
          <Metric caption="Volume" value={number(stats.volume)} unit="kg" />
        </View>
        <Text style={s.rowTitle}>Durasi · {clock(stats.seconds)}</Text>
        <Text style={s.secondary}>
          Minggu ini {weekly.sessions} sesi · Bulan ini {monthly.sessions} sesi
        </Text>
        <Text style={s.secondary}>
          Konsistensi minggu ini · {weekly.active} dari {target} hari latihan
        </Text>
      </Card>
      <Chart title="Volume harian" unit="kg" points={stats.volumes} />
      <Section title="Kekuatan per gerakan" />
      <Choices items={items} value={exercise} select={choose} />
      <Chart
        key={exercise}
        title={"Beban tertinggi · " + exercise}
        unit="kg"
        points={stats.strength}
      />
    </>
  );
}
