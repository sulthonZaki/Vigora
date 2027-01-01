import { useSession } from "../stores/session";
import { QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { queryClient } from "../services/api";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "../theme/tokens";
import "../lib/google-signin";

export default function RootLayout() {
  const signedIn = useSession((state) => !!state.account);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.canvas },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Protected guard={signedIn}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="profile-setup" />
            <Stack.Screen name="goal" />
            <Stack.Screen name="workout-preferences" />
            <Stack.Screen name="nutrition-target" />
            <Stack.Screen name="onboarding-complete" />
            <Stack.Screen name="profile-settings" />
          </Stack.Protected>
        </Stack>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
