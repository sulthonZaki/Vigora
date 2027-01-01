import { apiMessage } from '../services/api';
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { currentAccount } from '../stores/session';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getProfile, saveWorkoutPreference } from "../data/profile";
import { useColors, themedStyles } from "../theme/tokens";

const programs = [
  { id: "ppl", label: "Push Pull Legs" },
  { id: "upper_lower", label: "Upper Lower" },
  { id: "full_body", label: "Full Body" },
  { id: "custom", label: "Atur sendiri" },
] as const;

const equipmentOptions = [
  { id: "gym", label: "Gym" },
  { id: "home", label: "Rumah" },
  { id: "both", label: "Keduanya" },
] as const;

export default function WorkoutPreferencesScreen() {
  const colors=useColors();
  const styles=useStyles();

  const router = useRouter();
  const [program, setProgram] = useState<string | null>(null);
  const [days, setDays] = useState<number>(3);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const account = currentAccount();

        if (!account) {
          router.replace("/login");
          return;
        }

        const profile = await getProfile(account.id);

        if (!profile) {
          router.replace("/profile-setup");
          return;
        }

        if (!profile.goal) {
          router.replace("/goal");
          return;
        }

        setProgram(profile.workout_program);
        setDays(profile.workout_days ?? 3);
        setEquipment(profile.equipment);
      } catch {
        Alert.alert("Gagal membuka preferensi", "Coba lagi.");
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [router]);

  async function handleSave() {
    if (!program || !equipment || saving) return;

    const account = currentAccount();

    if (!account) {
      router.replace("/login");
      return;
    }

    setSaving(true);

    try {
      await saveWorkoutPreference(account.id, program, days, equipment);
      router.replace("/nutrition-target");
    } catch (error) {
      Alert.alert("Belum tersimpan",apiMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.step}>PROFIL AWAL · 3 DARI 4</Text>
        <Text style={styles.title}>Atur latihanmu</Text>
        <Text style={styles.description}>
          Pilihan ini menjadi titik awal untuk membuat jadwal mingguan.
        </Text>

        <Text style={styles.sectionTitle}>Jenis program</Text>
        {programs.map((item) => (
          <Pressable
            key={item.id}
            style={[
              styles.option,
              program === item.id && styles.selectedOption,
            ]}
            onPress={() => setProgram(item.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: program === item.id }}
          >
            <Text style={styles.optionText}>{item.label}</Text>
          </Pressable>
        ))}

        <Text style={styles.sectionTitle}>Hari latihan per minggu</Text>
        <View style={styles.row}>
          {[2, 3, 4, 5, 6].map((value) => (
            <Pressable
              key={value}
              style={[styles.day, days === value && styles.selectedOption]}
              onPress={() => setDays(value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: days === value }}
            >
              <Text style={styles.optionText}>{value}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Peralatan yang tersedia</Text>
        {equipmentOptions.map((item) => (
          <Pressable
            key={item.id}
            style={[
              styles.option,
              equipment === item.id && styles.selectedOption,
            ]}
            onPress={() => setEquipment(item.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: equipment === item.id }}
          >
            <Text style={styles.optionText}>{item.label}</Text>
          </Pressable>
        ))}

        <Pressable
          style={[
            styles.button,
            (!program || !equipment || saving) && styles.disabledButton,
          ]}
          onPress={handleSave}
          disabled={!program || !equipment || saving}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {saving ? "Menyimpan..." : "Simpan preferensi"}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = themedStyles(colors=>StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: colors.canvas,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: 24,
    paddingBottom: 40,
  },
  step: {
    marginTop: 24,
    color: colors.tealText,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  title: {
    marginTop: 12,
    color: colors.ink,
    fontSize: 28,
    fontWeight: "800",
  },
  description: {
    marginTop: 8,
    color: colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
  },
  sectionTitle: {
    marginTop: 28,
    marginBottom: 12,
    color: colors.ink,
    fontSize: 17,
    fontWeight: "700",
  },
  option: {
    minHeight: 52,
    marginBottom: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
    justifyContent: "center",
  },
  selectedOption: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.tint,
  },
  optionText: {
    color: colors.ink,
    fontSize: 16,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  day: {
    flex: 1,
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    minHeight: 54,
    marginTop: 30,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
}));
