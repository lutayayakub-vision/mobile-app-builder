import { router } from "expo-router";
import { useMemo, useState } from "react";
import { SectionList, View } from "react-native";

import { EmptyState, HeaderActions, SegmentedControl, useNow } from "@/components/native";
import { ItemRow, RowSeparator } from "@/components/planner/ItemRow";
import { useTabScreenPadding } from "@/components/planner/screen";
import { TabActionFab } from "@/components/tab-action";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { type DayItem, groupTasks, type TaskSort } from "@/lib/planner/agenda";
import { dayKey } from "@/lib/planner/dates";
import { usePlanner, usePlannerLoaded } from "@/lib/planner/store";
import type { Task } from "@/lib/planner/types";
import { tabAction } from "@/lib/tabs";
import { Backdrop } from "@/components/planner/Backdrop";
import { useThemeColors } from "@/lib/theme";

const newTask = () => router.push({ pathname: "/add", params: { type: "task" } });

export default function TasksScreen() {
  const data = usePlanner();
  const loaded = usePlannerLoaded();
  const now = useNow("minute");
  const today = dayKey(now);
  const c = useThemeColors();
  const padding = useTabScreenPadding(true);
  const [sort, setSort] = useState<TaskSort>("priority");

  const sections = useMemo(() => {
    const groups = groupTasks(data.tasks, sort, now);
    const toItems = (tasks: Task[]): DayItem[] => tasks.map((task) => ({ kind: "task", key: `task-${task.id}`, day: task.dueDate ?? today, task }));
    return [
      { title: "Overdue", overdue: true, data: toItems(groups.overdue) },
      { title: "To do", overdue: false, data: toItems(groups.pending) },
      { title: "Completed", overdue: false, data: toItems(groups.completed) },
    ].filter((s) => s.data.length > 0);
  }, [data.tasks, sort, now, today]);

  const empty = loaded && data.tasks.length === 0;
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Backdrop />
      <HeaderActions actions={[{ icon: "plus", label: "New task", onPress: newTask }]} />
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.key}
        contentInsetAdjustmentBehavior="automatic"
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[readable, padding, { flexGrow: 1 }]}
        ListHeaderComponent={
          empty ? undefined : (
            <View className="px-margin pt-stack">
              <SegmentedControl
                options={[
                  { label: "By priority", value: "priority" },
                  { label: "By deadline", value: "deadline" },
                ]}
                value={sort}
                onChange={setSort}
              />
            </View>
          )
        }
        renderSectionHeader={({ section }) => (
          <View className="flex-row items-baseline gap-stack px-margin pb-stack pt-group">
            <Text accessibilityRole="header" className="text-[22px] font-bold leading-[28px]">
              {section.title}
            </Text>
            <Text className="text-[15px] text-muted-foreground">{section.data.length}</Text>
          </View>
        )}
        renderItem={({ item, section }) => <ItemRow item={item} today={today} overdue={section.overdue} />}
        ItemSeparatorComponent={RowSeparator}
        ListEmptyComponent={
          empty ? (
            <EmptyState
              title="No tasks yet"
              systemImage="checklist"
              description="Things to do, with or without a deadline, are ticked off here."
              action={{ label: "Add a task", onPress: newTask }}
            />
          ) : undefined
        }
      />
      <TabActionFab action={tabAction} />
    </View>
  );
}
