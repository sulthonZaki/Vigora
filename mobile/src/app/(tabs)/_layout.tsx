import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Tabs } from "expo-router";
import {
  useFonts,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { VigoraIcon, type IconName } from "../../components/VigoraIcon";
import { font } from "../../components/Dashboard";
import { useColors, themedStyles } from "../../theme/tokens";

function tabIcon(
  name: IconName,
  styles: ReturnType<typeof useStyles>,
  colors: ReturnType<typeof useColors>,
) {
  return ({ focused }: { focused: boolean }) => (
    <View style={[styles.icon, focused && styles.activeIcon]}>
      <VigoraIcon
        name={name}
        color={focused ? colors.tealText : colors.textSecondary}
        size={22}
      />
    </View>
  );
}
export const unstable_settings = { initialRouteName: "home" };

export default function TabsLayout() {
  const colors = useColors();
  const styles = useStyles();

  const [loaded, error] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  if (!loaded && !error)
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tealText,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          paddingTop: 5,
        },
        tabBarLabelStyle: { fontSize: 10, fontFamily: font.bold },
        tabBarItemStyle: { paddingVertical: 2 },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{ title: "Home", tabBarIcon: tabIcon("home", styles, colors) }}
      />
      <Tabs.Screen
        name="workout"
        options={{
          title: "Workout",
          tabBarIcon: tabIcon("workout", styles, colors),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: "Progress",
          tabBarIcon: tabIcon("progress", styles, colors),
        }}
      />
      <Tabs.Screen
        name="nutrition"
        options={{
          title: "Nutrition",
          tabBarIcon: tabIcon("nutrition", styles, colors),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: tabIcon("profile", styles, colors),
        }}
      />
      <Tabs.Screen name="ai-coach" options={{ href: null }} />
      <Tabs.Screen name="workout-session" options={{ href: null }} />
    </Tabs>
  );
}
const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    loading: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.canvas,
    },
    icon: {
      width: 42,
      height: 32,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
    },
    activeIcon: { backgroundColor: colors.tint },
  }),
);
