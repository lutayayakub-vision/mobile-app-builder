import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, SectionList, View } from "react-native";
import Animated from "react-native-reanimated";

import { useNow } from "@/components/native";
import { Glass } from "@/components/planner/Glass";
import { Icon } from "@/components/planner/Icon";
import { ItemRow, RowSeparator } from "@/components/planner/ItemRow";
import { useTabScreenPadding } from "@/components/planner/screen";
import { TabActionFab } from "@/components/tab-action";
import { DisplayText } from "@/components/ui/DisplayText";
import { GlassButton } from "@/components/ui/GlassButton";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { readable } from "@/lib/layout";
import { useEntrance } from "@/lib/motion";
import { type DayItem, isOverdue, itemsForDay, sortTasks, upcomingDates, upcomingPlans } from "@/lib/planner/agenda";
import { addDays, atTime, dayKey, fmtDay } from "@/lib/planner/dates";
import { planner, usePlanner, usePlannerLoaded } from "@/lib/planner/store";
import { tabAction } from "@/lib/tabs";
import { Backdrop } from "@/components/planner/Backdrop";
import { useThemeColors } from "@/lib/theme";

interface HomeSection {
  key: string;
  title: string;
  link?: { label: string; href: string };
  empty?: string;
  showDay: boolean;
  data: DayItem[];
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function greeting(hour: number) {
  return hour < 5 ? "Good night" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default function HomeScreen() {
  const data = usePlanner();
  const loaded = usePlannerLoaded();
  const now = useNow("minute");
  const today = dayKey(now);
  const c = useThemeColors();
  const padding = useTabScreenPadding(false);
  const enter = useEntrance("home");
  const toast = useToast();
  const [draft, setDraft] = useState("");

  const sections = useMemo<HomeSection[]>(() => {
    const todayItems = itemsForDay(data, today);
    const coming = upcomingPlans(data, today, 14, 5);
    const open = sortTasks(data.tasks.filter((t) => !t.done && t.dueDate !== today), "deadline").slice(0, 4);
    const tasks: DayItem[] = open.map((task) => ({ kind: "task", key: `task-${task.id}`, day: task.dueDate ?? today, task }));
    const dates = upcomingDates(data, addDays(today, 1), 30).slice(0, 3);
    const list: HomeSection[] = [{ key: "today", title: "Today", empty: "Nothing planned for today yet.", showDay: false, data: todayItems }];
    if (coming.length) list.push({ key: "coming", title: "Coming up", link: { label: "Calendar", href: "/calendar" }, showDay: true, data: coming });
    if (tasks.length) list.push({ key: "tasks", title: "Tasks to do", link: { label: "All tasks", href: "/tasks" }, showDay: false, data: tasks });
    list.push({
      key: "dates",
      title: "Important dates",
      link: { label: "All dates", href: "/dates" },
      empty: "Birthdays and anniversaries in the next 30 days show here.",
      showDay: true,
      data: dates,
    });
    return list;
  }, [data, today]);

  const summary = useMemo(() => {
    const left = itemsForDay(data, today).filter((i) => i.kind === "plan" && !i.done && atTime(today, i.plan.end).getTime() > now.getTime()).length;
    const tasks = data.tasks.filter((t) => !t.done && (t.dueDate === today || isOverdue(t, now))).length;
    if (!left && !tasks) return "Your day is open.";
    const partsOf = [left ? `${plural(left, "plan", "plans")} left today` : "", tasks ? `${plural(tasks, "task", "tasks")} to do` : ""].filter(Boolean);
    return `${partsOf.join(" and ")}.`;
  }, [data, today, now]);

  const saveNote = () => {
    const text = draft.trim();
    if (!text) return;
    planner.saveNote(text);
    setDraft("");
    toast.show({ message: "Note saved", symbol: "checkmark" });
  };

  const name = data.settings.name.trim();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Backdrop />
      <SectionList
        sections={loaded ? sections : []}
        keyExtractor={(item) => item.key}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, padding]}
        ListHeaderComponent={
          <View className="px-margin pt-inset">
            <Glass className="rounded-hero px-inset pb-inset pt-stack">
            <Animated.View entering={enter(0)}>
              <View className="flex-row items-center justify-between">
              <Text className="flex-1 text-[15px] text-muted-foreground">{name ? `${greeting(now.getHours())}, ${name}` : greeting(now.getHours())}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Search"
                onPress={() => router.push("/search")}
                className="-mr-[10px] h-[44px] w-[44px] items-center justify-center rounded-full active:bg-secondary"
              >
                <Icon name="magnifyingglass" size={24} color={c.foreground} />
              </Pressable>
              </View>
            </Animated.View>
            <Animated.View entering={enter(1)}>
              <View className="flex-row items-center gap-item" accessibilityRole="header" accessible accessibilityLabel={fmtDay(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}>
              <DisplayText size={72} weight="800" letterSpacing={-3} style={{ color: c.foreground, lineHeight: 84, fontVariant: ["tabular-nums"] }}>
                {now.getDate()}
              </DisplayText>
              <View className="flex-1">
                <Text className="text-[22px] font-bold leading-[28px]">{fmtDay(today, { weekday: "long" })}</Text>
                <Text className="text-[15px] leading-[20px] text-muted-foreground">{fmtDay(today, { month: "long", year: "numeric" })}</Text>
              </View>
              </View>
            </Animated.View>
            <Animated.View entering={enter(2)}>
              <Text className="mb-inset mt-inline text-[17px] leading-[22px] text-muted-foreground">{loaded ? summary : " "}</Text>
              <GlassButton label="Add a Plan" systemImage="plus" prominent fullWidth onPress={() => router.push({ pathname: "/add", params: { type: "plan" } })} />
            </Animated.View>
            </Glass>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View className="min-h-[44px] flex-row items-end justify-between px-margin pb-stack pt-group">
            <Text accessibilityRole="header" className="text-[22px] font-bold leading-[28px]">
              {section.title}
            </Text>
            {section.link ? (
              <Pressable accessibilityRole="link" onPress={() => router.push(section.link!.href as never)} hitSlop={12} className="active:opacity-60">
                <Text className="text-[15px] font-semibold text-accent">{section.link.label}</Text>
              </Pressable>
            ) : null}
          </View>
        )}
        renderItem={({ item, section }) => (
          <ItemRow item={item} today={today} showDay={section.showDay} overdue={item.kind === "task" && isOverdue(item.task, now)} />
        )}
        ItemSeparatorComponent={RowSeparator}
        renderSectionFooter={({ section }) =>
          section.data.length === 0 && section.empty ? <Text className="px-margin text-[15px] leading-[21px] text-muted-foreground">{section.empty}</Text> : null
        }
        ListFooterComponent={
          loaded ? (
            <View>
              <View className="min-h-[44px] flex-row items-end justify-between px-margin pb-stack pt-group">
                <Text accessibilityRole="header" className="text-[22px] font-bold leading-[28px]">
                  Quick notes
                </Text>
                <Pressable accessibilityRole="link" onPress={() => router.push("/notes")} hitSlop={12} className="active:opacity-60">
                  <Text className="text-[15px] font-semibold text-accent">All notes</Text>
                </Pressable>
              </View>
              <View className="flex-row items-center gap-stack px-margin">
                <Input
                  className="flex-1 text-[17px]"
                  placeholder="Jot something down"
                  value={draft}
                  onChangeText={setDraft}
                  onSubmitEditing={saveNote}
                  returnKeyType="done"
                  accessibilityLabel="Quick note"
                />
                {draft.trim() ? (
                  <Pressable accessibilityRole="button" onPress={saveNote} className="min-h-[44px] justify-center rounded-control bg-primary px-4 active:opacity-80">
                    <Text className="text-[15px] font-semibold text-primary-foreground">Save</Text>
                  </Pressable>
                ) : null}
              </View>
              {data.notes.length ? (
                <FlatList
                  horizontal
                  data={data.notes.slice(0, 8)}
                  keyExtractor={(note) => note.id}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 20, gap: 12, paddingTop: 12 }}
                  renderItem={({ item: note }) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Note: ${note.text}`}
                      onPress={() => router.push({ pathname: "/note/[id]", params: { id: note.id } })}
                      style={{ width: 190, minHeight: 116 }}
                      className="justify-between rounded-card border border-white/70 bg-white/55 p-inset active:opacity-80 dark:border-white/15 dark:bg-white/[0.07]"
                    >
                      <Text numberOfLines={3} className="text-[15px] leading-[20px]">
                        {note.text}
                      </Text>
                      <Text className="mt-stack text-[13px] text-muted-foreground">{fmtDay(dayKey(new Date(note.updatedAt)), { month: "short", day: "numeric" })}</Text>
                    </Pressable>
                  )}
                />
              ) : null}
            </View>
          ) : undefined
        }
      />
      <TabActionFab action={tabAction} />
    </KeyboardAvoidingView>
  );
}
