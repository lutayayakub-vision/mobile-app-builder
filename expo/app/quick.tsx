import { router, useNavigation } from "expo-router";
import { useLayoutEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DateField, SegmentedControl } from "@/components/native";
import { Chips, Divider, Group } from "@/components/planner/form";
import { Glass } from "@/components/planner/Glass";
import { Icon } from "@/components/planner/Icon";
import { GlassButton } from "@/components/ui/GlassButton";
import { Text } from "@/components/ui/Text";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { addDays, dayKey, fmtTime, hmOfMinutes, minutesOf, relativeDay, toHM } from "@/lib/planner/dates";
import { planner } from "@/lib/planner/store";
import { Backdrop } from "@/components/planner/Backdrop";
import { useThemeColors } from "@/lib/theme";

type Kind = "plan" | "task" | "note";
type Due = "none" | "today" | "tomorrow";

function nextHour() {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  return d;
}

/** Opened from a daily prompt: write one thing down in a few seconds, then another. */
export default function QuickEntryScreen() {
  const navigation = useNavigation();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<Kind>("plan");
  const [text, setText] = useState("");
  const [date, setDate] = useState(nextHour);
  const [time, setTime] = useState(nextHour);
  const [due, setDue] = useState<Due>("today");
  const [saved, setSaved] = useState<{ id: number; line: string }[]>([]);
  const today = dayKey(new Date());

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft:
        Platform.OS === "ios"
          ? () => (
              <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12} className="active:opacity-60">
                <Text className="text-[17px] text-accent">Done</Text>
              </Pressable>
            )
          : undefined,
    });
  }, [navigation]);

  const save = () => {
    const title = text.trim();
    if (!title) return;
    let line = title;
    if (kind === "note") planner.saveNote(title);
    else if (kind === "task") {
      const dueDate = due === "none" ? null : due === "today" ? today : addDays(today, 1);
      planner.saveTask({ title, notes: "", dueDate, dueTime: null, priority: "medium" });
      line = dueDate ? `${title}, due ${relativeDay(dueDate, today).toLowerCase()}` : title;
    } else {
      const start = toHM(time);
      const end = hmOfMinutes(Math.min(minutesOf(start) + 60, 23 * 60 + 59));
      const day = dayKey(date);
      planner.savePlan({ title, notes: "", date: day, start, end, reminder: planner.get().settings.defaultReminder, category: "personal", priority: "medium", repeat: null, location: "" });
      line = `${title}, ${relativeDay(day, today).toLowerCase()} at ${fmtTime(start)}`;
    }
    success();
    setSaved((list) => [{ id: Date.now(), line }, ...list]);
    setText("");
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Backdrop />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 32 }]}
      >
        <Text className="mb-inset px-inline text-[22px] font-bold leading-[28px]">What do you want to remember?</Text>
        <SegmentedControl
          options={[
            { label: "Plan", value: "plan" },
            { label: "Task", value: "task" },
            { label: "Note", value: "note" },
          ]}
          value={kind}
          onChange={setKind}
        />
        <Glass className="mt-inset px-inset py-stack">
          <TextInput
            value={text}
            onChangeText={setText}
            autoFocus
            multiline={kind === "note"}
            onSubmitEditing={kind === "note" ? undefined : save}
            returnKeyType={kind === "note" ? "default" : "done"}
            placeholder={kind === "plan" ? "Dinner with Sam" : kind === "task" ? "Pay the electricity bill" : "An idea, a thought, anything"}
            placeholderTextColor={c.mutedForeground}
            accessibilityLabel="What to remember"
            style={{ fontSize: 17, lineHeight: 22, color: c.foreground, minHeight: kind === "note" ? 110 : 44, paddingVertical: 10, textAlignVertical: "top", outlineWidth: 0 }}
          />
        </Glass>
        {kind === "plan" ? (
          <Group>
            <DateField label="Date" value={date} onChange={setDate} />
            <Divider />
            <DateField label="Starts" mode="time" value={time} onChange={setTime} />
          </Group>
        ) : null}
        {kind === "task" ? (
          <Group label="Due">
            <Chips
              options={[
                { value: "today" as Due, label: "Today" },
                { value: "tomorrow" as Due, label: "Tomorrow" },
                { value: "none" as Due, label: "No date" },
              ]}
              isSelected={(v) => v === due}
              onPress={setDue}
            />
          </Group>
        ) : null}
        <View className="mt-group">
          <GlassButton label="Save" prominent fullWidth onPress={save} />
        </View>
        {saved.length ? (
          <View className="mt-group px-inline">
            <Text className="mb-stack text-[13px] text-muted-foreground">Written down</Text>
            {saved.map((entry) => (
              <View key={entry.id} className="min-h-[36px] flex-row items-center gap-stack">
                <Icon name="checkmark.circle.fill" size={20} color={c.accent} />
                <Text className="flex-1 text-[15px] leading-[20px]">{entry.line}</Text>
              </View>
            ))}
            <Pressable accessibilityRole="button" onPress={() => router.back()} className="mt-inset min-h-[52px] items-center justify-center rounded-full bg-secondary active:opacity-70">
              <Text className="text-[17px] font-semibold">Done</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
