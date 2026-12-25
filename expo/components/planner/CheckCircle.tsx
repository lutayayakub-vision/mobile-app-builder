import { Pressable, View } from "react-native";

import { tick } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

/** The round tick box on plans and tasks; the whole 44 pt square is the target. */
export function CheckCircle({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={() => {
        tick();
        onToggle();
      }}
      className="h-[44px] w-[44px] items-center justify-center active:opacity-60"
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          borderWidth: checked ? 0 : 1.5,
          borderColor: c.mutedForeground,
          backgroundColor: checked ? c.accent : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {checked ? <Icon name="checkmark" size={15} color={c.accentForeground} /> : null}
      </View>
    </Pressable>
  );
}
