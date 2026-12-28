import { router } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";

import { HeaderActions } from "@/components/native";
import { useTabScreenPadding } from "@/components/planner/screen";
import { TabActionFab } from "@/components/tab-action";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { dayKey, relativeDay } from "@/lib/planner/dates";
import { planner, usePlanner, usePlannerLoaded } from "@/lib/planner/store";
import { tabAction } from "@/lib/tabs";
import { Backdrop } from "@/components/planner/Backdrop";
import { useThemeColors } from "@/lib/theme";

const openNote = (id: string) => router.push({ pathname: "/note/[id]", params: { id } });

export default function NotesScreen() {
  const data = usePlanner();
  const loaded = usePlannerLoaded();
  const c = useThemeColors();
  const padding = useTabScreenPadding(true);
  const [draft, setDraft] = useState("");
  const today = dayKey(new Date());
  const notes = [...data.notes].sort((a, b) => b.updatedAt - a.updatedAt);

  const save = () => {
    const text = draft.trim();
    if (!text) return;
    planner.saveNote(text);
    setDraft("");
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Backdrop />
      <HeaderActions actions={[{ icon: "square.and.pencil", label: "New note", onPress: () => openNote(planner.saveNote("")) }]} />
      <FlatList
        data={loaded ? notes : []}
        keyExtractor={(note) => note.id}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, padding]}
        ListHeaderComponent={
          <View className="flex-row items-center gap-stack px-margin pb-item pt-stack">
            <Input
              className="flex-1 text-[17px]"
              placeholder="Write a quick note"
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={save}
              returnKeyType="done"
              accessibilityLabel="New note"
            />
            {draft.trim() ? (
              <Pressable accessibilityRole="button" onPress={save} className="min-h-[44px] justify-center rounded-control bg-primary px-4 active:opacity-80">
                <Text className="text-[15px] font-semibold text-primary-foreground">Save</Text>
              </Pressable>
            ) : null}
          </View>
        }
        renderItem={({ item: note }) => {
          const [first, ...rest] = note.text.trim().split("\n");
          const more = rest.join(" ").trim();
          return (
            <Pressable accessibilityRole="button" onPress={() => openNote(note.id)} className="min-h-[60px] justify-center px-margin py-item active:bg-secondary">
              <Text numberOfLines={more ? 1 : 2} className="text-[17px] leading-[22px]">
                {first || "Empty note"}
              </Text>
              {more ? (
                <Text numberOfLines={2} className="text-[15px] leading-[20px] text-muted-foreground">
                  {more}
                </Text>
              ) : null}
              <Text className="mt-inline text-[13px] text-muted-foreground">{relativeDay(dayKey(new Date(note.updatedAt)), today)}</Text>
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => <View className="mx-margin h-hairline bg-border" />}
        ListEmptyComponent={
          loaded ? <Text className="px-margin pt-stack text-[15px] leading-[21px] text-muted-foreground">Ideas and things to remember are kept here, saved as you type.</Text> : undefined
        }
      />
      <TabActionFab action={tabAction} />
    </KeyboardAvoidingView>
  );
}
