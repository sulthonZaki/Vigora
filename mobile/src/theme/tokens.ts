import { create } from "zustand";
import * as SecureStore from "expo-secure-store";

const dark = {
  primary: "#00CCCC",
  primaryDark: "#009999",
  primaryLight: "#66E0E0",
  onPrimary: "#10131A",
  secondary: "#84A9FF",
  tertiary: "#FBBF24",
  success: "#4ADE80",
  warning: "#FBBF24",
  error: "#F87171",
  ink: "#F5F6FA",
  canvas: "#10131A",
  background: "#191E29",
  surface: "#222938",
  border: "#414D63",
  textSecondary: "#9CA6B8",
  tealText: "#66E0E0",
  tint: "#15383F",
};

const light: typeof dark = {
  ...dark,
  primaryDark: "#007575",
  primaryLight: "#006B70",
  ink: "#102238",
  canvas: "#F4F7FA",
  background: "#E9EFF5",
  surface: "#FFFFFF",
  border: "#C8D4DF",
  textSecondary: "#52647B",
  tealText: "#006B70",
  tint: "#D9F5F3",
  success: "#167248",
  warning: "#975500",
  error: "#B32936",
  secondary: "#355DB2",
  tertiary: "#975500",
};
const palettes = { dark, light };
export type Mode = keyof typeof palettes;
const key = "vigora.theme.v1";
export const useTheme = create<{ mode: Mode; ready: boolean }>(() => ({
  mode: "dark",
  ready: false,
}));
export const useColors = () => useTheme((state) => palettes[state.mode]);

export function themedStyles<T>(factory: (colors: typeof dark) => T) {
  const variants = { dark: factory(dark), light: factory(light) };
  return function useStyles() {
    return useTheme((state) => variants[state.mode]);
  };
}
export async function restoreTheme() {
  const mode = await SecureStore.getItemAsync(key).catch(() => null);
  useTheme.setState({ mode: mode === "light" ? "light" : "dark", ready: true });
}
export async function setTheme(mode: Mode) {
  await SecureStore.setItemAsync(key, mode);
  useTheme.setState({ mode });
}
