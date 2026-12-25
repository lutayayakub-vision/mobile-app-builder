import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { space } from "@/lib/theme";

// Room for Android's floating Add button above the bottom bar.
const ANDROID_FAB = 88;

/**
 * Padding for a tab screen's scroll content. iPhone's tab bar insets the scroll view itself; a screen with its own
 * header has its top handled by that header.
 */
export function useTabScreenPadding(hasHeader: boolean) {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const top = hasHeader || Platform.OS === "ios" ? 0 : insets.top;
  const bottom = Platform.OS === "web" ? clearance : Platform.OS === "android" ? ANDROID_FAB : 0;
  return { paddingTop: top, paddingBottom: bottom + space.group };
}
