import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  Action,
  Card,
  Metric,
  Row,
  Section,
  number,
  useDashboardStyles,
} from "../../components/Dashboard";
import {
  readTraining,
  resume,
  totals,
  type Draft,
  type Log,
  type Entry,
} from "../../services/training";
import { clock } from "./active";

function useHistory(owner: string) {
  const [values, setValues] = useState<{
    draft: Draft | null;
    history: Log[];
  }>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([resume(owner), readTraining(owner)])
      .then(([draft, data]) => {
        if (active) setValues({ draft, history: data.history });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [owner]);
  return { values, failed };
}

export function TrainingOverview({
  owner,
  subtitle,
}: {
  owner: string;
  subtitle: string;
}) {
  const s = useDashboardStyles(),
    router = useRouter();
  const { values, failed } = useHistory(owner);
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const week =
    values?.history.filter(
      (item) => Date.parse(item.finished_at!) >= monday.getTime(),
    ) ?? [];
  const last = values?.history[0];
  return (
    <>
      <Card tint>
        <Text style={s.rowTitle}>{subtitle}</Text>
        {values ? (
          <View style={s.metricsRow}>
            <Metric
              caption="Minggu ini"
              value={String(week.length)}
              unit="sesi"
            />
            <Metric
              caption="Durasi"
              value={String(
                Math.floor(
                  week.reduce((sum, x) => sum + x.duration_seconds, 0) / 60,
                ),
              )}
              unit="m"
            />
            <Metric
              caption="Volume"
              value={number(totals(week.flatMap((x) => x.sets)).volume)}
              unit="kg"
            />
          </View>
        ) : (
          <Text style={s.secondary}>
            {failed ? "Ringkasan tidak tersedia." : "Memuat latihan…"}
          </Text>
        )}
        {values?.draft && (
          <Text style={s.rowTitle}>
            {values.draft.title} · {totals(values.draft.sets).count} set selesai
          </Text>
        )}
        <Action
          icon="workout"
          text={values?.draft ? "Lanjutkan sesi" : "Mulai latihan"}
          onPress={() => router.push("/workout-session")}
        />
        <Row
          icon="calendar"
          title="Riwayat latihan"
          detail={
            last
              ? last.title + " · " + clock(last.duration_seconds)
              : "Lihat semua sesi"
          }
          onPress={() =>
            router.push({
              pathname: "/workout-session",
              params: { view: "history" },
            })
          }
        />
      </Card>
    </>
  );
}

export function BestLifts({ owner }: { owner: string }) {
  const { values, failed } = useHistory(owner);
  const s = useDashboardStyles();
  const best = new Map<string, Entry & { date: string }>();
  for (const log of values?.history ?? [])
    for (const item of log.sets) {
      const prev = best.get(item.exercise_name);
      if (
        item.completed &&
        (!prev ||
          item.weight_kg > prev.weight_kg ||
          (item.weight_kg === prev.weight_kg && item.reps > prev.reps))
      )
        best.set(item.exercise_name, {
          ...item,
          date: new Date(log.finished_at!).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        });
    }
  return (
    <Card>
      <Section title="Rekor dari sesi selesai" />
      {!best.size && (
        <Text style={s.secondary}>
          {failed
            ? "Gagal membaca riwayat."
            : values
              ? "Belum ada set yang selesai."
              : "Memuat hasil…"}
        </Text>
      )}
      {[...best.values()].map((item) => (
        <View key={item.exercise_name} style={s.section}>
          <View style={{ flex: 1 }}>
            <Text style={s.rowTitle}>{item.exercise_name}</Text>
            <Text style={s.secondary}>{item.date}</Text>
          </View>
          <Text style={s.secondary}>
            {item.reps} × {number(item.weight_kg)} kg
          </Text>
        </View>
      ))}
    </Card>
  );
}
