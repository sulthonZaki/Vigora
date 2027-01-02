import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Action,
  Section,
  useDashboardStyles,
} from "../../components/Dashboard";
import { useColors } from "../../theme/tokens";
import {
  categories,
  type Category,
  type NutritionEntry,
  addNutritionEntry,
  editNutritionEntry,
} from "../../data/nutrition";
import {
  catalog,
  saveGoals,
  type Food,
  type Goals,
} from "../../services/nutrition";
import { checkOwner } from "../../services/training";

export const fmt = (n: number) =>
  n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
export type Editor =
  | { kind: "goals"; goals: Goals }
  | { kind: "meal"; category: Category; row?: NutritionEntry };
type Props = {
  owner: string;
  day: string;
  editor: Editor;
  close: () => void;
  saved: () => void;
};
const num = (v: string) =>
  /^\d*([.,]\d+)?$/.test(v.trim()) && v.trim()
    ? Number(v.replace(",", "."))
    : NaN;
function Field({
  label,
  value,
  set,
  text = false,
  limit = 12,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  text?: boolean;
  limit?: number;
}) {
  const s = useDashboardStyles(),
    c = useColors();
  return (
    <View style={{ flexGrow: 1, flexBasis: 130, gap: 5 }}>
      <Text style={s.secondary}>{label}</Text>
      <TextInput
        style={{
          borderWidth: 1,
          borderRadius: 10,
          paddingHorizontal: 12,
          minHeight: 48,
          color: c.ink,
          borderColor: c.border,
          backgroundColor: c.background,
        }}
        accessibilityLabel={label}
        keyboardType={text ? "default" : "decimal-pad"}
        maxLength={limit}
        value={value}
        onChangeText={set}
      />
    </View>
  );
}
function Search({
  owner,
  pick,
}: {
  owner: string;
  pick: (item: Food | null) => void;
}) {
  const [items, setItems] = useState<Food[]>(),
    [query, setQuery] = useState("");
  const c = useColors(),
    s = useDashboardStyles();
  useEffect(() => {
    let live = true;
    catalog(owner)
      .then((list) => {
        if (live) setItems(list);
      })
      .catch(() => {
        if (live) setItems([]);
      });
    return () => {
      live = false;
    };
  }, [owner]);
  const q = query.trim().toLowerCase();
  return (
    <View style={{ flex: 1, gap: 12 }}>
      <TextInput
        autoFocus
        placeholder="Cari nasi, ayam, tempe…"
        placeholderTextColor={c.textSecondary}
        accessibilityLabel="Cari makanan"
        style={{
          backgroundColor: c.background,
          color: c.ink,
          borderRadius: 12,
          minHeight: 50,
          paddingHorizontal: 16,
        }}
        value={query}
        onChangeText={setQuery}
      />
      <Action text="Masukkan manual" secondary onPress={() => pick(null)} />
      <Text style={s.secondary}>
        Perkiraan per 100 g · Sesuaikan dengan label atau resep.
      </Text>
      <FlatList
        keyboardShouldPersistTaps="handled"
        data={
          items?.filter((item) => item.food_name.toLowerCase().includes(q)) ??
          []
        }
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={
          <Text style={s.secondary}>
            {!items
              ? "Memuat katalog…"
              : !items.length
                ? "Katalog perlu koneksi saat pertama dibuka."
                : "Tidak ditemukan. Coba nama lain atau masukkan manual."}
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => pick(item)}
            style={{
              paddingVertical: 14,
              borderBottomWidth: 1,
              borderColor: c.border,
              gap: 5,
            }}
          >
            <View style={s.section}>
              <Text style={[s.rowTitle, { flex: 1 }]}>{item.food_name}</Text>
              <Text style={s.link}>{fmt(item.calories)} kkal</Text>
            </View>
            <Text style={s.secondary}>
              Protein {fmt(item.protein_g)} · Karbo {fmt(item.carbs_g)} · Lemak{" "}
              {fmt(item.fat_g)} g
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}
export function NutritionEditor({ owner, day, editor, close, saved }: Props) {
  const c = useColors(),
    s = useDashboardStyles();
  const g = editor.kind === "goals" ? editor.goals : null,
    row = editor.kind === "meal" ? editor.row : undefined;
  const [search, setSearch] = useState(!g && !row),
    [busy, setBusy] = useState(false);
  const [category, setCategory] = useState<Category>(
    editor.kind === "meal" ? editor.category : "other",
  );
  const [name, setName] = useState(row?.food_name ?? ""),
    [unit, setUnit] = useState(row?.serving_label ?? "1 porsi"),
    [portion, setPortion] = useState(String(row?.servings ?? 1));
  const [values, setValues] = useState(
    [
      g?.calorie_target ?? row?.calories,
      g?.protein_target ?? row?.protein_g,
      g?.carb_target ?? row?.carbs_g,
      g?.fat_target ?? row?.fat_g,
    ].map((n) => String(n ?? "")),
  );
  function pick(food: Food | null) {
    setName(food?.food_name ?? "");
    setUnit(food?.serving_label ?? "1 porsi");
    setPortion("1");
    setValues(
      food
        ? [food.calories, food.protein_g, food.carbs_g, food.fat_g].map(String)
        : ["", "", "", ""],
    );
    setSearch(false);
  }
  const [calories, protein_g, carbs_g, fat_g] = values.map(num),
    servings = num(portion);
  async function save() {
    if (busy) return;
    if (
      values.some((v, i) => !(num(v) >= 0 && num(v) <= (i ? 10000 : 100000))) ||
      !calories
    )
      return Alert.alert(
        "Periksa nilai",
        "Isi kalori di atas nol dan semua makro dengan angka nol atau lebih.",
      );
    if (
      !g &&
      (!name.trim() || !unit.trim() || !(servings >= 0.001 && servings <= 1000))
    )
      return Alert.alert(
        "Periksa makanan",
        "Isi nama, takaran dan jumlah porsi antara 0,001 dan 1.000.",
      );
    setBusy(true);
    try {
      checkOwner(owner);
      if (g)
        await saveGoals(owner, {
          calorie_target: calories,
          protein_target: protein_g,
          carb_target: carbs_g,
          fat_target: fat_g,
        });
      else {
        const data = {
          category,
          logged_on: day,
          food_name: name.trim(),
          serving_label: unit.trim(),
          servings,
          calories,
          protein_g,
          carbs_g,
          fat_g,
        };
        if (row) await editNutritionEntry({ ...row, ...data });
        else await addNutritionEntry(data);
      }
      saved();
    } catch {
      setBusy(false);
      Alert.alert(
        "Belum tersimpan",
        g ? "Periksa koneksi lalu coba lagi." : "Coba lagi.",
      );
    }
  }
  const back = () => {
    if (!busy) {
      if (!search && !row && !g) setSearch(true);
      else close();
    }
  };
  return (
    <Modal visible animationType="slide" onRequestClose={back}>
      <SafeAreaView style={s.page}>
        <KeyboardAvoidingView
          style={{ flex: 1, paddingHorizontal: 18, gap: 12 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Section
            title={
              g
                ? "Target harian"
                : row
                  ? "Edit makanan"
                  : search
                    ? "Cari makanan"
                    : "Detail makanan"
            }
            action={!search && !row && !g ? "Kembali" : "Batal"}
            onPress={back}
          />
          {search ? (
            <Search owner={owner} pick={pick} />
          ) : (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 16, paddingBottom: 40 }}
            >
              {!g && (
                <>
                  <View
                    style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
                  >
                    {(Object.keys(categories) as Category[])
                      .filter((k) => k !== "other" || row?.category === "other")
                      .map((k) => (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ selected: k === category }}
                          key={k}
                          onPress={() => setCategory(k)}
                          style={{
                            backgroundColor:
                              k === category ? c.tint : c.surface,
                            paddingHorizontal: 12,
                            minHeight: 44,
                            justifyContent: "center",
                            borderRadius: 10,
                          }}
                        >
                          <Text style={k === category ? s.link : s.secondary}>
                            {categories[k]}
                          </Text>
                        </Pressable>
                      ))}
                  </View>
                  <View style={{ flexDirection: "row" }}>
                    <Field
                      text
                      limit={160}
                      label="Nama makanan"
                      value={name}
                      set={setName}
                    />
                  </View>
                  <View
                    style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}
                  >
                    <Field
                      text
                      limit={100}
                      label="Takaran satu porsi"
                      value={unit}
                      set={setUnit}
                    />
                    <Field
                      label="Jumlah porsi"
                      value={portion}
                      set={setPortion}
                    />
                  </View>
                  <Text style={s.secondary}>
                    Untuk takaran 100 g, isi 1,5 porsi jika kamu makan 150 g.
                  </Text>
                </>
              )}
              <Text style={s.sectionTitle}>
                {g ? "Target per hari" : "Nilai per porsi"}
              </Text>
              <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
                {[
                  "Kalori (kkal)",
                  "Protein (g)",
                  "Karbohidrat (g)",
                  "Lemak (g)",
                ].map((label, i) => (
                  <Field
                    key={label}
                    label={label}
                    value={values[i]}
                    set={(v) =>
                      setValues((old) => old.map((x, j) => (i === j ? v : x)))
                    }
                  />
                ))}
              </View>
              {g ? (
                <Text style={s.secondary}>
                  Target berlaku untuk semua tanggal. Sesuaikan dengan
                  kebutuhanmu.
                </Text>
              ) : (
                Number.isFinite(calories * servings) && (
                  <Text style={s.rowTitle}>
                    Total {fmt(calories * servings)} kkal
                    {values.every((v) => Number.isFinite(num(v)))
                      ? " · P " +
                        fmt(protein_g * servings) +
                        " g · K " +
                        fmt(carbs_g * servings) +
                        " g · L " +
                        fmt(fat_g * servings) +
                        " g"
                      : ""}
                  </Text>
                )
              )}
              <Action
                text={
                  busy
                    ? "Menyimpan…"
                    : g
                      ? "Simpan target"
                      : row
                        ? "Simpan perubahan"
                        : "Tambah ke jurnal"
                }
                onPress={() => void save()}
              />
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
