import { apiMessage } from "../services/api";
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { currentAccount } from "../stores/session";
import {
  ScrollView,
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getProfile, saveGoal } from "../data/profile";
import { useColors, themedStyles } from "../theme/tokens";

const goals = [
  {
    id: "build_muscle",
    title: "Membangun otot",
    description: "Fokus meningkatkan kekuatan dan massa otot.",
  },
  {
    id: "lose_weight",
    title: "Menurunkan berat badan",
    description: "Pantau latihan dan asupan makanan secara teratur.",
  },
  {
    id: "stay_fit",
    title: "Menjaga kebugaran",
    description: "Bangun kebiasaan aktif yang konsisten.",
  },
  {
    id: "maintain_weight",
    title: "Menjaga berat badan",
    description: "Pertahankan berat badan yang sesuai dengan targetmu.",
  },
  {
    id: "strength",
    title: "Meningkatkan kekuatan",
    description: "Pantau peningkatan beban dan repetisi latihan.",
  },
] as const;

export default function GoalScreen() {
  const colors=useColors();
  const styles=useStyles();

  const router = useRouter();
  const [selectedGoal, setSelectedGoal] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadGoal() {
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

        setSelectedGoal(profile.goal);
      } catch {
        Alert.alert("Gagal membuka target", "Coba buka halaman ini lagi.");
      } finally {
        setLoading(false);
      }
    }

    void loadGoal();
  }, [router]);

  async function handleSave() {
    if (!selectedGoal || saving) return;

    const account = currentAccount();

    if (!account) {
      router.replace("/login");
      return;
    }

    setSaving(true);

    try {
      await saveGoal(account.id, selectedGoal);
      router.replace("/workout-preferences");
    } catch (error) {
      Alert.alert("Belum tersimpan", apiMessage(error));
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
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Text style={styles.step}>PROFIL AWAL · 2 DARI 4</Text>
        <Text style={styles.title}>Apa target utamamu?</Text>
        <Text style={styles.description}>
          Pilih satu target. Kamu bisa mengubahnya nanti.
        </Text>

        {goals.map((goal) => {
          const selected = selectedGoal === goal.id;

          return (
            <Pressable
              key={goal.id}
              style={[styles.card, selected && styles.selectedCard]}
              onPress={() => setSelectedGoal(goal.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
            >
              <Text style={styles.cardTitle}>{goal.title}</Text>
              <Text style={styles.cardDescription}>{goal.description}</Text>
            </Pressable>
          );
        })}

        <View style={styles.spacer} />

        <Pressable
          style={[
            styles.button,
            (!selectedGoal || saving) && styles.disabledButton,
          ]}
          onPress={handleSave}
          disabled={!selectedGoal || saving}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {saving ? "Menyimpan..." : "Simpan target"}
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
    padding: 24,
    backgroundColor: colors.canvas,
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
    marginBottom: 24,
    color: colors.textSecondary,
    fontSize: 16,
  },
  card: {
    marginBottom: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  selectedCard: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.tint,
  },
  cardTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: "700",
  },
  cardDescription: {
    marginTop: 6,
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  spacer: {
    flex: 1,
  },
  button: {
    minHeight: 54,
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
