import { useEffect } from "react";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFonts,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { restoreSession } from "../services/auth";
import { themedStyles } from "../theme/tokens";

export default function StartScreen() {
  const styles=useStyles();

  const router = useRouter();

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

        const route = await restoreSession();
        if (active) router.replace(route);
        return;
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
      </View>

      <View style={styles.accent} />
    </SafeAreaView>
  );
}

const useStyles = themedStyles(colors=>StyleSheet.create({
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
}));
