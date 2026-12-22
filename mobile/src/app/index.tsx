import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { colors } from '../theme/tokens';

// Langkah 1. Ubah baris ini untuk mencoba Fast Refresh di HP.
const tagline = 'Elevate Your Strength.';

export default function StartScreen() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_800ExtraBold,
  });

  if (!loaded && !error) return <View style={styles.screen} />;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.center}>
        <View style={styles.badge}>
          <Image
            source={require('../../assets/vigora.webp')}
            accessibilityLabel="Logo atlet Vigora"
            style={styles.logo}
            contentFit="contain"
          />
        </View>
        <Text
          accessibilityRole="header"
          style={[styles.title, loaded && { fontFamily: 'PlusJakartaSans_800ExtraBold' }]}>
          VIGORA
        </Text>
        <Text style={[styles.tagline, loaded && { fontFamily: 'PlusJakartaSans_500Medium' }]}>
          {tagline}
        </Text>
      </View>
      <View style={styles.accent} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    backgroundColor: colors.canvas,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  badge: {
    width: 144,
    height: 144,
    overflow: 'hidden',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.tint,
    borderWidth: 1,
  },
  // Berkas asli memiliki ruang putih lebar di keempat sisi.
  logo: { width: 222, height: 222, flexShrink: 0 },
  title: {
    color: colors.ink,
    marginTop: 24,
    fontSize: 36,
    letterSpacing: 3,
    textAlign: 'center',
  },
  tagline: {
    marginTop: 8,
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  accent: { height: 4, width: 88, borderRadius: 2, backgroundColor: colors.primary, marginBottom: 18 },
});
