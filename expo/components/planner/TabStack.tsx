import { Stack } from "expo-router";
import { Platform } from "react-native";

import { platformStackOptions } from "@/components/native";
import { useThemeColors } from "@/lib/theme";

/** The stack inside a tab: gives the tab's first screen its native header and large title. */
export function TabStack({ title }: { title: string }) {
  const c = useThemeColors();
  return (
    <Stack
      screenOptions={{
        ...platformStackOptions,
        headerShown: true,
        title,
        headerLargeTitleEnabled: true,
        headerShadowVisible: false,
        headerStyle: Platform.OS === "web" ? { backgroundColor: c.background } : undefined,
        contentStyle: { backgroundColor: c.background },
      }}
    />
  );
}
