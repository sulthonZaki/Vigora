import { useState } from "react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { Controller, useForm } from "react-hook-form";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { z } from "zod";
import { authenticate, googleLogin, logout } from "../services/auth";
import api, { apiMessage } from "../services/api";
import { useColors, themedStyles } from "../theme/tokens";
import { currentAccount } from "../stores/session";

const screens = {
  login: ["Masuk", "Lanjutkan latihan dengan akun Vigora."],
  register: [
    "Buat akun",
    "Setelah mendaftar, lengkapi profil dan pilih target latihanmu.",
  ],
  forgot: [
    "Lupa kata sandi?",
    "Masukkan email akunmu untuk meminta kode pemulihan.",
  ],
  reset: [
    "Pulihkan akun",
    "Jika email terdaftar, salin kode dari pesan Vigora. Kode berlaku 60 menit.",
  ],
  change: [
    "Ubah kata sandi",
    "Setelah disimpan, kamu perlu masuk lagi di semua perangkat.",
  ],
} as const;
type Mode = keyof typeof screens;
const actions = {
  login: "Masuk",
  register: "Daftar",
  forgot: "Kirim kode",
  reset: "Simpan kata sandi",
  change: "Simpan kata sandi",
};
const labels = {
  name: "Nama",
  email: "Email",
  token: "Kode pemulihan",
  current_password: "Kata sandi lama",
  password: "Kata sandi",
  password_confirmation: "Ulangi kata sandi",
};
type Field = keyof typeof labels;
type Values = Record<Field, string>;
const empty = {
  name: "",
  email: "",
  token: "",
  current_password: "",
  password: "",
  password_confirmation: "",
};
const fields: Record<Mode, Field[]> = {
  login: ["email", "password"],
  register: ["name", "email", "password", "password_confirmation"],
  forgot: ["email"],
  reset: ["email", "token", "password", "password_confirmation"],
  change: ["current_password", "password", "password_confirmation"],
};

export default function LoginScreen() {
  const colors=useColors();
  const s=useStyles();

  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<Mode>(
    params.mode === "change" && currentAccount() ? "change" : "login",
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(false);
  const [focus, setFocus] = useState<Field | null>(null);
  const { control, handleSubmit, getValues, reset } = useForm<Values>({
    defaultValues: empty,
  });
  const creating = mode === "register" || mode === "change" || mode === "reset";

  function open(next: Mode) {
    reset({ ...empty, email: getValues("email") });
    setMessage("");
    setVisible(false);
    setMode(next);
  }

  function validate(field: Field, value: string) {
    if (!value.trim()) return labels[field] + " wajib diisi.";
    if (field === "email" && !z.email().safeParse(value.trim()).success)
      return "Periksa format email.";
    if (field === "name" && value.trim().length > 100)
      return "Nama maksimal 100 karakter.";
    if (
      field === "password" &&
      creating &&
      (value.length < 8 || new TextEncoder().encode(value).length > 72)
    )
      return "Gunakan minimal 8 karakter dan maksimal 72 byte.";
    if (field === "password_confirmation" && value !== getValues("password"))
      return "Kata sandi belum sama.";
    return true;
  }

  async function submit(values: Values, google = false) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const body = Object.fromEntries(
        fields[mode].map((key) => [
          key,
          key.includes("password") ? values[key] : values[key].trim(),
        ]),
      );
      if (google || mode === "login" || mode === "register") {
        const path = google
          ? await googleLogin()
          : await authenticate(
              mode === "register" ? "register" : "login",
              body,
            );
        if (path) router.replace(path);
      } else if (mode === "forgot") {
        await api.post("auth/forgot-password", body);
        open("reset");
      } else {
        if (mode === "change") {
          await api.put("profile/password", body);
          await logout(false);
        } else await api.post("auth/reset-password", body);
        open("login");
        Alert.alert("Kata sandi diperbarui", "Masuk dengan kata sandi baru.");
      }
    } catch (error) {
      setMessage(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const link = (label: string, action: () => void) => (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={action}
      style={s.link}
    >
      <Text style={s.linkText}>{label}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={s.page}>
      <Stack.Screen
        options={{ title: screens[mode][0], gestureEnabled: !busy }}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.content}
        >
          <View style={s.brand}>
            <Image
              source={require("../../assets/vigora.webp")}
              contentFit="contain"
              style={{ width: 44, height: 44 }}
            />
            <Text style={s.wordmark}>
              VIGORA<Text style={{ color: colors.primary }}>.</Text>
            </Text>
          </View>
          <Text accessibilityRole="header" style={s.title}>
            {screens[mode][0]}
          </Text>
          <Text style={s.hint}>{screens[mode][1]}</Text>
          {fields[mode].map((key) => {
            const password = key.includes("password");
            const label =
              key === "password" && creating ? "Kata sandi baru" : labels[key];
            return (
              <Controller
                key={key}
                control={control}
                name={key}
                rules={{ validate: (value) => validate(key, value) }}
                render={({ field, fieldState }) => (
                  <View style={s.group}>
                    <Text style={s.label}>{label}</Text>
                    <TextInput
                      ref={field.ref}
                      accessibilityLabel={label}
                      value={field.value}
                      onChangeText={field.onChange}
                      onFocus={() => setFocus(key)}
                      onBlur={() => {
                        setFocus(null);
                        field.onBlur();
                      }}
                      autoCapitalize={key === "name" ? "words" : "none"}
                      autoCorrect={false}
                      keyboardType={
                        key === "email" ? "email-address" : "default"
                      }
                      secureTextEntry={password && !visible}
                      autoComplete={
                        key === "email"
                          ? "email"
                          : key === "name"
                            ? "name"
                            : key === "token"
                              ? "one-time-code"
                              : creating && key !== "current_password"
                                ? "new-password"
                                : "current-password"
                      }
                      editable={!busy}
                      placeholder={
                        key === "password" && creating
                          ? "Minimal 8 karakter"
                          : undefined
                      }
                      placeholderTextColor={colors.textSecondary}
                      style={[
                        s.input,
                        focus === key && { borderColor: colors.primary },
                        fieldState.error && { borderColor: colors.error },
                      ]}
                    />
                    {fieldState.error && (
                      <Text accessibilityLiveRegion="polite" style={s.error}>
                        {fieldState.error.message}
                      </Text>
                    )}
                  </View>
                )}
              />
            );
          })}
          {mode !== "forgot" && (
            <View style={s.row}>
              {link(visible ? "Sembunyikan sandi" : "Tampilkan sandi", () =>
                setVisible(!visible),
              )}
              {mode === "login" && link("Lupa sandi?", () => open("forgot"))}
            </View>
          )}
          {!!message && (
            <Text accessibilityRole="alert" style={s.error}>
              {message}
            </Text>
          )}
          <Pressable
            disabled={busy}
            accessibilityRole="button"
            accessibilityState={{ busy, disabled: busy }}
            onPress={() => void handleSubmit((v) => submit(v))()}
            style={({ pressed }) => [
              s.primary,
              (busy || pressed) && { opacity: 0.65 },
            ]}
          >
            <Text style={s.primaryText}>
              {busy ? "Memproses…" : actions[mode]}
            </Text>
          </Pressable>
          {mode === "login" && (
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={s.secondary}
              onPress={() => submit(empty, true)}
            >
              <Text style={s.label}>Masuk dengan Google</Text>
            </Pressable>
          )}
          {mode === "reset" && link("Minta kode baru", () => open("forgot"))}
          {mode === "forgot" && link("Sudah punya kode", () => open("reset"))}
          {mode === "change"
            ? link("Batal", () => router.back())
            : mode === "login"
              ? link("Belum punya akun? Daftar", () => open("register"))
              : link("Kembali ke login", () => open("login"))}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = themedStyles(colors=>StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    padding: 24,
    paddingBottom: 40,
    justifyContent: "center",
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 26,
  },
  wordmark: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: colors.ink,
    letterSpacing: -0.7,
  },
  hint: {
    color: colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 6,
    marginBottom: 10,
  },
  group: { marginTop: 16, gap: 7 },
  label: { fontSize: 16, fontWeight: "600", color: colors.ink },
  input: {
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    color: colors.ink,
    fontSize: 17,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  error: { fontSize: 15, color: colors.error, marginVertical: 4 },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  link: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  linkText: { color: colors.tealText, fontWeight: "600", fontSize: 15 },
  primary: {
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
    padding: 12,
  },
  primaryText: { fontSize: 17, fontWeight: "800", color: colors.onPrimary },
  secondary: {
    minHeight: 54,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderColor: colors.border,
    borderWidth: 1,
    marginVertical: 12,
    padding: 12,
  },
}));
