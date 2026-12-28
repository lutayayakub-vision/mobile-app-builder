import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useLayoutEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DateField, HeaderActions, SegmentedControl, Stepper, Toggle } from "@/components/native";
import { Chips, Divider, Group } from "@/components/planner/form";
import { Glass } from "@/components/planner/Glass";
import { GlassButton } from "@/components/ui/GlassButton";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { atTime, dayKey, parseDay, toHM } from "@/lib/planner/dates";
import { CATEGORIES, DATE_KINDS, DATE_REMIND_OPTIONS, PRIORITIES, REMINDER_OPTIONS, REPEAT_UNITS } from "@/lib/planner/labels";
import { planner } from "@/lib/planner/store";
import type { CategoryId, DateKind, Priority, Repeat, RepeatUnit } from "@/lib/planner/types";
import { Backdrop } from "@/components/planner/Backdrop";
import { useThemeColors } from "@/lib/theme";

type Kind = "plan" | "task" | "note" | "date";
type RepeatMode = "once" | RepeatUnit | "custom";

const KINDS: { label: string; value: Kind }[] = [
  { label: "Plan", value: "plan" },
  { label: "Task", value: "task" },
  { label: "Note", value: "note" },
  { label: "Date", value: "date" },
];
const REPEATS: { label: string; value: RepeatMode }[] = [
  { label: "Once", value: "once" },
  { label: "Daily", value: "day" },
  { label: "Weekly", value: "week" },
  { label: "Monthly", value: "month" },
  { label: "Yearly", value: "year" },
  { label: "Custom", value: "custom" },
];
const NAMES: Record<Kind, string> = { plan: "plan", task: "task", note: "note", date: "date" };

interface Params {
  type?: string;
  id?: string;
  date?: string;
  time?: string;
  fromNote?: string;
}

function initialForm(p: Params) {
  const data = planner.get();
  const kind: Kind = p.type === "task" || p.type === "note" || p.type === "date" ? p.type : "plan";
  const now = new Date();
  const day = p.date ?? dayKey(now);
  const nextHour = new Date(now);
  nextHour.setMinutes(0, 0, 0);
  nextHour.setHours(nextHour.getHours() + 1);
  const start = p.time ? atTime(day, p.time) : atTime(day, toHM(nextHour));
  const note = p.fromNote ? data.notes.find((n) => n.id === p.fromNote) : undefined;
  const [first = "", ...rest] = (note?.text ?? "").trim().split("\n");
  const form = {
    kind,
    title: first,
    notes: rest.join("\n").trim(),
    date: parseDay(day),
    start,
    end: new Date(start.getTime() + 3_600_000),
    reminder: data.settings.defaultReminder,
    category: "personal" as CategoryId,
    priority: "medium" as Priority,
    repeatMode: "once" as RepeatMode,
    every: 2,
    unit: "week" as RepeatUnit,
    location: "",
    hasDue: p.date != null,
    due: parseDay(day),
    hasTime: false,
    dueTime: start,
    dateKind: "birthday" as DateKind,
    when: parseDay(day),
    yearKnown: false,
    remind: data.settings.defaultDateRemind,
  };
  if (!p.id) return form;
  const plan = kind === "plan" ? data.plans.find((x) => x.id === p.id) : undefined;
  if (plan) {
    const r = plan.repeat;
    return {
      ...form, title: plan.title, notes: plan.notes, date: parseDay(plan.date), start: atTime(plan.date, plan.start), end: atTime(plan.date, plan.end),
      reminder: plan.reminder, category: plan.category, priority: plan.priority, location: plan.location,
      repeatMode: (!r ? "once" : r.every <= 1 ? r.unit : "custom") as RepeatMode, every: r && r.every > 1 ? r.every : 2, unit: r?.unit ?? "week",
    };
  }
  const task = kind === "task" ? data.tasks.find((x) => x.id === p.id) : undefined;
  if (task) {
    const due = task.dueDate ?? day;
    return {
      ...form, title: task.title, notes: task.notes, priority: task.priority, hasDue: task.dueDate != null, due: parseDay(due),
      hasTime: task.dueTime != null, dueTime: task.dueTime ? atTime(due, task.dueTime) : start,
    };
  }
  const date = kind === "date" ? data.dates.find((x) => x.id === p.id) : undefined;
  if (date) {
    return { ...form, title: date.name, notes: date.notes, dateKind: date.kind, when: new Date(date.year ?? 2000, date.month - 1, date.day), yearKnown: date.year != null, remind: date.remind };
  }
  return form;
}

export default function AddScreen() {
  const params = useLocalSearchParams() as Params;
  const navigation = useNavigation();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [form, setForm] = useState(() => initialForm(params));
  const [error, setError] = useState("");
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const editing = params.id != null;
  const { kind } = form;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: editing ? `Edit ${NAMES[kind]}` : `New ${NAMES[kind]}`,
      headerLeft:
        Platform.OS === "ios"
          ? () => (
              <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12} className="active:opacity-60">
                <Text className="text-[17px] text-accent">Cancel</Text>
              </Pressable>
            )
          : undefined,
    });
  }, [navigation, editing, kind]);

  const save = () => {
    const title = form.title.trim();
    if (!title) {
      setError(kind === "note" ? "Write something to save." : kind === "date" ? "Add a name, such as whose birthday it is." : "Add a title.");
      return;
    }
    if (kind === "plan") {
      if (toHM(form.end) <= toHM(form.start)) {
        setError("The end time must be after the start time.");
        return;
      }
      const repeat: Repeat | null =
        form.repeatMode === "once" ? null : form.repeatMode === "custom" ? { unit: form.unit, every: form.every } : { unit: form.repeatMode, every: 1 };
      planner.savePlan(
        { title, notes: form.notes.trim(), date: dayKey(form.date), start: toHM(form.start), end: toHM(form.end), reminder: form.reminder, category: form.category, priority: form.priority, repeat, location: form.location.trim() },
        params.id,
      );
    } else if (kind === "task") {
      planner.saveTask(
        { title, notes: form.notes.trim(), dueDate: form.hasDue ? dayKey(form.due) : null, dueTime: form.hasDue && form.hasTime ? toHM(form.dueTime) : null, priority: form.priority },
        params.id,
      );
    } else if (kind === "date") {
      planner.saveDate(
        { name: title, kind: form.dateKind, month: form.when.getMonth() + 1, day: form.when.getDate(), year: form.yearKnown ? form.when.getFullYear() : null, remind: [...form.remind].sort((a, b) => a - b), notes: form.notes.trim() },
        params.id,
      );
    } else {
      planner.saveNote([title, form.notes.trim()].filter(Boolean).join("\n"));
    }
    if (params.fromNote && kind !== "note") planner.removeNote(params.fromNote);
    success();
    router.back();
    toast.show({ message: `${NAMES[kind][0].toUpperCase()}${NAMES[kind].slice(1)} saved`, symbol: "checkmark" });
  };

  const remove = () => {
    const before = planner.get();
    if (kind === "plan") planner.removePlan(params.id!);
    else if (kind === "task") planner.removeTask(params.id!);
    else planner.removeDate(params.id!);
    router.back();
    toast.show({ message: "Deleted", action: { label: "Undo", onPress: () => planner.restore(before) } });
  };

  const field = { fontSize: 17, lineHeight: 22, color: c.foreground, minHeight: 44, paddingVertical: 10, outlineWidth: 0 };
  const titlePlaceholder = kind === "plan" ? "Title" : kind === "task" ? "Task name" : kind === "date" ? "Name, such as Amina's birthday" : "Write your note";

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Backdrop />
      <HeaderActions actions={[{ icon: "checkmark", label: "Save", onPress: save }]} tint={c.accent} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 32 }]}
      >
        {editing || params.fromNote ? null : <SegmentedControl options={KINDS} value={kind} onChange={(value) => { set({ kind: value }); setError(""); }} />}

        <Glass className={editing || params.fromNote ? "px-inset py-stack" : "mt-inset px-inset py-stack"}>
          <TextInput
            value={form.title}
            onChangeText={(title) => { set({ title }); setError(""); }}
            placeholder={titlePlaceholder}
            placeholderTextColor={c.mutedForeground}
            autoFocus={!editing}
            multiline={kind === "note"}
            returnKeyType={kind === "note" ? "default" : "done"}
            accessibilityLabel={titlePlaceholder}
            style={[field, kind === "note" ? { minHeight: 140, textAlignVertical: "top" } : { fontWeight: "600" }]}
          />
          {kind === "note" ? null : (
            <>
              <Divider />
              <TextInput
                value={form.notes}
                onChangeText={(notes) => set({ notes })}
                placeholder={kind === "task" ? "Description (optional)" : "Notes (optional)"}
                placeholderTextColor={c.mutedForeground}
                multiline
                accessibilityLabel="Notes"
                style={[field, { textAlignVertical: "top" }]}
              />
            </>
          )}
        </Glass>
        {error ? <Text className="ml-inset mt-stack text-[15px] font-semibold text-destructive">{error}</Text> : null}

        {kind === "plan" ? (
          <>
            <Group label="When">
              <DateField label="Date" value={form.date} onChange={(date) => set({ date })} />
              <Divider />
              <DateField label="Starts" mode="time" value={form.start} onChange={(start) => { set({ start, end: new Date(start.getTime() + Math.max(900_000, form.end.getTime() - form.start.getTime())) }); setError(""); }} />
              <Divider />
              <DateField label="Ends" mode="time" value={form.end} onChange={(end) => { set({ end }); setError(""); }} />
            </Group>
            <Group label="Repeat">
              <Chips options={REPEATS} isSelected={(v) => v === form.repeatMode} onPress={(repeatMode) => set({ repeatMode })} />
              {form.repeatMode === "custom" ? (
                <>
                  <Divider />
                  <Stepper label="Every" value={form.every} min={2} max={52} onChange={(every) => set({ every })} format={(n) => String(n)} />
                  <Chips options={REPEAT_UNITS} isSelected={(v) => v === form.unit} onPress={(unit) => set({ unit })} />
                </>
              ) : null}
            </Group>
            <Group label="Reminder">
              <Chips options={REMINDER_OPTIONS} isSelected={(v) => v === form.reminder} onPress={(reminder) => set({ reminder })} />
            </Group>
            <Group label="Category">
              <Chips options={CATEGORIES.map((cat) => ({ value: cat.id, label: cat.label }))} isSelected={(v) => v === form.category} onPress={(category) => set({ category })} />
            </Group>
            <Group label="Priority">
              <SegmentedControl options={PRIORITIES} value={form.priority} onChange={(priority) => set({ priority })} />
            </Group>
            <Group label="Location">
              <TextInput value={form.location} onChangeText={(location) => set({ location })} placeholder="Where (optional)" placeholderTextColor={c.mutedForeground} accessibilityLabel="Location" style={field} />
            </Group>
          </>
        ) : null}

        {kind === "task" ? (
          <>
            <Group label="Due">
              <Toggle label="Due date" value={form.hasDue} onChange={(hasDue) => set({ hasDue })} />
              {form.hasDue ? (
                <>
                  <Divider />
                  <DateField label="Date" value={form.due} onChange={(due) => set({ due })} />
                  <Divider />
                  <Toggle label="Due time" value={form.hasTime} onChange={(hasTime) => set({ hasTime })} />
                  {form.hasTime ? (
                    <>
                      <Divider />
                      <DateField label="Time" mode="time" value={form.dueTime} onChange={(dueTime) => set({ dueTime })} />
                    </>
                  ) : null}
                </>
              ) : null}
            </Group>
            <Group label="Priority">
              <SegmentedControl options={PRIORITIES} value={form.priority} onChange={(priority) => set({ priority })} />
            </Group>
          </>
        ) : null}

        {kind === "date" ? (
          <>
            <Group label="Kind">
              <Chips options={DATE_KINDS.map((k) => ({ value: k.id, label: k.label }))} isSelected={(v) => v === form.dateKind} onPress={(dateKind) => set({ dateKind })} />
            </Group>
            <Group label="Date" footer="It comes round every year. With the year known, Plannora counts the years for you.">
              <DateField label="Day" value={form.when} onChange={(when) => set({ when })} />
              <Divider />
              <Toggle label="The year is known" value={form.yearKnown} onChange={(yearKnown) => set({ yearKnown })} />
            </Group>
            <Group label="Remind me">
              <Chips
                options={DATE_REMIND_OPTIONS}
                isSelected={(v) => form.remind.includes(v)}
                onPress={(v) => set({ remind: form.remind.includes(v) ? form.remind.filter((x) => x !== v) : [...form.remind, v] })}
              />
            </Group>
          </>
        ) : null}

        <View className="mt-group gap-item">
          <GlassButton label="Save" prominent fullWidth onPress={save} />
          {editing ? (
            <Pressable accessibilityRole="button" onPress={remove} className="min-h-[52px] items-center justify-center rounded-full active:bg-secondary">
              <Text className="text-[17px] font-semibold text-destructive">Delete {NAMES[kind]}</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
