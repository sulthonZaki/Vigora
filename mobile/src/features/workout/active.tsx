import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
  StyleSheet,
} from "react-native";
import {
  Action,
  Card,
  Section,
  font,
  useDashboardStyles,
} from "../../components/Dashboard";
import { themedStyles, useColors } from "../../theme/tokens";
import { blank, totals, type Draft, type Entry } from "../../services/training";
import { useCatalog } from "./catalog";

export function clock(seconds: number) {
  const h = Math.floor(seconds / 3600);
  return (
    (h ? h + ":" : "") +
    [Math.floor(seconds / 60) % 60, seconds % 60]
      .map((value) => String(value).padStart(2, "0"))
      .join(":")
  );
}

export function Timer({
  draft,
  change,
}: {
  draft: Draft;
  change: (next: Draft) => void;
}) {
  const [now, setNow] = useState(Date.now);
  const s = useDashboardStyles(),
    t = useStyles();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const remaining = Math.max(0, Math.ceil((draft.restUntil - now) / 1000));
  return (
    <View style={{ paddingHorizontal: 20, paddingVertical: 6 }}>
      <View style={[s.section, { flexWrap: "wrap" }]}>
        <View>
          <Text style={s.secondary}>Durasi sesi</Text>
          <Text style={t.time}>
            {clock(
              Math.max(
                0,
                Math.floor((now - Date.parse(draft.started_at)) / 1000),
              ),
            )}
          </Text>
        </View>
        <View>
          <Text accessibilityLiveRegion="polite" style={s.secondary}>
            {draft.restUntil && !remaining ? "Jeda selesai" : "Istirahat"}
          </Text>
          <Text style={t.time}>
            {clock(remaining || (!draft.restUntil ? draft.restLength : 0))}
          </Text>
        </View>
      </View>
      {remaining > 0 && (
        <Pressable
          onPress={() => change({ ...draft, restUntil: 0 })}
          accessibilityRole="button"
          style={{ minHeight: 44, justifyContent: "center" }}
        >
          <Text style={s.rowTitle}>Lewati jeda</Text>
        </Pressable>
      )}
    </View>
  );
}

function RestSettings({
  draft,
  change,
}: {
  draft: Draft;
  change: (next: Draft) => void;
}) {
  const s = useDashboardStyles(),
    t = useStyles();
  const remaining = draft.restUntil > Date.now();
  return (
    <Card>
      <Text style={s.rowTitle}>Jeda otomatis setelah set</Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {[30, 60, 90, 120].map((length) => (
          <Pressable
            key={length}
            accessibilityRole="radio"
            accessibilityState={{ checked: length === draft.restLength }}
            onPress={() =>
              change({
                ...draft,
                restLength: length,
                restUntil: remaining ? Date.now() + 1000 * length : 0,
              })
            }
            style={[t.chip, draft.restLength === length && t.selected]}
          >
            <Text style={s.rowTitle}>{length} dtk</Text>
          </Pressable>
        ))}
      </View>
      <Action
        secondary
        text="Mulai ulang jeda"
        onPress={() =>
          change({ ...draft, restUntil: Date.now() + 1000 * draft.restLength })
        }
      />
    </Card>
  );
}

function Field({
  value,
  label,
  decimal,
  onChange,
}: {
  value: number;
  label: string;
  decimal?: boolean;
  onChange: (n: number) => void;
}) {
  const t = useStyles(),
    c = useColors();
  const [text, setText] = useState<string | null>(null);
  return (
    <TextInput
      style={t.field}
      accessibilityLabel={label}
      value={text ?? String(value)}
      selectTextOnFocus
      keyboardType={decimal ? "decimal-pad" : "number-pad"}
      placeholder="0"
      placeholderTextColor={c.textSecondary}
      onBlur={() => setText(null)}
      onChangeText={(raw) => {
        const str = raw.replace(",", ".");
        if (
          !(decimal ? /^\d{0,4}(\.\d{0,2})?$/ : /^\d{0,3}$/).test(str) ||
          Number(str) > 5000
        )
          return;
        setText(raw);
        onChange(Number(str) || 0);
      }}
    />
  );
}

export function Active({
  draft,
  change,
  finish,
  discard,
  busy,
}: {
  draft: Draft;
  change: (next: Draft) => void;
  finish: () => void;
  discard: () => void;
  busy: boolean;
}) {
  const s = useDashboardStyles(),
    t = useStyles(),
    c = useColors();
  const [search, setSearch] = useState<string | null>(null);
  const catalog = useCatalog();
  const names = [...new Set(draft.sets.map((set) => set.exercise_name))];
  const stats = totals(draft.sets);
  function patch(index: number, values: Partial<Entry>) {
    const sets = [...draft.sets];
    sets[index] = { ...sets[index], ...values };
    if (!sets[index].reps) sets[index].completed = 0;
    change({
      ...draft,
      sets,
      restUntil: values.completed
        ? Date.now() + draft.restLength * 1000
        : draft.restUntil,
    });
  }
  function remove(name: string, index?: number) {
    Alert.alert(index == null ? "Hapus gerakan?" : "Hapus set?", name, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () =>
          change({
            ...draft,
            sets: draft.sets.filter((set, i) =>
              index == null ? set.exercise_name !== name : i !== index,
            ),
          }),
      },
    ]);
  }
  return (
    <>
      <TextInput
        style={t.title}
        maxLength={120}
        value={draft.title}
        accessibilityLabel="Nama latihan"
        placeholder="Nama latihan"
        placeholderTextColor={c.textSecondary}
        onChangeText={(title) => change({ ...draft, title })}
      />
      <RestSettings draft={draft} change={change} />
      <Section title="Catatan set" />
      <Text style={s.secondary}>
        {stats.count} / {draft.sets.length} set selesai · {stats.reps} repetisi
        · {stats.volume} kg volume
      </Text>
      {names.map((name) => (
        <Card key={name}>
          <Section title={name} action="Hapus" onPress={() => remove(name)} />
          <View style={t.row}>
            <Text style={[s.secondary, { width: 26 }]}>Set</Text>
            <Text style={[s.secondary, { flex: 1 }]}>Reps</Text>
            <Text style={[s.secondary, { flex: 1 }]}>Kg</Text>
            <Text style={[s.secondary, { width: 96 }]}>Selesai</Text>
          </View>
          {draft.sets
            .map((item, index) => ({ item, index }))
            .filter((row) => row.item.exercise_name === name)
            .map(({ item, index }, i) => (
              <View key={index} style={t.row}>
                <Text style={[s.rowTitle, { width: 26 }]}>{i + 1}</Text>
                <Field
                  label={name + " repetisi set " + (i + 1)}
                  value={item.reps}
                  onChange={(reps) => patch(index, { reps })}
                />
                <Field
                  label={name + " kg set " + (i + 1)}
                  value={item.weight_kg}
                  decimal
                  onChange={(weight_kg) => patch(index, { weight_kg })}
                />
                <Pressable
                  style={[t.check, !!item.completed && t.selected]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !!item.completed }}
                  accessibilityLabel={"Selesaikan set " + (i + 1) + " " + name}
                  onPress={() =>
                    item.reps
                      ? patch(index, { completed: item.completed ? 0 : 1 })
                      : Alert.alert("Isi repetisi terlebih dahulu")
                  }
                >
                  <Text style={s.sectionTitle}>
                    {item.completed ? "✓" : "○"}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Hapus set " + (i + 1) + " " + name}
                  style={t.delete}
                  onPress={() => remove(name, index)}
                >
                  <Text style={s.sectionTitle}>−</Text>
                </Pressable>
              </View>
            ))}
          <Action
            secondary
            text="+ Tambah set"
            onPress={() =>
              change({ ...draft, sets: [...draft.sets, blank(name)] })
            }
          />
        </Card>
      ))}
      <Action
        secondary
        icon="book"
        text={search === null ? "Tambah gerakan" : "Tutup daftar"}
        onPress={() => setSearch(search === null ? "" : null)}
      />
      {search !== null && (
        <Card>
          <TextInput
            value={search}
            onChangeText={setSearch}
            accessibilityLabel="Cari gerakan"
            style={t.input}
            placeholder="Cari gerakan"
            placeholderTextColor={c.textSecondary}
          />
          {catalog
            .filter(
              (e) =>
                !names.includes(e.name) &&
                e.name.toLowerCase().includes(search.trim().toLowerCase()),
            )
            .map((e) => (
              <Action
                key={e.id}
                text={e.name}
                secondary
                onPress={() => {
                  change({ ...draft, sets: [...draft.sets, blank(e.name)] });
                  setSearch(null);
                }}
              />
            ))}
        </Card>
      )}
      <TextInput
        style={t.input}
        value={draft.notes}
        multiline
        maxLength={5000}
        accessibilityLabel="Catatan sesi"
        placeholder="Catatan sesi"
        placeholderTextColor={c.textSecondary}
        onChangeText={(notes) => change({ ...draft, notes })}
      />
      <Action
        text={busy ? "Menyimpan…" : "Selesaikan latihan"}
        onPress={finish}
      />
      <Action secondary text="Batalkan latihan" onPress={discard} />
    </>
  );
}

const useStyles = themedStyles((c) =>
  StyleSheet.create({
    title: {
      fontFamily: font.heavy,
      color: c.ink,
      fontSize: 24,
      minHeight: 48,
    },
    time: {
      fontFamily: font.heavy,
      color: c.tealText,
      fontSize: 25,
      fontVariant: ["tabular-nums"],
    },
    row: { flexDirection: "row", alignItems: "center", gap: 4 },
    chip: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 48,
      borderRadius: 10,
      backgroundColor: c.surface,
    },
    field: {
      flex: 1,
      minHeight: 48,
      borderRadius: 8,
      color: c.ink,
      backgroundColor: c.background,
      paddingHorizontal: 5,
      fontSize: 16,
      textAlign: "center",
    },
    input: {
      minHeight: 54,
      color: c.ink,
      backgroundColor: c.surface,
      borderRadius: 12,
      padding: 12,
      fontSize: 16,
      borderWidth: 1,
      borderColor: c.border,
    },
    check: {
      height: 48,
      width: 48,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.background,
    },
    delete: {
      minHeight: 48,
      width: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    selected: {
      borderWidth: 2,
      borderColor: c.tealText,
      backgroundColor: c.tint,
    },
  }),
);
