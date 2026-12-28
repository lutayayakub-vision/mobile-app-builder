import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";

import { Glass } from "./Glass";
import { tick } from "@/lib/haptics";
import { cn } from "@/lib/utils";

/** A named group of fields on one surface. */
export function Group({ label, footer, children }: { label?: string; footer?: string; children: ReactNode }) {
  return (
    <View className="mt-group">
      {label ? <Text className="mb-stack ml-inset text-[13px] text-muted-foreground">{label}</Text> : null}
      <Glass className="px-inset py-stack">{children}</Glass>
      {footer ? <Text className="ml-inset mt-stack text-[13px] leading-[18px] text-muted-foreground">{footer}</Text> : null}
    </View>
  );
}

export function Divider() {
  return <View className="my-stack h-hairline bg-border" />;
}

interface ChipsProps<T> {
  options: { value: T; label: string }[];
  isSelected: (value: T) => boolean;
  onPress: (value: T) => void;
}

/** A short set of choices as pills; the chosen ones are filled. */
export function Chips<T extends string | number | null>({ options, isSelected, onPress }: ChipsProps<T>) {
  return (
    <View className="flex-row flex-wrap gap-stack py-inline">
      {options.map((o) => {
        const selected = isSelected(o.value);
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              tick();
              onPress(o.value);
            }}
            className={cn("min-h-[44px] justify-center rounded-full px-4 active:opacity-70", selected ? "bg-primary" : "bg-foreground/[0.07]")}
          >
            <Text className={cn("text-[15px]", selected ? "font-semibold text-primary-foreground" : "text-foreground")}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
