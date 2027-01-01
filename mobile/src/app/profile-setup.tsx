import { logout } from "../services/auth";
import { apiMessage } from "../services/api";
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { currentAccount } from "../stores/session";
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
import { useColors, themedStyles } from "../theme/tokens";

export default function ProfileSetupScreen() {
  const colors=useColors();
  const styles=useStyles();

  const router = useRouter();
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [experience, setExperience] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedProfile, setSavedProfile] = useState<Profile | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const account = currentAccount();

        if (!account) {
          Alert.alert("Akun belum tersedia", "Masuk terlebih dahulu.");
          router.replace("/login");
          return;
        }

        const id = account.id;
        setOwnerId(id);
        setName(account.name ?? "");

        const existingProfile = await getProfile(id);

        if (existingProfile) {
          setName(existingProfile.name);
          setAge(existingProfile.age ? String(existingProfile.age) : "");
          setExperience(existingProfile.experience ?? "");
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
      trimmedName.length > 100 ||
      !experience ||
      !Number.isInteger(Number(age)) ||
      Number(age) < 1 ||
      Number(age) > 120 ||
      heightNumber > 300 ||
      weightNumber > 1000 ||
      !Number.isFinite(heightNumber) ||
      !Number.isFinite(weightNumber) ||
      heightNumber <= 0 ||
      weightNumber <= 0
    ) {
      Alert.alert(
        "Periksa isian",
        "Isi nama, usia 1–120 tahun, tinggi dan berat yang valid, lalu pilih pengalaman latihan.",
      );
      return;
    }

    setSaving(true);

    try {
      await saveProfile({
        owner_id: ownerId,
        name: trimmedName,
        age: Number(age),
        experience,
        height_cm: heightNumber,
        weight_kg: weightNumber,
      });

      const stored = await getProfile(ownerId);

      if (!stored) {
        throw new Error("Profil tidak ditemukan setelah disimpan");
      }

      router.replace("/goal");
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
          accessibilityLabel="Nama panggilan"
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Nama yang ingin ditampilkan"
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Usia (tahun)</Text>
        <TextInput
          accessibilityLabel="Usia dalam tahun"
          value={age}
          onChangeText={setAge}
          keyboardType="number-pad"
          maxLength={3}
          style={styles.input}
        />

        <Text style={styles.label}>Tinggi badan (cm)</Text>
        <TextInput
          style={styles.input}
          accessibilityLabel="Tinggi badan dalam sentimeter"
          value={height}
          onChangeText={setHeight}
          placeholder="Contoh 170"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Berat badan (kg)</Text>
        <TextInput
          style={styles.input}
          accessibilityLabel="Berat badan dalam kilogram"
          value={weight}
          onChangeText={setWeight}
          placeholder="Contoh 65,5"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Pengalaman latihan</Text>
        {(
          [
            ["beginner", "Pemula"],
            ["intermediate", "Menengah"],
            ["advanced", "Mahir"],
          ] as const
        ).map(([id, label]) => (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: experience === id }}
            onPress={() => setExperience(id)}
            style={{
              minHeight: 50,
              justifyContent: "center",
              borderBottomWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text
              style={{
                color: experience === id ? colors.tealText : colors.ink,
                fontSize: 16,
              }}
            >
              {experience === id ? "✓  " : ""}
              {label}
            </Text>
          </Pressable>
        ))}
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

        <Pressable
          disabled={saving}
          accessibilityRole="button"
          style={{
            minHeight: 48,
            justifyContent: "center",
            alignItems: "center",
          }}
          onPress={async () => {
            await logout();
            router.replace("/login");
          }}
        >
          <Text style={{ color: colors.tealText, fontWeight: "600" }}>
            Keluar dari akun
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
}));
