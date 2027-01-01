import { useEffect, useRef, useState } from "react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Action,
  Card,
  Row,
  Section,
  useDashboardStyles,
  number,
} from "../components/Dashboard";
import { Active, Timer, clock } from "../features/workout/active";
import { Programs, Editor, Summary } from "../features/workout/programs";
import { useCatalog } from "../features/workout/catalog";
import { useColors } from "../theme/tokens";
import { useSession } from "../stores/session";
import {
  blank,
  discard,
  finish,
  persist,
  readTraining,
  resume,
  savePlan,
  syncTraining,
  totals,
  uid,
  type Log,
  type Plan,
  type Draft,
} from "../services/training";

type Screen = "active" | "history" | "programs" | "editor" | "summary";
export default function WorkoutSession() {
  const owner = useSession((state) => state.account?.id) ?? "";
  const router = useRouter(),
    params = useLocalSearchParams<{
      view?: string;
      ids?: string;
      title?: string;
    }>();
  const s = useDashboardStyles(),
    colors = useColors(),
    catalog = useCatalog();
  const [screen, setScreen] = useState<Screen>("programs");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState<Plan | null>(null);
  const [detail, setDetail] = useState<Log | null>(null);
  const [history, setHistory] = useState<Log[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true),
    [failure, setFailure] = useState(false);
  const [busy, setBusy] = useState(false),
    [storageError, setStorageError] = useState(false);
  const [status, setStatus] = useState("");
  const [retry, setRetry] = useState(0);
  const initial = useRef({
    view: params.view,
    ids: params.ids,
    title: params.title,
  });
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const writing = useRef(false),
    version = useRef(0);
  const labels = {
    active: "Sesi aktif",
    programs: "Program latihan",
    history: "Riwayat latihan",
    editor: "Atur program",
    summary: "Ringkasan sesi",
  };

  function display(value: { plans: Plan[]; history: Log[] }) {
    setPlans(value.plans);
    setHistory(value.history);
  }
  function sync() {
    const request = ++version.current;
    setStatus("Menyinkronkan…");
    syncTraining(owner)
      .then(() => readTraining(owner))
      .then((result) => {
        if (request !== version.current) return;
        display(result);
        setStatus("");
      })
      .catch(() => {
        if (request === version.current)
          setStatus("Sinkronisasi tertunda. Ketuk untuk mencoba lagi.");
      });
  }
  function change(next: Draft) {
    if (writing.current) return;
    if (next.sets.length > 300) {
      Alert.alert("Maksimal 300 set per sesi.");
      return;
    }
    setDraft(next);
    void persist(owner, next)
      .then(() => setStorageError(false))
      .catch(() => setStorageError(true));
  }

  useEffect(() => {
    if (!owner) return;
    let active = true;
    setLoading(true);
    setFailure(false);
    Promise.all([resume(owner), readTraining(owner)])
      .then(([saved, data]) => {
        if (!active) return;
        display(data);
        setDraft(saved);
        const intent = initial.current;
        setScreen(
          intent.view === "history" ? "history" : saved ? "active" : "programs",
        );
        setLoading(false);
        sync();
        if (intent.ids) {
          const names = intent.ids
            .split(",")
            .map((id) => catalog.find((e) => e.id === id)?.name)
            .filter((n): n is string => !!n);
          const missing = names.filter(
            (name) => !saved?.sets.some((item) => item.exercise_name === name),
          );
          if (!missing.length) {
            Alert.alert("Gerakan sudah ada di sesi aktif.");
            return;
          }
          Alert.alert(
            saved ? "Tambahkan ke sesi aktif?" : "Mulai latihan?",
            missing.join(" · "),
            [
              { text: "Batal", style: "cancel" },
              {
                text: saved ? "Tambahkan" : "Mulai",
                onPress: () => {
                  if (!active) return;
                  if (saved)
                    change({
                      ...saved,
                      sets: [...saved.sets, ...missing.map(blank)],
                    });
                  else begin(intent.title || names[0], names);
                },
              },
            ],
          );
        }
      })
      .catch(() => {
        if (active) {
          setFailure(true);
          setLoading(false);
        }
      });
    return () => {
      active = false;
      version.current++;
    };
  }, [owner, retry]);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [screen]);

  function begin(title: string, names: string[]) {
    if (!names.length) {
      Alert.alert("Pilih minimal satu gerakan.");
      return;
    }
    change({
      id: uid(),
      title: title.slice(0, 120),
      notes: "",
      started_at: new Date().toISOString(),
      finished_at: null,
      duration_seconds: 0,
      restUntil: 0,
      restLength: 90,
      sets: names.flatMap((name) =>
        Array.from({ length: 3 }, () => blank(name)),
      ),
    });
    setScreen("active");
  }

  async function write(task: () => Promise<void>) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    try {
      await task();
    } catch {
      Alert.alert(
        "Gagal menyimpan",
        "Periksa penyimpanan perangkat dan coba lagi.",
      );
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  function save(plan: Plan, remove = false) {
    void write(async () => {
      await savePlan(owner, plan, remove);
      display(await readTraining(owner));
      setScreen("programs");
      sync();
    });
  }
  function closeSession(value: Draft, cancel = false) {
    if (!cancel && (!value.title.trim() || !totals(value.sets).count)) {
      Alert.alert(
        "Latihan belum lengkap",
        "Isi nama latihan dan centang set yang sudah selesai.",
      );
      return;
    }
    Alert.alert(
      cancel ? "Batalkan sesi?" : "Selesaikan sesi?",
      cancel
        ? "Catatan sesi aktif akan dihapus."
        : totals(value.sets).count +
            " dari " +
            value.sets.length +
            " set selesai.",
      [
        { text: "Lanjut latihan", style: "cancel" },
        {
          text: cancel ? "Hapus sesi" : "Selesai",
          style: cancel ? "destructive" : "default",
          onPress: () =>
            void write(async () => {
              if (cancel) {
                await discard(owner, value);
                setDraft(null);
                setScreen("programs");
              } else {
                const result = await finish(owner, value);
                setDraft(null);
                setDetail(result);
                setHistory((old) => [result, ...old]);
                setScreen("summary");
                sync();
              }
            }),
        },
      ],
    );
  }
  return (
    <SafeAreaView style={s.page}>
      <Stack.Screen
        options={{ title: labels[screen], gestureEnabled: !busy }}
      />
      <View style={[s.section, { paddingHorizontal: 20, paddingVertical: 6 }]}>
        <Text accessibilityRole="header" style={s.title}>
          {labels[screen]}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup layar latihan"
          disabled={busy}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/workout")
          }
          style={{ minHeight: 48, justifyContent: "center" }}
        >
          <Text style={[s.rowTitle, { color: colors.tealText }]}>Tutup</Text>
        </Pressable>
      </View>
      {screen === "active" && draft && <Timer draft={draft} change={change} />}
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={s.content}
      >
        {loading ? (
          <ActivityIndicator color={colors.tealText} />
        ) : failure ? (
          <Action
            text="Muat ulang latihan"
            onPress={() => setRetry((n) => n + 1)}
          />
        ) : (
          <>
            {!!status && screen !== "active" && (
              <Pressable
                accessibilityRole="button"
                disabled={status.endsWith("…")}
                onPress={sync}
              >
                <Text style={s.secondary}>{status}</Text>
              </Pressable>
            )}
            {draft && screen !== "active" && (
              <Action
                icon="workout"
                text="Lanjutkan sesi aktif"
                onPress={() => setScreen("active")}
              />
            )}
            {screen === "programs" && (
              <>
                <Row
                  icon="calendar"
                  title="Riwayat latihan"
                  detail={history.length + " sesi selesai"}
                  onPress={() => setScreen("history")}
                />
                <Programs
                  plans={plans}
                  edit={(p) => {
                    setEditing(p);
                    setScreen("editor");
                  }}
                  remove={(p) =>
                    Alert.alert("Hapus program?", p.title, [
                      { text: "Batal", style: "cancel" },
                      {
                        text: "Hapus",
                        style: "destructive",
                        onPress: () => save(p, true),
                      },
                    ])
                  }
                  start={(p) => {
                    if (draft) {
                      Alert.alert(
                        "Masih ada sesi aktif",
                        "Selesaikan atau batalkan sesi aktif terlebih dahulu.",
                      );
                      return;
                    }
                    begin(
                      p.title,
                      p.exercises
                        .map((id) => catalog.find((e) => e.id === id)?.name)
                        .filter((n): n is string => !!n),
                    );
                  }}
                />
              </>
            )}
            {screen === "editor" && editing && (
              <Editor
                plan={editing}
                save={(p) => save(p)}
                close={() => setScreen("programs")}
              />
            )}
            {screen === "active" && draft && (
              <>
                {storageError && (
                  <Action
                    text="Sesi belum tersimpan. Coba lagi"
                    onPress={() => change(draft)}
                  />
                )}
                <Active
                  draft={draft}
                  change={change}
                  busy={busy}
                  finish={() => closeSession(draft)}
                  discard={() => closeSession(draft, true)}
                />
                <Action
                  secondary
                  text="Lihat riwayat"
                  onPress={() => setScreen("history")}
                />
              </>
            )}
            {screen === "history" && (
              <>
                <Action
                  secondary
                  text="Lihat program"
                  onPress={() => setScreen("programs")}
                />
                {history.length === 0 && (
                  <Card>
                    <Text style={s.secondary}>
                      Belum ada sesi selesai. Pilih program untuk memulai.
                    </Text>
                  </Card>
                )}
                {history.map((log) => (
                  <Card key={log.id}>
                    <Row
                      icon="workout"
                      title={log.title}
                      detail={new Date(log.finished_at!).toLocaleString(
                        "id-ID",
                      )}
                      onPress={() => {
                        setDetail(log);
                        setScreen("summary");
                      }}
                    />
                    <Text style={s.secondary}>
                      {clock(log.duration_seconds)} · {totals(log.sets).count}{" "}
                      set · {number(totals(log.sets).volume)} kg
                    </Text>
                  </Card>
                ))}
              </>
            )}
            {screen === "summary" && detail && (
              <>
                <Section
                  title="Hasil latihan"
                  action="Semua sesi"
                  onPress={() => setScreen("history")}
                />
                <Summary log={detail} history={history} />
                <Action
                  text="Kembali ke Home"
                  onPress={() => router.dismissTo("/home")}
                />
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
