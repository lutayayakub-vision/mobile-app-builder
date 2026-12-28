import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState, HeaderActions } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { readable } from "@/lib/layout";
import { planner, usePlanner } from "@/lib/planner/store";
import { Backdrop } from "@/components/planner/Backdrop";
import { useThemeColors } from "@/lib/theme";

export default function NoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = usePlanner();
  const note = data.notes.find((n) => n.id === id);
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [text, setText] = useState(note?.text ?? "");
  const latest = useRef(text);
  latest.current = text;
  const removed = useRef(false);

  // A note left empty is not kept.
  useEffect(
    () => () => {
      if (!removed.current && !latest.current.trim()) planner.removeNote(id);
    },
    [id],
  );

  if (!note) return <EmptyState title="This note is gone" systemImage="note.text" description="It was deleted or turned into a plan." />;

  const convert = (type: "plan" | "task") => router.push({ pathname: "/add", params: { type, fromNote: id } });
  const remove = () => {
    const before = planner.get();
    removed.current = true;
    planner.removeNote(id);
    router.back();
    toast.show({ message: "Note deleted", action: { label: "Undo", onPress: () => planner.restore(before) } });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Backdrop />
      <HeaderActions
        actions={[
          {
            icon: "ellipsis.circle",
            label: "More",
            menu: [
              { label: "Turn into a plan", icon: "calendar", onPress: () => convert("plan") },
              { label: "Turn into a task", icon: "checklist", onPress: () => convert("task") },
              { label: "Delete note", icon: "trash", destructive: true, onPress: remove },
            ],
          },
        ]}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 32, flexGrow: 1 }]}
      >
        <Text className="mb-item text-[13px] text-muted-foreground">
          Saved {new Date(note.updatedAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
        </Text>
        <TextInput
          multiline
          autoFocus={!note.text}
          value={text}
          onChangeText={(next) => {
            setText(next);
            planner.saveNote(next, id);
          }}
          placeholder="Write your note"
          placeholderTextColor={c.mutedForeground}
          accessibilityLabel="Note"
          textAlignVertical="top"
          style={{ flex: 1, minHeight: 240, fontSize: 17, lineHeight: 24, color: c.foreground, outlineWidth: 0 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
