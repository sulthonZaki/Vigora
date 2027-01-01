import { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Action,
  Card,
  Section,
  Row,
  useDashboardStyles,
} from "../../components/Dashboard";
import { useColors } from "../../theme/tokens";
import { usePlanner, refreshWeek, updateDay } from "../../stores/planner";
import { weekdays, isoDay, emptyDay, type Day } from "../../services/planner";
import { permission } from "../../services/reminders";
import { readTraining, type Plan } from "../../services/training";
import { useCatalog, routines } from "./catalog";

function useLaunch() {
  const router = useRouter();
  return (item: Day) =>
    router.push({
      pathname: "/workout-session",
      params: { ids: item.exercises.join(","), title: item.title ?? "" },
    });
}

export function Today({ owner, date }: { owner: string; date: string }) {
  const planner = usePlanner(),
    launch = useLaunch();
  const day = planner.week.find(
    (item) => item.weekday === isoDay(new Date(date + "T12:00:00")),
  );
  if (owner !== planner.owner || !day) return null;
  return (
    <Card>
      <Row
        icon="calendar"
        title={day.title ? "Hari ini · " + day.title : "Hari istirahat"}
        detail={
          day.title
            ? day.exercises.length +
              " gerakan" +
              (day.reminder ? " · " + day.reminder : "")
            : "Tidak ada sesi terjadwal hari ini."
        }
        onPress={day.title ? () => launch(day) : undefined}
      />
    </Card>
  );
}

function Editor({
  initial,
  plans,
  save,
  cancel,
  busy,
}: {
  initial: Day;
  plans: Plan[];
  save: (value: Day) => void;
  cancel: () => void;
  busy: boolean;
}) {
  const [title, setTitle] = useState(initial.title ?? "");
  const [picked, setPicked] = useState(initial.exercises);
  const [enabled, setEnabled] = useState(!!initial.reminder);
  const [time, setTime] = useState(initial.reminder ?? "07:00");
  const [filter, setFilter] = useState("");
  const [asking, setAsking] = useState(false);
  const catalog = useCatalog(),
    s = useDashboardStyles(),
    c = useColors();
  const input = {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    backgroundColor: c.background,
    color: c.ink,
    fontSize: 16,
    minHeight: 50,
    paddingHorizontal: 12,
  };
  async function submit() {
    if (busy || asking) return;
    if (!title.trim() || !picked.length) {
      Alert.alert("Lengkapi sesi", "Isi nama dan pilih minimal satu gerakan.");
      return;
    }
    if (enabled && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      Alert.alert("Periksa jam", "Gunakan format 24 jam, misalnya 18:30.");
      return;
    }
    if (enabled) {
      setAsking(true);
      const allowed = await permission(true).catch(() => false);
      setAsking(false);
      if (!allowed) {
        Alert.alert(
          "Notifikasi belum aktif",
          "Izinkan notifikasi Vigora di pengaturan HP atau simpan tanpa pengingat.",
          [
            { text: "Batal", style: "cancel" },
            {
              text: "Tanpa pengingat",
              onPress: () =>
                save({
                  weekday: initial.weekday,
                  title: title.trim(),
                  exercises: picked,
                  reminder: null,
                }),
            },
            { text: "Pengaturan", onPress: () => void Linking.openSettings() },
          ],
        );
        return;
      }
    }
    save({
      weekday: initial.weekday,
      title: title.trim(),
      exercises: picked,
      reminder: enabled ? time : null,
    });
  }
  return (
    <Card>
      <Section
        title={"Setiap " + weekdays[initial.weekday - 1]}
        action="Batal"
        onPress={cancel}
      />
      <Text style={s.rowTitle}>Isi dari program</Text>
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 8 }}
      >
        {[...plans, ...routines.flatMap((r) => r.days)].map((plan) => (
          <Action
            key={plan.id}
            secondary
            text={plan.title}
            onPress={() => {
              setTitle(plan.title);
              setPicked(plan.exercises);
            }}
          />
        ))}
      </ScrollView>
      <TextInput
        style={input}
        accessibilityLabel="Nama sesi"
        placeholder="Nama sesi"
        placeholderTextColor={c.textSecondary}
        maxLength={120}
        value={title}
        onChangeText={setTitle}
      />
      <View style={s.section}>
        <Text style={s.rowTitle}>Pengingat mingguan</Text>
        <Switch
          accessibilityLabel="Pengingat mingguan"
          trackColor={{ true: c.primary }}
          value={enabled}
          onValueChange={setEnabled}
        />
      </View>
      {enabled && (
        <>
          <Text style={s.secondary}>Jam lokal HP · format 24 jam</Text>
          <TextInput
            style={input}
            value={time}
            accessibilityLabel="Jam pengingat"
            keyboardType="number-pad"
            selectTextOnFocus
            maxLength={5}
            onChangeText={(value) => {
              const digits = value.replace(/\D/g, "").slice(0, 4);
              setTime(
                digits.length > 2
                  ? digits.slice(0, 2) + ":" + digits.slice(2)
                  : digits,
              );
            }}
          />
        </>
      )}
      <Text style={s.secondary}>
        {picked
          .map((id) => catalog.find((e) => e.id === id)?.name ?? id)
          .join(" · ") || "Pilih gerakan di bawah sesuai urutan latihan."}
      </Text>
      <Action
        text={busy || asking ? "Menyimpan…" : "Simpan jadwal"}
        onPress={() => void submit()}
      />
      <TextInput
        value={filter}
        onChangeText={setFilter}
        placeholderTextColor={c.textSecondary}
        style={input}
        accessibilityLabel="Cari gerakan"
        placeholder="Cari gerakan atau otot"
      />
      {catalog
        .filter((e) =>
          (e.name + " " + e.muscle)
            .toLowerCase()
            .includes(filter.trim().toLowerCase()),
        )
        .map((e) => {
          const index = picked.indexOf(e.id);
          return (
            <Pressable
              key={e.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: index >= 0 }}
              style={s.row}
              onPress={() =>
                setPicked(
                  index >= 0
                    ? picked.filter((id) => id !== e.id)
                    : [...picked, e.id],
                )
              }
            >
              <Text style={[s.sectionTitle, { color: c.tealText, width: 30 }]}>
                {index < 0 ? "+" : index + 1}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>{e.name}</Text>
                <Text style={s.secondary}>
                  {e.muscle} · {e.equipment}
                </Text>
              </View>
            </Pressable>
          );
        })}
      <Action text="Simpan jadwal" onPress={() => void submit()} />
    </Card>
  );
}

export function WeeklyPlanner({
  ownerId,
  target,
}: {
  ownerId: string;
  target: number | null;
}) {
  const s = useDashboardStyles(),
    c = useColors(),
    launch = useLaunch(),
    catalog = useCatalog();
  const { owner, week, message, blocked, ready } = usePlanner();
  const [selected, select] = useState(() => isoDay());
  const [editor, setEditor] = useState<Day | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void refreshWeek();
    void readTraining(ownerId)
      .then((data) => setPlans(data.plans))
      .catch(() => Alert.alert("Program lokal gagal dimuat."));
  }, [ownerId]);
  const count = week.filter((d) => d.title).length;
  const current = week.find((d) => d.weekday === selected);
  const today = new Date();
  const dates = weekdays.map(
    (_, i) =>
      new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - isoDay(today) + 1 + i,
      ),
  );
  const fmt = (date: Date) =>
    date.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  async function save(day: Day, remove = false) {
    if (busy) return;
    setBusy(true);
    try {
      await updateDay(ownerId, day, remove);
      setEditor(null);
    } catch {
      Alert.alert(
        "Jadwal belum tersimpan",
        "Periksa penyimpanan perangkat lalu coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }
  function confirm(remove: boolean) {
    const apply = () => void save(emptyDay(selected), remove);
    if (!current) {
      apply();
      return;
    }
    Alert.alert(
      remove ? "Hapus jadwal?" : "Jadikan hari istirahat?",
      "Sesi dan pengingat setiap " + weekdays[selected - 1] + " akan dihapus.",
      [
        { text: "Batal", style: "cancel" },
        { text: "Lanjutkan", style: "destructive", onPress: apply },
      ],
    );
  }
  if (owner !== ownerId || !ready)
    return (
      <Card>
        <Text style={s.secondary}>{message || "Memuat jadwal…"}</Text>
        {!!message && (
          <Action text="Coba lagi" onPress={() => void refreshWeek()} />
        )}
      </Card>
    );
  if (editor)
    return (
      <Editor
        initial={editor}
        plans={plans}
        busy={busy}
        cancel={() => setEditor(null)}
        save={(day) => void save(day)}
      />
    );
  return (
    <>
      <View style={s.section}>
        <Text style={s.sectionTitle}>
          {fmt(dates[0])} – {fmt(dates[6])}
        </Text>
        <Text style={s.secondary}>
          {count} / {target ?? "–"} hari latihan
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, gap: 4 }}
      >
        {dates.map((date, i) => {
          const item = week.find((d) => d.weekday === i + 1);
          const active = selected === i + 1;
          const ink = active ? c.onPrimary : c.ink;
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={
                weekdays[i] +
                ", " +
                fmt(date) +
                ", " +
                (item ? (item.title ?? "Istirahat") : "Kosong")
              }
              onPress={() => select(i + 1)}
              style={{
                minWidth: 44,
                flex: 1,
                minHeight: 90,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 14,
                gap: 4,
                backgroundColor: active ? c.primary : c.surface,
                borderWidth: 1,
                borderColor:
                  i + 1 === isoDay(today) ? c.tealText : "transparent",
              }}
            >
              <Text style={[s.secondary, { color: ink }]}>
                {weekdays[i].slice(0, 3)}
              </Text>
              <Text style={[s.sectionTitle, { color: ink }]}>
                {date.getDate()}
              </Text>
              <Text style={{ color: ink }}>
                {item ? (item.title ? "●" : "—") : "·"}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Text style={s.secondary}>
        Berulang tiap minggu · ● Latihan — Istirahat
      </Text>
      {!!message && (
        <Pressable
          accessibilityRole="button"
          onPress={() => void refreshWeek()}
        >
          <Text style={s.secondary}>
            {message}
            {message.endsWith("…") ? "" : " Ketuk untuk mencoba lagi."}
          </Text>
        </Pressable>
      )}
      {blocked && (
        <Action
          secondary
          text="Periksa izin notifikasi"
          onPress={() => void Linking.openSettings()}
        />
      )}
      <Card>
        <Section
          title={
            weekdays[selected - 1] +
            (selected === isoDay(today) ? " · Hari ini" : "")
          }
          action={current ? "Hapus" : undefined}
          onPress={() => confirm(true)}
        />
        <Text style={s.title}>
          {current ? (current.title ?? "Hari istirahat") : "Belum dijadwalkan"}
        </Text>
        {current?.title && (
          <>
            <Text style={s.secondary}>
              {current.reminder
                ? "Pengingat pukul " + current.reminder
                : "Tanpa pengingat"}
            </Text>
            {current.exercises.map((id, i) => (
              <Text key={id} style={s.rowTitle}>
                {i + 1}. {catalog.find((e) => e.id === id)?.name ?? id}
              </Text>
            ))}
            <Action
              text="Mulai sesi"
              icon="workout"
              onPress={() => launch(current)}
            />
          </>
        )}
        <Action
          secondary={!!current?.title}
          text={current?.title ? "Edit sesi" : "Atur sesi"}
          onPress={() => setEditor(current ?? emptyDay(selected))}
        />
        {(!current || current.title) && (
          <Action
            secondary
            text="Jadikan hari istirahat"
            onPress={() => confirm(false)}
          />
        )}
      </Card>
    </>
  );
}
