import { useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import {
  Action,
  Card,
  Row,
  Section,
  number,
  useDashboardStyles,
} from "../../components/Dashboard";
import { useColors } from "../../theme/tokens";
import {
  records,
  totals,
  uid,
  type Log,
  type Plan,
} from "../../services/training";
import { clock } from "./active";
import { routines, useCatalog } from "./catalog";

export function Editor({
  plan,
  save,
  close,
}: {
  plan: Plan;
  save: (value: Plan) => void;
  close: () => void;
}) {
  const [title, setTitle] = useState(plan.title);
  const [picked, setPicked] = useState(plan.exercises);
  const [filter, setFilter] = useState("");
  const catalog = useCatalog(),
    c = useColors(),
    s = useDashboardStyles();
  const input = {
    minHeight: 52,
    paddingHorizontal: 14,
    fontSize: 16,
    color: c.ink,
    backgroundColor: c.surface,
    borderRadius: 12,
  };
  const selected = picked
    .map((id) => catalog.find((e) => e.id === id)?.name)
    .join(" · ");
  return (
    <>
      <TextInput
        style={input}
        maxLength={80}
        placeholder="Nama program"
        accessibilityLabel="Nama program"
        placeholderTextColor={c.textSecondary}
        value={title}
        onChangeText={setTitle}
      />
      <Text style={s.secondary}>
        {selected || "Pilih gerakan sesuai urutan latihan."}
      </Text>
      <Action
        text="Simpan program"
        onPress={() =>
          title.trim() && picked.length
            ? save({ ...plan, title: title.trim(), exercises: picked })
            : Alert.alert("Isi nama dan pilih minimal satu gerakan.")
        }
      />
      <Action secondary text="Batal" onPress={close} />
      <TextInput
        style={input}
        value={filter}
        onChangeText={setFilter}
        accessibilityLabel="Cari gerakan"
        placeholder="Cari gerakan atau otot"
        placeholderTextColor={c.textSecondary}
      />
      <Card>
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
                <Text
                  style={[s.sectionTitle, { color: c.tealText, width: 32 }]}
                >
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
      </Card>
    </>
  );
}

export function Programs({
  plans,
  start,
  edit,
  remove,
}: {
  plans: Plan[];
  start: (plan: Plan) => void;
  edit: (plan: Plan) => void;
  remove: (plan: Plan) => void;
}) {
  const [selected, setSelected] = useState("Full Body");
  const catalog = useCatalog(),
    s = useDashboardStyles();
  const routine = routines.find((r) => r.title === selected)!;
  function preview(plan: Plan, custom = false) {
    const list = plan.exercises
      .map((id) => catalog.find((e) => e.id === id)?.name)
      .join(" · ");
    return (
      <Card key={plan.id}>
        <Section
          title={plan.title}
          action={custom ? "Edit" : "Sesuaikan"}
          onPress={() => edit(custom ? plan : { ...plan, id: uid() })}
        />
        <Text style={s.secondary}>{list}</Text>
        <Action text="Mulai sesi" icon="workout" onPress={() => start(plan)} />
        {custom && (
          <Action secondary text="Hapus program" onPress={() => remove(plan)} />
        )}
      </Card>
    );
  }
  return (
    <>
      <Action
        secondary
        icon="book"
        text="Buat program sendiri"
        onPress={() => edit({ id: uid(), title: "", exercises: [] })}
      />
      {plans.length > 0 && <Section title="Program saya" />}
      {plans.map((plan) => preview(plan, true))}
      <Section title="Pilih pola latihan" />
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {routines.map((r) => (
          <View style={{ width: "48%" }} key={r.title}>
            <Action
              secondary={selected !== r.title}
              text={r.title}
              onPress={() => setSelected(r.title)}
            />
          </View>
        ))}
      </View>
      {routine.days.map((plan) => preview(plan))}
    </>
  );
}

export function Summary({ log, history }: { log: Log; history: Log[] }) {
  const s = useDashboardStyles();
  const stats = totals(log.sets),
    best = records(log, history);
  return (
    <>
      <Card tint>
        <Text style={s.title}>{log.title}</Text>
        <Text style={s.secondary}>
          {new Date(log.finished_at!).toLocaleString("id-ID")} ·{" "}
          {clock(log.duration_seconds)}
        </Text>
        <Text style={s.bigNumber}>{number(stats.volume)} kg</Text>
        <Text style={s.secondary}>Volume dari set selesai</Text>
        <Text style={s.rowTitle}>
          {stats.exercises} gerakan · {stats.count} set · {stats.reps} reps
        </Text>
        {!!log.notes && (
          <Text selectable style={s.rowTitle}>
            {log.notes}
          </Text>
        )}
      </Card>
      {!!best.length && (
        <Card>
          <Section title="Rekor saat sesi ini" />
          {best.map((item) => (
            <Row
              key={item.exercise_name}
              icon="target"
              title={item.exercise_name}
              detail={item.reps + " reps · " + number(item.weight_kg) + " kg"}
            />
          ))}
        </Card>
      )}
      {[...new Set(log.sets.map((item) => item.exercise_name))].map((name) => (
        <Card key={name}>
          <Text style={s.sectionTitle}>{name}</Text>
          {log.sets
            .filter((item) => item.exercise_name === name)
            .map((item, i) => (
              <View style={s.section} key={i}>
                <Text style={s.secondary}>
                  Set {i + 1}
                  {!item.completed ? " · dilewati" : ""}
                </Text>
                <Text style={s.rowTitle}>
                  {item.reps} × {number(item.weight_kg)} kg
                </Text>
              </View>
            ))}
        </Card>
      ))}
    </>
  );
}
