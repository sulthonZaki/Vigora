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
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getProfile, saveNutritionTarget } from "../data/profile";
import { useColors, themedStyles } from "../theme/tokens";

function toNumber(value: string) {
  return Number(value.replace(",", "."));
}

export default function NutritionTargetScreen() {
  const colors=useColors();
  const styles=useStyles();

  const router = useRouter();
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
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

        if (!profile.workout_program) {
          router.replace("/workout-preferences");
          return;
        }

        if (profile.calorie_target !== null) {
          setCalories(String(profile.calorie_target));
        }
        if (profile.protein_target !== null) {
          setProtein(String(profile.protein_target));
        }
        if (profile.carb_target !== null) {
          setCarbs(String(profile.carb_target));
        }
        if (profile.fat_target !== null) {
          setFat(String(profile.fat_target));
        }
      } catch {
        Alert.alert("Gagal membuka target nutrisi", "Coba lagi.");
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [router]);

  async function handleSave() {
    if (saving) return;

    const values = [
      toNumber(calories),
      toNumber(protein),
      toNumber(carbs),
      toNumber(fat),
    ];

    if (
      [calories, protein, carbs, fat].some((value) => !value.trim()) ||
      values.some((value) => !Number.isFinite(value)) ||
      values[0] <= 0 ||
      values.slice(1).some((value) => value < 0)
    ) {
      Alert.alert(
        "Periksa target",
        "Isi seluruh target. Kalori harus lebih dari nol dan makro tidak boleh negatif.",
      );
      return;
    }

    const account = currentAccount();

    if (!account) {
      router.replace("/login");
      return;
    }

    setSaving(true);

    try {
      await saveNutritionTarget(
        account.id,
        values[0],
        values[1],
        values[2],
        values[3],
      );
      router.replace("/onboarding-complete");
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
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.step}>PROFIL AWAL · 4 DARI 4</Text>
        <Text style={styles.title}>Target nutrisi harian</Text>
        <Text style={styles.description}>
          Masukkan target pribadimu. Angka ini dapat diubah nanti.
        </Text>

        <Text style={styles.label}>Kalori (kkal)</Text>
        <TextInput
          style={styles.input}
          value={calories}
          onChangeText={setCalories}
          placeholder="Target kalori per hari"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Protein (gram)</Text>
        <TextInput
          style={styles.input}
          value={protein}
          onChangeText={setProtein}
          placeholder="Target protein per hari"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Karbohidrat (gram)</Text>
        <TextInput
          style={styles.input}
          value={carbs}
          onChangeText={setCarbs}
          placeholder="Target karbohidrat per hari"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Lemak (gram)</Text>
        <TextInput
          style={styles.input}
          value={fat}
          onChangeText={setFat}
          placeholder="Target lemak per hari"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
        />

        <Pressable
          style={[styles.button, saving && styles.disabledButton]}
          onPress={handleSave}
          disabled={saving}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {saving ? "Menyimpan..." : "Selesai"}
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
    marginBottom: 12,
    color: colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
  },
  label: {
    marginTop: 20,
    marginBottom: 8,
    color: colors.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
    color: colors.ink,
    fontSize: 16,
  },
  button: {
    minHeight: 54,
    marginTop: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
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
