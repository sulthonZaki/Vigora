import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import {
  Card,
  Heading,
  Section,
  useDashboardStyles,
} from "../../components/Dashboard";
import { DateField } from "../../components/DateField";
import {
  categories,
  getNutritionEntries,
  getWaterAmount,
  addWaterAmount,
  deleteNutritionEntry,
  updateNutritionServings,
  type Category,
  type NutritionEntry,
} from "../../data/nutrition";
import { getProfile } from "../../data/profile";
import {
  NutritionEditor,
  fmt,
  type Editor,
} from "../../features/nutrition/editor";
import { localDay } from "../../services/dashboard";
import { syncMeals, totals, type Goals } from "../../services/nutrition";
import { useSession } from "../../stores/session";
import { useColors } from "../../theme/tokens";

function Meter({
  name,
  value,
  target,
  color,
}: {
  name: string;
  value: number;
  target?: number | null;
  color: string;
}) {
  const c = useColors(),
    s = useDashboardStyles();
  return (
    <View style={{ gap: 6 }}>
      <View style={s.section}>
        <Text style={s.secondary}>{name}</Text>
        <Text style={s.rowTitle}>
          {fmt(value)}
          {target != null ? " / " + fmt(target) : ""} g
        </Text>
      </View>
      <View
        style={{ height: 6, backgroundColor: c.background, borderRadius: 4 }}
      >
        <View
          style={{
            height: 6,
            borderRadius: 4,
            backgroundColor: color,
            width: target
              ? ((Math.min(100, (value / target) * 100) + "%") as `${number}%`)
              : "0%",
          }}
        />
      </View>
    </View>
  );
}
export default function NutritionScreen() {
  const owner = useSession((st) => st.account?.id);
  const [day, setDay] = useState(() => localDay());
  return owner ? (
    <Journal key={owner + day} owner={owner} day={day} choose={setDay} />
  ) : null;
}

function Journal({
  owner,
  day,
  choose,
}: {
  owner: string;
  day: string;
  choose: (d: string) => void;
}) {
  const c = useColors(),
    s = useDashboardStyles();
  const [rows, setRows] = useState<NutritionEntry[]>([]),
    [goals, setGoals] = useState<Goals | null>(null),
    [water, setWater] = useState(0);
  const [status, setStatus] = useState("loading"),
    [revision, reload] = useState(0),
    [editor, setEditor] = useState<Editor>();
  const refresh = () => reload((v) => v + 1);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      async function read() {
        const [entries, ml, profile] = await Promise.all([
          getNutritionEntries(day),
          getWaterAmount(day),
          getProfile(owner),
        ]);
        if (!live) return;
        setRows(entries);
        setWater(ml);
        setGoals(profile);
      }
      async function run() {
        await read();
        if (!live) return;
        setStatus("sync");
        try {
          await syncMeals(owner, day);
        } catch {
          if (live) setStatus("offline");
          return;
        }
        if (live) {
          await read();
          if (live) setStatus("ready");
        }
      }
      run().catch(() => {
        if (live) setStatus("error");
      });
      return () => {
        live = false;
      };
    }, [owner, day, revision]),
  );

  async function adjust(change: Promise<unknown>) {
    try {
      await change;
      refresh();
    } catch {
      Alert.alert("Gagal mengubah catatan", "Coba lagi.");
    }
  }
  function remove(row: NutritionEntry) {
    Alert.alert(
      "Hapus makanan?",
      row.food_name + " akan dihapus dari jurnal.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => void adjust(deleteNutritionEntry(row.id)),
        },
      ],
    );
  }
  const total = totals(rows);
  const remaining =
    goals?.calorie_target != null
      ? goals.calorie_target - total.calories
      : null;
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <Heading title="Jurnal nutrisi" />
      <DateField label="Tanggal jurnal" value={day} onChange={choose} />
      {status === "loading" ? (
        <ActivityIndicator color={c.primary} />
      ) : status === "error" ? (
        <Section
          title="Jurnal gagal dimuat"
          action="Coba lagi"
          onPress={refresh}
        />
      ) : (
        <>
          {status === "offline" && (
            <Section
              title="Jurnal lokal · Belum sinkron"
              action="Coba lagi"
              onPress={refresh}
            />
          )}
          <Card>
            <Section
              title="Kalori harian"
              action="Atur target"
              onPress={() =>
                setEditor({
                  kind: "goals",
                  goals: goals ?? {
                    calorie_target: null,
                    protein_target: null,
                    carb_target: null,
                    fat_target: null,
                  },
                })
              }
            />
            <View>
              <Text style={[s.title, { fontSize: 32 }]}>
                {fmt(total.calories)}{" "}
                <Text style={s.secondary}>
                  {goals?.calorie_target
                    ? "dari " + fmt(goals.calorie_target) + " "
                    : ""}
                  kkal
                </Text>
              </Text>
              {remaining != null && (
                <Text
                  style={[
                    s.rowTitle,
                    { color: remaining < 0 ? c.warning : c.tealText },
                  ]}
                >
                  {remaining < 0
                    ? "Melebihi target " + fmt(-remaining)
                    : "Tersisa " + fmt(remaining)}{" "}
                  kkal
                </Text>
              )}
            </View>
            <Meter
              name="Protein"
              value={total.protein}
              target={goals?.protein_target}
              color={c.primaryDark}
            />
            <Meter
              name="Karbohidrat"
              value={total.carbs}
              target={goals?.carb_target}
              color={c.secondary}
            />
            <Meter
              name="Lemak"
              value={total.fat}
              target={goals?.fat_target}
              color={c.tertiary}
            />
          </Card>
          <View style={s.section}>
            <Text style={s.sectionTitle}>Catatan makan</Text>
            <Text style={s.secondary}>
              {status === "sync" ? "Menyinkronkan…" : rows.length + " makanan"}
            </Text>
          </View>
          <Card>
            {(Object.keys(categories) as Category[]).map((category) => {
              const group = rows.filter((r) => r.category === category);
              if (category === "other" && !group.length) return null;
              return (
                <View
                  key={category}
                  style={{
                    gap: 6,
                    borderTopWidth: category === "breakfast" ? 0 : 1,
                    borderColor: c.border,
                    paddingTop: category === "breakfast" ? 0 : 10,
                  }}
                >
                  <View style={s.section}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.rowTitle}>{categories[category]}</Text>
                      <Text style={s.secondary}>
                        {group.length
                          ? fmt(totals(group).calories) + " kkal"
                          : "Belum dicatat"}
                      </Text>
                    </View>
                    {category !== "other" && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={"Tambah " + categories[category]}
                        onPress={() => setEditor({ kind: "meal", category })}
                        style={{
                          backgroundColor: c.tint,
                          minHeight: 46,
                          paddingHorizontal: 14,
                          borderRadius: 12,
                          justifyContent: "center",
                        }}
                      >
                        <Text style={s.link}>+ Tambah</Text>
                      </Pressable>
                    )}
                  </View>
                  {group.map((row) => (
                    <View key={row.id} style={{ paddingTop: 10, gap: 6 }}>
                      <View style={s.section}>
                        <Text style={[s.rowTitle, { flex: 1 }]}>
                          {row.food_name}
                        </Text>
                        <Text style={s.rowTitle}>
                          {fmt(row.servings * row.calories)} kkal
                        </Text>
                      </View>
                      <Text style={s.secondary}>
                        {fmt(row.servings)} × {row.serving_label} · P{" "}
                        {fmt(row.protein_g * row.servings)} g · K{" "}
                        {fmt(row.carbs_g * row.servings)} g · L{" "}
                        {fmt(row.fat_g * row.servings)} g
                      </Text>
                      <View style={[s.section, { flexWrap: "wrap", gap: 6 }]}>
                        {[-0.5, 0.5].map((delta) => (
                          <Pressable
                            key={delta}
                            disabled={
                              row.servings + delta <= 0 ||
                              row.servings + delta > 1000
                            }
                            onPress={() =>
                              void adjust(
                                updateNutritionServings(
                                  row.id,
                                  Number((row.servings + delta).toFixed(3)),
                                ),
                              )
                            }
                            style={{
                              padding: 12,
                              opacity: row.servings + delta <= 0 ? 0.35 : 1,
                              backgroundColor: c.background,
                              borderRadius: 10,
                              minHeight: 44,
                            }}
                          >
                            <Text style={s.rowTitle}>
                              {delta > 0 ? "+" : "−"}0,5
                            </Text>
                          </Pressable>
                        ))}
                        <Pressable
                          accessibilityRole="button"
                          onPress={() =>
                            setEditor({ kind: "meal", row, category })
                          }
                          style={{ padding: 12, minHeight: 44 }}
                        >
                          <Text style={s.link}>Edit</Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => remove(row)}
                          style={{ padding: 12, minHeight: 44 }}
                        >
                          <Text style={[s.link, { color: c.error }]}>
                            Hapus
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              );
            })}
          </Card>
          <Card>
            <Section title="Pelacak air" />
            <Text style={s.title}>{fmt(water)} ml</Text>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {[-250, 250, 500].map((delta) => (
                <Pressable
                  key={delta}
                  style={{
                    flex: 1,
                    backgroundColor: c.tint,
                    minHeight: 48,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 10,
                  }}
                  onPress={() => void adjust(addWaterAmount(day, delta))}
                >
                  <Text style={s.link}>
                    {delta > 0 ? "+" : ""}
                    {delta} ml
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={s.secondary}>Air dicatat di perangkat ini.</Text>
          </Card>
          {editor && (
            <NutritionEditor
              editor={editor}
              owner={owner}
              day={day}
              close={() => setEditor(undefined)}
              saved={() => {
                setEditor(undefined);
                refresh();
              }}
            />
          )}
        </>
      )}
    </ScrollView>
  );
}
