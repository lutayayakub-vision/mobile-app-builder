import { type SFSymbol, SymbolView } from "expo-symbols";
import type { ColorValue } from "react-native";

import { symbolProps } from "@/lib/symbols";

/** One SF Symbol name, drawn as its Material twin on Android and in the browser. */
export function Icon({ name, size = 20, color }: { name: string; size?: number; color: ColorValue }) {
  return <SymbolView {...symbolProps(name as SFSymbol)} size={size} tintColor={color} />;
}
