import { Today } from "../../features/workout/planner";
import { useCallback, useState } from "react";
import {
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Svg, { Circle } from "react-native-svg";
import {
  Action,
  Card,
  Row,
  Section,
  font,
  label,
  number,
  useDashboardProfile,
  useDashboardStyles,
} from "../../components/Dashboard";
import { VigoraIcon, type IconName } from "../../components/VigoraIcon";
import {
  localDay,
  refreshDashboard,
  setWeightTarget,
  type Summary,
} from "../../services/dashboard";
import { apiMessage } from "../../services/api";
import { useColors, themedStyles } from "../../theme/tokens";

const duration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours) return hours + " j " + minutes + " m";
  return minutes ? minutes + " m" : seconds + " dtk";
};
const dateLabel = (day: string) =>
  new Date(day + "T12:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
const days = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function Weekly({ data }: { data: Summary }) {
  const c = useColors(),
    s = useDashboardStyles(),
    h = useStyles();
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const ratio = data.target_days
    ? Math.min(1, data.active_days / data.target_days)
    : 0;
  const circumference = 2 * Math.PI * 58;
  return (
    <View style={h.week}>
      <View style={[s.section, { flexWrap: "wrap" }]}>
        <Text style={s.sectionTitle}>Latihan minggu ini</Text>
        <Text style={s.secondary}>
          {dateLabel(data.week[0].day)} – {dateLabel(data.week[6].day)}
        </Text>
      </View>
      <View
        style={{
          flexDirection: width < 355 || fontScale > 1.25 ? "column" : "row",
          alignItems: "center",
          gap: 20,
        }}
      >
        <View
          accessible
          accessibilityLabel={
            data.active_days + " dari " + data.target_days + " hari latihan"
          }
          style={h.ring}
        >
          <Svg width={134} height={134} viewBox="0 0 134 134">
            <Circle
              cx="67"
              cy="67"
              r="58"
              fill="none"
              stroke={c.border}
              strokeWidth="10"
            />
            {ratio > 0 && (
              <Circle
                cx="67"
                cy="67"
                r="58"
                fill="none"
                stroke={c.primary}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={[circumference, circumference]}
                strokeDashoffset={circumference * (1 - ratio)}
                transform="rotate(-90 67 67)"
              />
            )}
          </Svg>
          <View style={h.center}>
            <Text style={h.count} maxFontSizeMultiplier={1.2}>
              {data.active_days}
              <Text style={h.goal}> / {data.target_days ?? "–"}</Text>
            </Text>
            <Text style={s.secondary} maxFontSizeMultiplier={1.25}>
              hari aktif
            </Text>
          </View>
        </View>
        <View
          style={{
            flexGrow: 1,
            gap: 12,
            alignSelf: "stretch",
            justifyContent: "center",
          }}
        >
          <View>
            <Text style={s.secondary}>{data.sessions} sesi minggu ini</Text>
            <Text style={h.figure}>{duration(data.weekly_seconds)}</Text>
          </View>
          <View>
            <Text style={s.secondary}>Streak latihan</Text>
            <Text style={h.figure}>{data.streak} hari</Text>
          </View>
        </View>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {data.week.map((item, i) => (
          <View
            key={item.day}
            accessible
            accessibilityLabel={
              days[i] + " " + dateLabel(item.day) + ", " + item.count + " sesi"
            }
            style={{ alignItems: "center", gap: 6 }}
          >
            <Text
              style={[
                s.secondary,
                item.day === data.day && { color: c.tealText },
              ]}
              maxFontSizeMultiplier={1.15}
            >
              {days[i]}
            </Text>
            <View
              style={[
                h.dot,
                item.day === data.day && { borderColor: c.tealText },
                item.count > 0 && { backgroundColor: c.primary },
              ]}
            >
              <Text
                maxFontSizeMultiplier={1.15}
                style={[h.day, item.count > 0 && { color: c.onPrimary }]}
              >
                {item.count ? "✓" : Number(item.day.slice(-2))}
              </Text>
            </View>
          </View>
        ))}
      </View>
      <Action
        text="Mulai workout"
        icon="workout"
        onPress={() => router.navigate("/workout-session")}
      />
    </View>
  );
}

function suggestion(data: Summary) {
  if (data.target_days && data.active_days >= data.target_days)
    return "Target mingguan tercapai. Tinjau jadwal latihanmu untuk minggu depan.";
  if (data.recent?.day === data.day)
    return "Latihan hari ini sudah tercatat. Periksa catatan makan dan air hari ini.";
  if (!data.active_days)
    return "Pilih sesi pertama minggu ini sesuai program latihanmu.";
  return (
    "Tinggal " +
    ((data.target_days ?? 7) - data.active_days) +
    " hari aktif untuk mencapai target minggu ini. Cek jadwal latihanmu."
  );
}

function Nutrition({ data }: { data: Summary }) {
  const s = useDashboardStyles(),
    h = useStyles(),
    c = useColors();
  const router = useRouter();
  const n = data.nutrition,
    t = data.targets;
  const remaining = t.calories - n.calories;
  return (
    <Card>
      <Section
        title="Nutrisi hari ini"
        action="Tambah"
        onPress={() => router.navigate("/nutrition")}
      />
      <Text style={h.figure}>
        {number(n.calories)}
        <Text style={s.secondary}> / {number(t.calories)} kkal</Text>
      </Text>
      <View style={h.track}>
        <View
          style={{
            height: 8,
            backgroundColor: remaining < 0 ? c.warning : c.primary,
            width: (Math.min(
              100,
              (100 * n.calories) / Math.max(1, t.calories),
            ) + "%") as `${number}%`,
          }}
        />
      </View>
      <Text style={s.secondary}>
        {remaining >= 0 ? "Sisa " : "Lebih "}
        {number(Math.abs(remaining))} kkal · Air {number(n.water_ml)} ml
      </Text>
      <View style={s.divider} />
      {(
        [
          ["Protein", "protein"],
          ["Karbohidrat", "carbs"],
          ["Lemak", "fat"],
        ] as const
      ).map(([name, key]) => (
        <View key={key} style={s.section}>
          <Text style={s.rowTitle}>{name}</Text>
          <Text style={s.secondary}>
            {number(n[key])} / {number(t[key])} g
          </Text>
        </View>
      ))}
    </Card>
  );
}

function BodyWeight({
  owner,
  data,
  reload,
}: {
  owner: string;
  data: Summary;
  reload: () => Promise<unknown>;
}) {
  const s = useDashboardStyles(),
    h = useStyles(),
    c = useColors();
  const router = useRouter();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (busy || draft === null) return;
    const value = draft.trim() ? Number(draft.replace(",", ".")) : null;
    if (
      value !== null &&
      (!Number.isFinite(value) || value < 0.1 || value > 1000)
    ) {
      setError("Masukkan berat antara 0,1 dan 1.000 kg.");
      return;
    }
    setBusy(true);
    try {
      await setWeightTarget(owner, value);
      await reload();
      setDraft(null);
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <Section
        title="Berat badan"
        action="Catat"
        onPress={() => router.navigate("/progress")}
      />
      <View style={s.metricsRow}>
        <View style={s.metric}>
          <Text style={s.secondary}>
            {data.weighed_on ? dateLabel(data.weighed_on) : "Berat awal"}
          </Text>
          <Text style={h.figure}>{number(data.weight_kg)} kg</Text>
        </View>
        <View style={s.metric}>
          <Text style={s.secondary}>Target</Text>
          <Text style={h.figure}>
            {data.target_weight_kg
              ? number(data.target_weight_kg) + " kg"
              : "—"}
          </Text>
        </View>
      </View>
      {draft === null ? (
        <Action
          secondary
          text={data.target_weight_kg ? "Ubah target" : "Atur target"}
          icon="target"
          onPress={() => {
            setError("");
            setDraft(String(data.target_weight_kg ?? ""));
          }}
        />
      ) : (
        <>
          <Text style={s.secondary}>
            Target dalam kg. Kosongkan untuk menghapus target.
          </Text>
          <TextInput
            autoFocus
            keyboardType="decimal-pad"
            accessibilityLabel="Target berat dalam kilogram"
            editable={!busy}
            value={draft}
            onChangeText={setDraft}
            style={h.input}
          />
          {!!error && (
            <Text accessibilityRole="alert" style={{ color: c.error }}>
              {error}
            </Text>
          )}
          <Action
            text={busy ? "Menyimpan…" : "Simpan target"}
            onPress={() => void save()}
          />
          <Action
            secondary
            text="Batal"
            onPress={() => {
              if (!busy) setDraft(null);
            }}
          />
        </>
      )}
    </Card>
  );
}

function Shortcut({
  icon,
  title,
  onPress,
}: {
  icon: IconName;
  title: string;
  onPress: () => void;
}) {
  const h = useStyles(),
    c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [h.quick, pressed && { opacity: 0.6 }]}
    >
      <VigoraIcon name={icon} color={c.tealText} size={23} />
      <Text style={h.short}>{title}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const c = useColors(),
    h = useStyles(),
    s = useDashboardStyles();
  const { profile, loading, error, retry } = useDashboardProfile();
  const owner = profile?.owner_id;
  const [day, setDay] = useState(() => localDay());
  const query = useQuery({
    queryKey: ["dashboard", owner, day],
    enabled: false,
    retry: false,
    networkMode: "always",
    queryFn: ({ signal }) => refreshDashboard(owner!, day, signal),
  });
  const reload = query.refetch;
  useFocusEffect(
    useCallback(() => {
      function refresh() {
        const current = localDay();
        if (current !== day) setDay(current);
        else if (owner) void reload();
      }
      refresh();
      const listener = AppState.addEventListener("change", (state) => {
        if (state === "active") refresh();
      });
      const timer = setInterval(() => {
        if (localDay() !== day) refresh();
      }, 30000);
      return () => {
        listener.remove();
        clearInterval(timer);
      };
    }, [owner, day, reload]),
  );
  const info = query.data?.data;
  const name = (info?.name ?? profile?.name ?? "").trim().split(/\s+/)[0];
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={s.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={h.content}
        refreshControl={
          <RefreshControl
            refreshing={!!info && query.isFetching}
            tintColor={c.tealText}
            colors={[c.primary]}
            onRefresh={() => (owner ? void reload() : retry())}
          />
        }
      >
        <View style={s.section}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.secondary}>
              {new Date(day + "T12:00:00").toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </Text>
            <Text style={s.title} accessibilityRole="header">
              {name ? "Halo, " + name + "!" : "Vigora"}
            </Text>
            {profile && (
              <Text style={h.goalLabel}>
                {label(info?.goal ?? profile.goal)} ·{" "}
                {label(profile.workout_program)}
              </Text>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Profil dan pengaturan"
            style={h.avatar}
            onPress={() => router.navigate("/profile")}
          >
            <Text style={h.goal}>{name?.[0]?.toUpperCase() ?? "V"}</Text>
          </Pressable>
        </View>
        {(query.data?.cached || query.isError || error) && (
          <Card>
            <Text accessibilityLiveRegion="polite" style={s.secondary}>
              {error ||
                (info && query.data
                  ? "Sinkronisasi tertunda. Data terakhir pukul " +
                    new Date(query.data.refreshed).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    }) +
                    "."
                  : apiMessage(query.error))}
            </Text>
            <Action
              secondary
              text="Coba lagi"
              onPress={() => (error ? retry() : void reload())}
            />
          </Card>
        )}
        {owner && <Today owner={owner} date={day} />}
        {info ? (
          <Weekly data={info} />
        ) : !query.isError &&
          !error &&
          (loading || query.isFetching || !query.data) ? (
          <View style={h.week} accessibilityLabel="Memuat ringkasan">
            {[55, 100, 75].map((n) => (
              <View
                key={n}
                style={{
                  width: (n + "%") as `${number}%`,
                  backgroundColor: c.border,
                  height: n === 100 ? 120 : 24,
                  borderRadius: 12,
                }}
              />
            ))}
          </View>
        ) : (
          <Action
            icon="workout"
            text="Mulai workout"
            onPress={() => router.navigate("/workout-session")}
          />
        )}
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Shortcut
            title="Catat berat"
            icon="scale"
            onPress={() => router.navigate("/progress")}
          />
          <Shortcut
            title="Tambah makan"
            icon="nutrition"
            onPress={() => router.navigate("/nutrition")}
          />
          <Shortcut
            title="AI Trainer"
            icon="coach"
            onPress={() => router.navigate("/ai-coach")}
          />
        </View>
        {info && profile && (
          <>
            <View style={{ gap: 4 }}>
              <Section
                title="Latihan terakhir"
                action="Riwayat"
                onPress={() =>
                  router.push({
                    pathname: "/workout-session",
                    params: { view: "history" },
                  })
                }
              />
              {info.recent ? (
                <Row
                  icon="workout"
                  title={info.recent.title}
                  detail={
                    dateLabel(info.recent.day) +
                    " · " +
                    duration(info.recent.seconds)
                  }
                  onPress={() =>
                    router.push({
                      pathname: "/workout-session",
                      params: { view: "history" },
                    })
                  }
                />
              ) : (
                <Text style={s.secondary}>
                  Selesaikan sesi pertama untuk melihat riwayat latihanmu.
                </Text>
              )}
              <Text style={s.secondary}>
                Total durasi seluruh latihan · {duration(info.total_seconds)}
              </Text>
            </View>
            <Nutrition data={info} />
            <Card tint>
              <Row
                icon="calendar"
                title="Fokus hari ini"
                detail={suggestion(info)}
                onPress={() =>
                  router.navigate(
                    info.recent?.day === day &&
                      info.active_days < (info.target_days ?? 7)
                      ? "/nutrition"
                      : "/workout",
                  )
                }
              />
            </Card>
            <BodyWeight owner={profile.owner_id} data={info} reload={reload} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = themedStyles((c) =>
  StyleSheet.create({
    content: {
      padding: 20,
      gap: 20,
      paddingBottom: 48,
      width: "100%",
      maxWidth: 640,
      alignSelf: "center",
    },
    week: {
      backgroundColor: c.surface,
      borderRadius: 22,
      padding: 18,
      gap: 18,
    },
    ring: { width: 134, height: 134, alignSelf: "center" },
    center: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: "center",
      justifyContent: "center",
    },
    count: {
      fontFamily: font.heavy,
      fontSize: 40,
      color: c.ink,
      letterSpacing: -1,
    },
    goal: { fontFamily: font.bold, fontSize: 20, color: c.tealText },
    goalLabel: { fontFamily: font.bold, color: c.tealText, fontSize: 13 },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: c.tint,
      alignItems: "center",
      justifyContent: "center",
    },
    figure: {
      fontFamily: font.heavy,
      color: c.ink,
      fontSize: 23,
      letterSpacing: -0.5,
      fontVariant: ["tabular-nums"],
    },
    dot: {
      width: 29,
      height: 29,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: "transparent",
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: c.background,
    },
    day: { fontFamily: font.bold, fontSize: 12, color: c.ink },
    quick: {
      flex: 1,
      minHeight: 84,
      gap: 8,
      paddingVertical: 14,
      paddingHorizontal: 4,
      alignItems: "center",
      backgroundColor: c.surface,
      borderRadius: 16,
    },
    short: {
      fontFamily: font.bold,
      fontSize: 12,
      color: c.ink,
      textAlign: "center",
    },
    track: {
      height: 8,
      borderRadius: 4,
      backgroundColor: c.border,
      overflow: "hidden",
    },
    input: {
      color: c.ink,
      backgroundColor: c.background,
      fontSize: 18,
      padding: 14,
      minHeight: 52,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
    },
  }),
);
