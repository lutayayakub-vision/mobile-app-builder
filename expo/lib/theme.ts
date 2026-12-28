import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f5f6f8",
    foreground: "#0e1a33",
    card: "#ffffff",
    cardForeground: "#0e1a33",
    primary: "#14254a",
    primaryForeground: "#ffffff",
    accent: "#3f6699",
    accentForeground: "#ffffff",
    secondary: "#e9ecf1",
    secondaryForeground: "#0e1a33",
    muted: "#e9ecf1",
    mutedForeground: "#586278",
    destructive: "#b3261e",
    destructiveForeground: "#ffffff",
    border: "#dde1e9",
    input: "#eaedf2",
    glass: "rgba(255,255,255,0.58)",
    glassBorder: "rgba(255,255,255,0.9)",
    glowA: "#a9c4ef",
    glowB: "#c7c1f1",
    glowC: "#b3dfe6",
  },
  dark: {
    background: "#0b1428",
    foreground: "#f2f5fa",
    card: "#14203a",
    cardForeground: "#f2f5fa",
    primary: "#3d68a8",
    primaryForeground: "#ffffff",
    accent: "#9dbcea",
    accentForeground: "#0b1428",
    secondary: "#1b2947",
    secondaryForeground: "#f2f5fa",
    muted: "#1b2947",
    mutedForeground: "#9aa6bd",
    destructive: "#ff6b5e",
    destructiveForeground: "#000000",
    border: "#26355a",
    input: "#1b2947",
    glass: "rgba(255,255,255,0.07)",
    glassBorder: "rgba(255,255,255,0.14)",
    glowA: "#2c4f93",
    glowB: "#3a3382",
    glowC: "#17566a",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.accent,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
