import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { currentAccount } from '../stores/session';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getProfile, type Profile } from "../data/profile";
import { useColors, themedStyles } from "../theme/tokens";

const goalLabels: Record<string, string> = {
  maintain_weight: 'Menjaga berat badan', strength: 'Meningkatkan kekuatan', build_muscle: "Membangun otot",
  lose_weight: "Menurunkan berat badan",
  stay_fit: "Menjaga kebugaran",
};

const programLabels: Record<string, string> = {
  ppl: "Push Pull Legs",
  upper_lower: "Upper Lower",
  full_body: "Full Body",
  custom: "Atur sendiri",
};

export default function OnboardingCompleteScreen() {
  const colors=useColors();
  const styles=useStyles();

  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const account = currentAccount();

        if (!account) {
          router.replace("/login");
          return;
        }

        const saved = await getProfile(account.id);

        if (!saved) {
          router.replace("/profile-setup");
          return;
        }

        if (!saved.goal) {
          router.replace("/goal");
          return;
        }

        if (!saved.workout_program) {
          router.replace("/workout-preferences");
          return;
        }

        if (saved.calorie_target === null) {
          router.replace("/nutrition-target");
          return;
        }

        setProfile(saved);
      } catch {
        router.replace("/login");
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [router]);

  if (loading || !profile) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.checkCircle}>
          <Text style={styles.check}>✓</Text>
        </View>

        <Text style={styles.title}>Vigora siap untukmu!</Text>
        <Text style={styles.description}>
          Profil dan target awalmu sudah tersimpan di Vigora.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Ringkasan awal</Text>

          <Text style={styles.row}>
            Target fitness {goalLabels[profile.goal ?? ""] ?? "-"}
          </Text>
          <Text style={styles.row}>
            Program {programLabels[profile.workout_program ?? ""] ?? "-"}
          </Text>
          <Text style={styles.row}>
            Latihan {profile.workout_days ?? "-"} hari per minggu
          </Text>
          <Text style={styles.row}>
            Kalori {profile.calorie_target ?? "-"} kkal per hari
          </Text>
        </View>
      </View>

      <Pressable
        style={styles.button}
        onPress={() => router.replace("/home")}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>Buka Beranda</Text>
      </Pressable>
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
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  check: {
    color: colors.tealText,
    fontSize: 44,
    fontWeight: "700",
  },
  title: {
    marginTop: 24,
    color: colors.ink,
    fontSize: 28,
    fontWeight: "800",
    textAlign: "center",
  },
  description: {
    marginTop: 10,
    color: colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  card: {
    width: "100%",
    marginTop: 32,
    padding: 20,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  cardTitle: {
    marginBottom: 10,
    color: colors.ink,
    fontSize: 18,
    fontWeight: "700",
  },
  row: {
    marginTop: 10,
    color: colors.textSecondary,
    fontSize: 15,
  },
  button: {
    minHeight: 54,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  buttonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
}));
