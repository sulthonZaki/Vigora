import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { queryClient } from '../services/api';
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "../theme/tokens";
import "../lib/google-signin";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}><QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.canvas },
        }}
      />
    </QueryClientProvider></GestureHandlerRootView>
  );
}
