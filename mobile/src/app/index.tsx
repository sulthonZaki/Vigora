import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFonts,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
  GoogleSignin,
  isSuccessResponse,
} from "@react-native-google-signin/google-signin";

import { getProfile, type Profile } from "../data/profile";
import { colors } from "../theme/tokens";

type AppRoute =
  | "/profile-setup"
  | "/goal"
  | "/workout-preferences"
  | "/nutrition-target"
  | "/home";

function getNextRoute(profile: Profile | null): AppRoute {
  if (!profile) return "/profile-setup";
  if (!profile.goal) return "/goal";
  if (!profile.workout_program) return "/workout-preferences";
  if (profile.calorie_target === null) return "/nutrition-target";

  return "/home";
}

export default function StartScreen() {
  const router = useRouter();
  const [showWelcome, setShowWelcome] = useState(false);

  const [loaded, error] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    let active = true;

    async function initializeApp() {
      try {
        // Tampilkan splash sebentar sebelum memeriksa sesi.
        await new Promise((resolve) => setTimeout(resolve, 1500));

        if (!active) return;

        let ownerId = GoogleSignin.getCurrentUser()?.user.id ?? null;

        // Pulihkan akun Google jika sebelumnya sudah login.
        if (!ownerId && GoogleSignin.hasPreviousSignIn()) {
          try {
            const response = await GoogleSignin.signInSilently();

            if (response.type === "success") {
              ownerId = response.data.user.id;
            }
          } catch {
            // Jika pemulihan gagal, tampilkan Welcome.
            ownerId = null;
          }
        }

        if (!active) return;

        if (ownerId) {
          const profile = await getProfile(ownerId);

          if (!active) return;

          router.replace(getNextRoute(profile));
          return;
        }
      } catch {
        // Jika pemeriksaan gagal, pengguna dapat login ulang.
      }

      if (active) {
        router.replace("/welcome");
      }
    }

    void initializeApp();

    return () => {
      active = false;
    };
  }, [router]);

  if (!loaded && !error) {
    return <View style={styles.screen} />;
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.center}>
        <View style={styles.badge}>
          <Image
            source={require("../../assets/vigora.webp")}
            accessibilityLabel="Logo Vigora"
            style={styles.logo}
            contentFit="contain"
          />
        </View>

        <Text
          style={[
            styles.title,
            loaded && {
              fontFamily: "PlusJakartaSans_800ExtraBold",
            },
          ]}
        >
          VIGORA
        </Text>

        {showWelcome ? (
          <>
            <Text
              style={[
                styles.description,
                loaded && {
                  fontFamily: "PlusJakartaSans_500Medium",
                },
              ]}
            >
              Latihan lebih terarah. Progres lebih terlihat.
            </Text>

            <Pressable
              style={styles.button}
              onPress={() => router.push("/login")}
            >
              <Text style={styles.buttonText}>Mulai</Text>
            </Pressable>
          </>
        ) : (
          <Text
            style={[
              styles.tagline,
              loaded && {
                fontFamily: "PlusJakartaSans_500Medium",
              },
            ]}
          >
            Elevate Your Strength.
          </Text>
        )}
      </View>

      {!showWelcome && <View style={styles.accent} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 24,
    alignItems: "center",
    backgroundColor: colors.canvas,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    width: 144,
    height: 144,
    overflow: "hidden",
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderColor: colors.tint,
    borderWidth: 1,
  },
  logo: {
    width: 222,
    height: 222,
    flexShrink: 0,
  },
  title: {
    color: colors.ink,
    marginTop: 24,
    fontSize: 36,
    letterSpacing: 3,
    textAlign: "center",
  },
  tagline: {
    marginTop: 8,
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
  },
  description: {
    marginTop: 12,
    maxWidth: 280,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSecondary,
    textAlign: "center",
  },
  button: {
    marginTop: 32,
    minWidth: 200,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: colors.primary,
  },
  buttonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  accent: {
    height: 4,
    width: 88,
    borderRadius: 2,
    backgroundColor: colors.primary,
    marginBottom: 18,
  },
});
