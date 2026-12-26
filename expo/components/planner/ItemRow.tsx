import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { DayItem } from "@/lib/planner/agenda";
import { diffDays, fmtDay, fmtTime, parseDay, relativeDay } from "@/lib/planner/dates";
import { categoryOf, dateKindOf } from "@/lib/planner/labels";
import { describeRepeat } from "@/lib/planner/recurrence";
import { planner } from "@/lib/planner/store";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { CheckCircle } from "./CheckCircle";
import { Icon } from "./Icon";

/** Width of the leading column (a time, a day or the tick box), so every row's text starts on one line. */
export const LEADING = 58;

const tabular = { fontVariant: ["tabular-nums" as const] };

export function openItem(item: DayItem) {
  const id = item.kind === "plan" ? item.plan.id : item.kind === "task" ? item.task.id : item.date.id;
  router.push({ pathname: "/add", params: { type: item.kind, id } });
}

function untilText(day: string, today: string) {
  const diff = diffDays(today, day);
  return diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff < 0 ? relativeDay(day, today) : `In ${diff} days`;
}

/**
 * One plan, task or important date, the same wherever it is listed.
 * `showDay` puts the day in the leading column (lists that span several days) and the time on the second line.
 */
export function ItemRow({ item, today, showDay = false, overdue = false }: { item: DayItem; today: string; showDay?: boolean; overdue?: boolean }) {
  const c = useThemeColors();
  const done = item.kind === "plan" ? item.done : item.kind === "task" ? item.task.done : false;
  const title = item.kind === "plan" ? item.plan.title : item.kind === "task" ? item.task.title : item.date.name;
  const high = (item.kind === "plan" && item.plan.priority === "high") || (item.kind === "task" && item.task.priority === "high");

  let detail = "";
  if (item.kind === "plan") {
    const { plan } = item;
    const span = `${fmtTime(plan.start)} to ${fmtTime(plan.end)}`;
    detail = showDay ? span : plan.location || (plan.repeat ? describeRepeat(plan.repeat) : categoryOf(plan.category).label);
  } else if (item.kind === "task") {
    const { task } = item;
    if (task.done) detail = "Done";
    else if (!task.dueDate) detail = "No due date";
    else {
      const when = `${relativeDay(task.dueDate, today).toLowerCase()}${task.dueTime ? `, ${fmtTime(task.dueTime)}` : ""}`;
      detail = overdue ? `Was due ${when}` : `Due ${when}`;
    }
  } else {
    const kind = dateKindOf(item.date.kind).label;
    detail = !item.years ? kind : item.date.kind === "birthday" ? `Turns ${item.years}` : `${kind}, ${item.years} years`;
  }

  const day = parseDay(item.day);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}`}
      onPress={() => openItem(item)}
      className="min-h-[60px] flex-row items-center px-margin py-stack active:bg-secondary"
    >
      <View style={{ width: LEADING }} className="items-start justify-center">
        {item.kind === "task" && !showDay ? (
          <View className="-ml-[10px]">
            <CheckCircle checked={done} onToggle={() => planner.toggleTask(item.task.id)} label={`${title}, done`} />
          </View>
        ) : showDay ? (
          <>
            <Text className="text-[13px] text-muted-foreground">{day.toLocaleDateString(undefined, { weekday: "short" })}</Text>
            <Text className="text-[17px] font-semibold" style={tabular}>
              {day.toLocaleDateString(undefined, { day: "numeric", month: "short" })}
            </Text>
          </>
        ) : item.kind === "plan" ? (
          <>
            <Text className={cn("text-[15px] font-semibold", done && "text-muted-foreground")} style={tabular}>
              {fmtTime(item.plan.start).replace(/\s?[AP]M$/i, "")}
            </Text>
            <Text className="text-[13px] text-muted-foreground" style={tabular}>
              {fmtTime(item.plan.end)}
            </Text>
          </>
        ) : item.kind === "date" ? (
          <Icon name={dateKindOf(item.date.kind).icon} size={24} color={c.accent} />
        ) : null}
      </View>
      <View className="flex-1 pr-stack">
        <Text className={cn("text-[17px] leading-[22px]", done && "text-muted-foreground")} style={done ? { textDecorationLine: "line-through" } : undefined}>
          {title}
        </Text>
        <Text className={cn("text-[13px] leading-[18px] text-muted-foreground", overdue && "font-semibold text-foreground")}>{detail}</Text>
      </View>
      {high && !done ? <Icon name="flag.fill" size={16} color={c.accent} /> : null}
      {item.kind === "plan" ? (
        <View className="-mr-[10px]">
          <CheckCircle checked={done} onToggle={() => planner.togglePlanDone(item.plan.id, item.day)} label={`${title}, done`} />
        </View>
      ) : item.kind === "task" && showDay ? (
        <View className="-mr-[10px]">
          <CheckCircle checked={done} onToggle={() => planner.toggleTask(item.task.id)} label={`${title}, done`} />
        </View>
      ) : item.kind === "date" ? (
        <Text className="text-[13px] text-muted-foreground">{showDay ? untilText(item.day, today) : fmtDay(item.day, { month: "short", day: "numeric" })}</Text>
      ) : null}
    </Pressable>
  );
}

/** The line between two touching rows: from the text's edge to the trailing margin. */
export function RowSeparator() {
  return <View className="h-hairline bg-border" style={{ marginLeft: 20 + LEADING, marginRight: 20 }} />;
}
