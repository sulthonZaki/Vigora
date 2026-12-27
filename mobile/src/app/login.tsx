import { useState } from "react";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getProfile } from "../data/profile";
import { colors } from "../theme/tokens";

GoogleSignin.configure({
  webClientId:
    "955690528711-l6uhuqd4mb4uddeu9m3fklndl5ppv53f.apps.googleusercontent.com",
});

export default function LoginScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [account, setAccount] = useState<{
    name: string | null;
    email: string;
  } | null>(null);

  async function handleGoogleSignIn() {
    if (loading) return;

    setLoading(true);

    try {
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });

      const response = await GoogleSignin.signIn();

      if (isSuccessResponse(response)) {
        setAccount({
          name: response.data.user.name,
          email: response.data.user.email,
        });
      }
    } catch (error) {
      if (
        isErrorWithCode(error) &&
        error.code === statusCodes.SIGN_IN_CANCELLED
      ) {
        return;
      }

      Alert.alert(
        "Login belum berhasil",
        isErrorWithCode(error)
          ? `Kode kesalahan: ${error.code}`
          : "Coba lagi dan periksa koneksi internet.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleContinue() {
    try {
      const googleUser = GoogleSignin.getCurrentUser();

      if (!googleUser) {
        Alert.alert("Akun belum tersedia", "Masuk dengan Google lagi.");
        setAccount(null);
        return;
      }

      const profile = await getProfile(googleUser.user.id);

      router.replace(
        !profile
          ? "/profile-setup"
          : !profile.goal
            ? "/goal"
            : !profile.workout_program
              ? "/workout-preferences"
              : profile.calorie_target === null
                ? "/nutrition-target"
                : "/home",
      );
    } catch {
      Alert.alert("Gagal membuka profil", "Coba lagi.");
    }
  }

  async function handleSignOut() {
    try {
      await GoogleSignin.signOut();
      setAccount(null);
    } catch {
      Alert.alert("Gagal keluar", "Coba lagi.");
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Pressable
        style={styles.backButton}
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Kembali"
      >
        <Text style={styles.backText}>‹ Kembali</Text>
      </Pressable>

      <View style={styles.content}>
        <Image
          source={require("../../assets/vigora.webp")}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="Logo Vigora"
        />

        <Text style={styles.title}>Selamat datang di Vigora</Text>

        {account ? (
          <>
            <Text style={styles.description}>
              Akun Google berhasil dipilih.
            </Text>

            <Text style={styles.accountName}>
              {account.name ?? "Pengguna Vigora"}
            </Text>

            <Text style={styles.accountEmail}>{account.email}</Text>

            <Pressable
              style={styles.button}
              onPress={handleContinue}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>Lanjut ke Vigora</Text>
            </Pressable>

            <Pressable
              style={styles.signOutButton}
              onPress={handleSignOut}
              accessibilityRole="button"
            >
              <Text style={styles.signOutText}>Keluar dari akun</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.description}>
              Masuk untuk menyiapkan profil dan mulai mencatat latihanmu.
            </Text>

            <Pressable
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleGoogleSignIn}
              disabled={loading}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>
                {loading ? "Menghubungkan..." : "Lanjutkan dengan Google"}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 24,
    backgroundColor: colors.canvas,
  },
  backButton: {
    alignSelf: "flex-start",
    minHeight: 48,
    justifyContent: "center",
  },
  backText: {
    color: colors.ink,
    fontSize: 16,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 150,
    height: 150,
  },
  title: {
    marginTop: 24,
    color: colors.ink,
    fontSize: 28,
    fontWeight: "800",
    textAlign: "center",
  },
  description: {
    marginTop: 12,
    color: colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
  },
  accountName: {
    marginTop: 24,
    color: colors.ink,
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  accountEmail: {
    marginTop: 4,
    color: colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
  },
  button: {
    width: "100%",
    minHeight: 54,
    marginTop: 32,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  signOutButton: {
    minHeight: 48,
    marginTop: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: {
    color: colors.tealText,
    fontSize: 15,
    fontWeight: "700",
  },
});
