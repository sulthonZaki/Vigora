import { setTheme, useTheme, type Mode } from "../theme/tokens";
import { apiMessage } from "../services/api";
import { ServerCheck } from "../features/system/ServerCheck";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { currentAccount } from "../stores/session";
import { logout } from "../services/auth";

import {
  Action,
  Card,
  Heading,
  font,
  label,
  number,
  Row,
  useDashboardStyles,
  useDashboardProfile,
} from "../components/Dashboard";
import { saveProfile } from "../data/profile";
import { useColors, themedStyles } from "../theme/tokens";

const fields = [
  { key: "name", label: "Nama tampilan", keyboard: "default" },
  { key: "height", label: "Tinggi badan (cm)", keyboard: "decimal-pad" },
  { key: "weight", label: "Berat badan (kg)", keyboard: "decimal-pad" },
] as const;

type ProfileDraft = Record<(typeof fields)[number]["key"], string>;

export default function ProfileSettingsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const s = useDashboardStyles();

  const mode = useTheme((state) => state.mode);
  const router = useRouter();
  const { profile, loading, error, retry } = useDashboardProfile();
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [busy, setBusy] = useState(false);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  }

  async function handleSave() {
    if (!profile || !draft || busy) return;

    const name = draft.name.trim();
    const height = Number(draft.height.trim().replace(",", "."));
    const weight = Number(draft.weight.trim().replace(",", "."));

    if (
      !name ||
      !Number.isFinite(height) ||
      !Number.isFinite(weight) ||
      height <= 0 ||
      weight <= 0
    ) {
      Alert.alert(
        "Periksa isian",
        "Isi nama dan masukkan tinggi serta berat lebih dari nol.",
      );
      return;
    }

    Keyboard.dismiss();
    setBusy(true);

    try {
      if (currentAccount()?.id !== profile.owner_id) {
        router.replace("/login");
        return;
      }

      await saveProfile({
        owner_id: profile.owner_id,
        name,
        height_cm: height,
        weight_kg: weight,
      });

      setDraft(null);
      retry();
    } catch (error) {
      Alert.alert("Belum tersimpan", apiMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    if (busy) return;
    setBusy(true);

    try {
      const revoked = await logout();
      if (!revoked)
        Alert.alert(
          "Keluar dari HP",
          "Server tidak terjangkau. Sesi di server mungkin masih aktif.",
        );
      router.replace("/login");
    } catch {
      Alert.alert("Tidak dapat keluar", "Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={s.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </SafeAreaView>
    );
  }

  if (error || !profile) {
    return (
      <SafeAreaView style={s.center}>
        <Text style={s.secondary}>{error || "Profil belum tersedia."}</Text>
        <Action text="Coba lagi" onPress={retry} />
        <Action text="Kembali" onPress={goBack} secondary />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        {draft ? (
          <>
            <Heading title="Edit Profil" />

            <Card>
              {fields.map((field) => (
                <View key={field.key} style={styles.field}>
                  <Text style={s.rowTitle}>{field.label}</Text>
                  <TextInput
                    accessibilityLabel={field.label}
                    value={draft[field.key]}
                    onChangeText={(value) =>
                      setDraft((current) =>
                        current ? { ...current, [field.key]: value } : null,
                      )
                    }
                    keyboardType={field.keyboard}
                    editable={!busy}
                    style={styles.input}
                  />
                </View>
              ))}
            </Card>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={handleSave}
              style={[s.button, busy && styles.disabled]}
            >
              <Text style={s.buttonText}>
                {busy ? "Menyimpan…" : "Simpan perubahan"}
              </Text>
            </Pressable>

            <Action
              text="Batal"
              secondary
              onPress={() => {
                if (!busy) setDraft(null);
              }}
            />
          </>
        ) : (
          <>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={goBack}>
              <Text style={s.link}>‹ Kembali</Text>
            </Pressable>

            <Heading title="Profil & Pengaturan" />

            <Card>
              <Row
                icon="profile"
                title={profile.name}
                detail={`${number(profile.height_cm)} cm · ${number(profile.weight_kg)} kg`}
              />
              <Row
                icon="profile"
                title="Pengalaman latihan"
                detail={
                  label(profile.experience) +
                  " · " +
                  number(profile.age) +
                  " tahun"
                }
              />
              <View style={s.divider} />
              <Row
                icon="target"
                title="Target fitness"
                detail={label(profile.goal)}
              />
              <Row
                icon="workout"
                title="Program latihan"
                detail={label(profile.workout_program)}
              />
            </Card>

            <Card>
              <Text style={s.rowTitle}>Tema aplikasi</Text>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {(["light", "dark"] as Mode[]).map((choice) => (
                  <Pressable
                    key={choice}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: mode === choice }}
                    onPress={() =>
                      void setTheme(choice).catch(() =>
                        Alert.alert("Tema belum tersimpan", "Coba lagi."),
                      )
                    }
                    style={{
                      flex: 1,
                      minHeight: 50,
                      justifyContent: "center",
                      alignItems: "center",
                      borderRadius: 12,
                      borderWidth: 1,
                      backgroundColor:
                        choice === mode ? colors.tint : colors.background,
                      borderColor:
                        choice === mode ? colors.tealText : colors.border,
                    }}
                  >
                    <Text
                      style={{
                        color: choice === mode ? colors.tealText : colors.ink,
                        fontWeight: "700",
                      }}
                    >
                      {choice === mode ? "✓  " : ""}
                      {choice === "light" ? "Terang" : "Gelap"}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Card>
            <Action
              text="Edit profil"
              icon="profile"
              onPress={() => {
                if (busy) return;

                setDraft({
                  name: profile.name,
                  height: String(profile.height_cm).replace(".", ","),
                  weight: String(profile.weight_kg).replace(".", ","),
                });
              }}
            />

            {currentAccount()?.id.startsWith("email-") && (
              <Action
                secondary
                icon="profile"
                text="Ubah kata sandi"
                onPress={() => router.push("/login?mode=change")}
              />
            )}
            {__DEV__ && <ServerCheck />}
            <Action
              secondary
              icon="logout"
              text={busy ? "Keluar…" : "Keluar dari akun"}
              onPress={handleLogout}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    field: {
      gap: 8,
    },
    input: {
      minHeight: 48,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      backgroundColor: colors.surface,
      color: colors.ink,
      fontFamily: font.regular,
      fontSize: 16,
    },
    disabled: {
      opacity: 0.6,
    },
  }),
);
