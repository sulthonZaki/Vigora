import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useFonts, PlusJakartaSans_500Medium, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { VigoraIcon, type IconName } from '../../components/VigoraIcon';
import { font } from '../../components/Dashboard';
import { colors } from '../../theme/tokens';

function tabIcon(name: IconName) {
  return ({ focused }: { focused: boolean }) => (
    <View style={[styles.icon, focused && styles.activeIcon]}><VigoraIcon name={name} color={focused ? colors.tealText : colors.textSecondary} size={22} /></View>
  );
}
export const unstable_settings = { initialRouteName: 'home' };

export default function TabsLayout() {
  const [loaded, error] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });
  if (!loaded && !error) return <View style={styles.loading}><ActivityIndicator size="large" color={colors.primary} /></View>;
  return (
    <Tabs initialRouteName="home" screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.tealText,
      tabBarInactiveTintColor: colors.textSecondary,
      tabBarStyle: { backgroundColor: colors.surface, borderColor: colors.border, paddingTop: 5 },
      tabBarLabelStyle: { fontSize: 10, fontFamily: font.bold },
      tabBarItemStyle: { paddingVertical: 2 },
      tabBarHideOnKeyboard: true,
    }}>
      <Tabs.Screen name="workout-session" options={{ href: null }} />
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="workout" options={{ title: 'Workout', tabBarIcon: tabIcon('workout') }} />
      <Tabs.Screen name="ai-coach" options={{ title: 'AI Coach', tabBarIcon: () => <View style={styles.coachIcon}><VigoraIcon name="coach" color={colors.onPrimary} size={24} /></View> }} />
      <Tabs.Screen name="nutrition" options={{ title: 'Nutrition', tabBarIcon: tabIcon('nutrition') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: tabIcon('progress') }} />
    </Tabs>
  );
}
const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
  icon: { width: 42, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  activeIcon: { backgroundColor: colors.tint },
  coachIcon: { width: 40, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
});
