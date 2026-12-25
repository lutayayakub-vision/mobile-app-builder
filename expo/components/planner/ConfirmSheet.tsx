import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";

interface ConfirmSheetProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks once before something that cannot be undone. */
export function ConfirmSheet({ open, title, message, confirmLabel, onConfirm, onCancel }: ConfirmSheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable accessibilityLabel="Cancel" onPress={onCancel} style={{ flex: 1, backgroundColor: "rgba(5,10,24,0.45)" }} />
      <View className="gap-stack rounded-t-hero bg-card px-margin pt-group" style={{ paddingBottom: insets.bottom + 20 }}>
        <Text className="text-center text-[22px] font-bold leading-[28px]">{title}</Text>
        <Text className="mb-item text-center text-[15px] leading-[21px] text-muted-foreground">{message}</Text>
        <Pressable accessibilityRole="button" onPress={onConfirm} className="min-h-[52px] items-center justify-center rounded-full bg-destructive active:opacity-80">
          <Text className="text-[17px] font-semibold text-destructive-foreground">{confirmLabel}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onCancel} className="min-h-[52px] items-center justify-center rounded-full active:bg-secondary">
          <Text className="text-[17px] font-semibold">Cancel</Text>
        </Pressable>
      </View>
    </Modal>
  );
}
