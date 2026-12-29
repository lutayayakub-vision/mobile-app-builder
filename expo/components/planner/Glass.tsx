import { BlurView } from "expo-blur";
import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { useAppColorScheme, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface GlassProps {
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** A frosted panel: what lies behind it shows through, blurred, under a light film with a bright edge. */
export function Glass({ className, style, children }: GlassProps) {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  return (
    <View className={cn("overflow-hidden rounded-card", className)} style={[{ backgroundColor: c.glass, borderColor: c.glassBorder, borderWidth: 1 }, style]}>
      <BlurView pointerEvents="none" intensity={dark ? 30 : 45} tint={dark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
      {/* A text field is not a positioned element in the browser, so on its own it would paint under the blur. */}
      <View>{children}</View>
    </View>
  );
}
