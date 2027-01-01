import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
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
import { getProfile, saveProfile, type Profile } from "../data/profile";
import { colors } from "../theme/tokens";

export default function ProfileSetupScreen() {
  const router = useRouter();
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedProfile, setSavedProfile] = useState<Profile | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const googleUser = GoogleSignin.getCurrentUser();

        if (!googleUser) {
          Alert.alert(
            "Akun belum tersedia",
            "Masuk dengan Google terlebih dahulu.",
          );
          router.replace("/login");
          return;
        }

        const id = googleUser.user.id;
        setOwnerId(id);
        setName(googleUser.user.name ?? "");

        const existingProfile = await getProfile(id);

        if (existingProfile) {
          setName(existingProfile.name);
          setHeight(String(existingProfile.height_cm));
          setWeight(String(existingProfile.weight_kg));
          setSavedProfile(existingProfile);
        }
      } catch {
        Alert.alert("Gagal membuka profil", "Coba buka halaman ini lagi.");
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, [router]);

  async function handleSave() {
    if (!ownerId || saving) return;

    const heightNumber = Number(height.replace(",", "."));
    const weightNumber = Number(weight.replace(",", "."));
    const trimmedName = name.trim();

    if (
      !trimmedName ||
      !Number.isFinite(heightNumber) ||
      !Number.isFinite(weightNumber) ||
      heightNumber <= 0 ||
      weightNumber <= 0
    ) {
      Alert.alert(
        "Periksa isian",
        "Isi nama, tinggi, dan berat badan dengan angka lebih dari nol.",
      );
      return;
    }

    setSaving(true);

    try {
      await saveProfile({
        owner_id: ownerId,
        name: trimmedName,
        height_cm: heightNumber,
        weight_kg: weightNumber,
      });

      const stored = await getProfile(ownerId);

      if (!stored) {
        throw new Error("Profil tidak ditemukan setelah disimpan");
      }

      router.replace("/goal");
    } catch {
      Alert.alert(
        "Gagal menyimpan",
        "Coba lagi. Data sebelumnya tetap tersedia.",
      );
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
        <Text style={styles.step}>PROFIL AWAL · 1 DARI 4</Text>
        <Text style={styles.title}>Kenalan dulu, yuk</Text>
        <Text style={styles.description}>
          Isi informasi dasar untuk memulai perjalanan fitness-mu.
        </Text>

        <Text style={styles.label}>Nama panggilan</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Nama yang ingin ditampilkan"
          placeholderTextColor="#8B9BAC"
          autoCapitalize="words"
        />

        <Text style={styles.label}>Tinggi badan (cm)</Text>
        <TextInput
          style={styles.input}
          value={height}
          onChangeText={setHeight}
          placeholder="Contoh 170"
          placeholderTextColor="#8B9BAC"
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Berat badan (kg)</Text>
        <TextInput
          style={styles.input}
          value={weight}
          onChangeText={setWeight}
          placeholder="Contoh 65,5"
          placeholderTextColor="#8B9BAC"
          keyboardType="decimal-pad"
        />

        <Pressable
          style={[styles.button, saving && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={saving}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {saving ? "Menyimpan..." : "Simpan profil"}
          </Text>
        </Pressable>

        {savedProfile && (
          <View style={styles.summary}>
            <Text style={styles.summaryTitle}>Profil tersimpan di HP</Text>
            <Text style={styles.summaryText}>Nama {savedProfile.name}</Text>
            <Text style={styles.summaryText}>
              Tinggi {savedProfile.height_cm} cm
            </Text>
            <Text style={styles.summaryText}>
              Berat {savedProfile.weight_kg} kg
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    flexGrow: 1,
    padding: 24,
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
    lineHeight: 24,
  },
  label: {
    marginTop: 18,
    marginBottom: 8,
    color: colors.ink,
    fontSize: 14,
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
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  summary: {
    marginTop: 24,
    padding: 16,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  summaryTitle: {
    marginBottom: 8,
    color: colors.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  summaryText: {
    marginTop: 4,
    color: colors.textSecondary,
    fontSize: 15,
  },
});
