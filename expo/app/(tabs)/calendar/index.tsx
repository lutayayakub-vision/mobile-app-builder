import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { HeaderActions, SegmentedControl, useNow } from "@/components/native";
import { CheckCircle } from "@/components/planner/CheckCircle";
import { Icon } from "@/components/planner/Icon";
import { ItemRow, LEADING, openItem } from "@/components/planner/ItemRow";
import { useTabScreenPadding } from "@/components/planner/screen";
import { TabActionFab } from "@/components/tab-action";
import { deviceFirstWeekday } from "@/components/ui/MonthGrid";
import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { countsBetween, type DayItem, itemsForDay } from "@/lib/planner/agenda";
import { addDays, dayKey, daysInMonth, fmtDay, fmtTime, pad2, parts, relativeDay, startOfWeek, toHM, weekdayOf } from "@/lib/planner/dates";
import { anniversaryIn } from "@/lib/planner/importantDates";
import { occurrencesBetween } from "@/lib/planner/recurrence";
import { planner, usePlanner, usePlannerLoaded } from "@/lib/planner/store";
import { tabAction } from "@/lib/tabs";
import { Backdrop } from "@/components/planner/Backdrop";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Horizon = "hours" | "day" | "week" | "month" | "year";

type Row =
  | { type: "slot"; key: string; day: string; hour: number; items: DayItem[]; now: boolean }
  | { type: "item"; key: string; item: DayItem; showDay: boolean }
  | { type: "day"; key: string; day: string; count: number }
  | { type: "note"; key: string; text: string };

const HORIZONS: { label: string; value: Horizon }[] = [
  { label: "Hours", value: "hours" },
  { label: "Day", value: "day" },
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
  { label: "Year", value: "year" },
];

const tabular = { fontVariant: ["tabular-nums" as const] };
const hourOf = (hm: string) => Number(hm.slice(0, 2));
const hourLabel = (hour: number) => new Date(2026, 0, 1, hour).toLocaleTimeString(undefined, { hour: "numeric" });
const itemHour = (item: DayItem) => (item.kind === "plan" ? hourOf(item.plan.start) : item.kind === "task" && item.task.dueTime ? hourOf(item.task.dueTime) : null);

function addPlan(day: string, hour?: number) {
  router.push({ pathname: "/add", params: hour == null ? { type: "plan", date: day } : { type: "plan", date: day, time: `${pad2(hour)}:00` } });
}

function shiftMonth(key: string, by: number): string {
  const { y, m, d } = parts(key);
  const index = y * 12 + (m - 1) + by;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return `${year}-${pad2(month)}-${pad2(Math.min(d, daysInMonth(year, month)))}`;
}

export default function CalendarScreen() {
  const data = usePlanner();
  const loaded = usePlannerLoaded();
  const now = useNow("minute");
  const today = dayKey(now);
  const c = useThemeColors();
  const padding = useTabScreenPadding(true);
  const firstWeekday = useMemo(() => deviceFirstWeekday(), []);
  const [horizon, setHorizon] = useState<Horizon>("day");
  const [cursor, setCursor] = useState(today);
  const { y, m } = parts(cursor);
  const nowHour = now.getHours();
  const nowHM = toHM(now);

  const rows = useMemo<Row[]>(() => {
    if (!loaded) return [];
    const out: Row[] = [];
    if (horizon === "hours") {
      const cache: Record<string, DayItem[]> = {};
      for (let i = 0; i < 12; i++) {
        const at = new Date(now);
        at.setMinutes(0, 0, 0);
        at.setHours(at.getHours() + i);
        const day = dayKey(at);
        const hour = at.getHours();
        cache[day] ??= itemsForDay(data, day);
        if (i > 0 && hour === 0) out.push({ type: "day", key: `day-${day}`, day, count: cache[day].length });
        const items = cache[day].filter(
          (item) => itemHour(item) === hour || (i === 0 && item.kind === "plan" && !item.done && item.plan.start < nowHM && item.plan.end > nowHM),
        );
        out.push({ type: "slot", key: `slot-${day}-${hour}`, day, hour, items, now: i === 0 });
      }
      return out;
    }
    if (horizon === "day") {
      const items = itemsForDay(data, cursor);
      for (const item of items) if (itemHour(item) == null) out.push({ type: "item", key: item.key, item, showDay: false });
      const first = Math.min(6, ...items.map((item) => itemHour(item) ?? 6));
      for (let hour = first; hour < 24; hour++) {
        out.push({ type: "slot", key: `slot-${cursor}-${hour}`, day: cursor, hour, items: items.filter((item) => itemHour(item) === hour), now: cursor === today && hour === nowHour });
      }
      return out;
    }
    if (horizon === "week") {
      const start = startOfWeek(cursor, firstWeekday);
      for (let i = 0; i < 7; i++) {
        const day = addDays(start, i);
        const items = itemsForDay(data, day);
        out.push({ type: "day", key: `day-${day}`, day, count: items.length });
        for (const item of items) out.push({ type: "item", key: item.key, item, showDay: false });
      }
      return out;
    }
    if (horizon === "month") {
      const items = itemsForDay(data, cursor);
      out.push({ type: "day", key: `day-${cursor}`, day: cursor, count: items.length });
      for (const item of items) out.push({ type: "item", key: item.key, item, showDay: false });
      if (!items.length) out.push({ type: "note", key: "none", text: "Nothing planned for this day." });
      return out;
    }
    const yearly: DayItem[] = [];
    for (const date of data.dates) {
      const day = anniversaryIn(date, y);
      const years = date.year != null && y > date.year ? y - date.year : null;
      yearly.push({ kind: "date", key: `date-${date.id}-${day}`, day, date, years });
    }
    for (const plan of data.plans) {
      if (plan.repeat?.unit !== "year") continue;
      for (const day of occurrencesBetween(plan.date, plan.repeat, `${y}-01-01`, `${y}-12-31`)) {
        yearly.push({ kind: "plan", key: `plan-${plan.id}-${day}`, day, plan, done: plan.doneOn.includes(day) });
      }
    }
    yearly.sort((a, b) => a.day.localeCompare(b.day));
    for (const item of yearly) out.push({ type: "item", key: item.key, item, showDay: true });
    if (!yearly.length) out.push({ type: "note", key: "none", text: `Birthdays, anniversaries and yearly plans in ${y} show here.` });
    return out;
  }, [loaded, horizon, data, cursor, today, nowHour, nowHM, firstWeekday, y, now]);

  const counts = useMemo(() => {
    if (horizon === "month") return countsBetween(data, `${y}-${pad2(m)}-01`, `${y}-${pad2(m)}-${pad2(daysInMonth(y, m))}`);
    if (horizon === "year") return countsBetween(data, `${y}-01-01`, `${y}-12-31`);
    return {};
  }, [data, horizon, y, m]);

  const title =
    horizon === "hours"
      ? "Next 12 hours"
      : horizon === "day"
        ? relativeDay(cursor, today) === fmtDay(cursor) ? fmtDay(cursor, { weekday: "long", day: "numeric", month: "long" }) : `${relativeDay(cursor, today)}, ${fmtDay(cursor, { day: "numeric", month: "short" })}`
        : horizon === "week"
          ? `${fmtDay(startOfWeek(cursor, firstWeekday), { day: "numeric", month: "short" })} to ${fmtDay(addDays(startOfWeek(cursor, firstWeekday), 6), { day: "numeric", month: "short" })}`
          : horizon === "month"
            ? fmtDay(cursor, { month: "long", year: "numeric" })
            : String(y);

  const step = (by: number) => {
    tick();
    setCursor((key) => (horizon === "day" ? addDays(key, by) : horizon === "week" ? addDays(key, 7 * by) : horizon === "month" ? shiftMonth(key, by) : shiftMonth(key, 12 * by)));
  };

  const offToday =
    horizon === "day" ? cursor !== today : horizon === "week" ? startOfWeek(cursor, firstWeekday) !== startOfWeek(today, firstWeekday) : horizon === "month" ? cursor.slice(0, 7) !== today.slice(0, 7) || cursor !== today : horizon === "year" ? y !== parts(today).y : false;

  const header = (
    <View className="px-margin pt-stack">
      <SegmentedControl options={HORIZONS} value={horizon} onChange={setHorizon} />
      <View className="mt-inset min-h-[44px] flex-row items-center">
        <Text accessibilityRole="header" className="flex-1 text-[22px] font-bold leading-[28px]">
          {title}
        </Text>
        {offToday ? (
          <Pressable accessibilityRole="button" onPress={() => setCursor(today)} className="mr-inline min-h-[44px] justify-center px-item active:opacity-60">
            <Text className="text-[15px] font-semibold text-accent">Today</Text>
          </Pressable>
        ) : null}
        {horizon !== "hours" ? (
          <>
            <Pressable accessibilityRole="button" accessibilityLabel="Earlier" onPress={() => step(-1)} className="h-[44px] w-[44px] items-center justify-center rounded-full active:bg-secondary">
              <Icon name="chevron.left" size={22} color={c.foreground} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Later" onPress={() => step(1)} className="-mr-[10px] h-[44px] w-[44px] items-center justify-center rounded-full active:bg-secondary">
              <Icon name="chevron.right" size={22} color={c.foreground} />
            </Pressable>
          </>
        ) : null}
      </View>
      {horizon === "month" ? <MonthView year={y} month={m} selected={cursor} today={today} counts={counts} firstWeekday={firstWeekday} onSelect={setCursor} /> : null}
      {horizon === "year" ? (
        <View className="mt-stack flex-row flex-wrap justify-between gap-y-item">
          {Array.from({ length: 12 }, (_, i) => (
            <MiniMonth
              key={i}
              year={y}
              month={i + 1}
              today={today}
              counts={counts}
              firstWeekday={firstWeekday}
              onPress={() => {
                setCursor(today.startsWith(`${y}-${pad2(i + 1)}`) ? today : `${y}-${pad2(i + 1)}-01`);
                setHorizon("month");
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Backdrop />
      <HeaderActions actions={[{ icon: "gift", label: "Important dates", onPress: () => router.push("/dates") }]} />
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[readable, padding]}
        ListHeaderComponent={header}
        renderItem={({ item: row }) => {
          if (row.type === "slot") return <SlotRow row={row} />;
          if (row.type === "item") return <ItemRow item={row.item} today={today} showDay={row.showDay} />;
          if (row.type === "note") return <Text className="px-margin pt-stack text-[15px] leading-[21px] text-muted-foreground">{row.text}</Text>;
          return (
            <View className="min-h-[44px] flex-row items-end px-margin pb-inline pt-inset">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${fmtDay(row.day, { weekday: "long", day: "numeric", month: "long" })}`}
                onPress={() => {
                  setCursor(row.day);
                  setHorizon("day");
                }}
                className="min-h-[44px] flex-1 flex-row items-baseline gap-stack pt-item active:opacity-60"
              >
                <Text className={cn("text-[17px] font-semibold", row.day === today && "text-accent")}>{relativeDay(row.day, today) === fmtDay(row.day) ? fmtDay(row.day, { weekday: "long" }) : relativeDay(row.day, today)}</Text>
                <Text className="text-[15px] text-muted-foreground">{fmtDay(row.day, { day: "numeric", month: "short" })}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Add a plan on ${fmtDay(row.day, { weekday: "long", day: "numeric", month: "long" })}`}
                onPress={() => addPlan(row.day)}
                className="-mr-[10px] h-[44px] w-[44px] items-center justify-center rounded-full active:bg-secondary"
              >
                <Icon name="plus" size={22} color={c.accent} />
              </Pressable>
            </View>
          );
        }}
      />
      <TabActionFab action={tabAction} />
    </View>
  );
}

/** One hour of the day: what is planned in it, or an empty line to tap and plan it. */
function SlotRow({ row }: { row: Extract<Row, { type: "slot" }> }) {
  const label = hourLabel(row.hour);
  return (
    <View className="flex-row px-margin">
      <Text style={[{ width: LEADING }, tabular]} className={cn("pt-[6px] text-[13px]", row.now ? "font-bold text-accent" : "text-muted-foreground")}>
        {label}
      </Text>
      <View className="flex-1 border-t-hairline border-border pb-inline">
        {row.items.length ? (
          row.items.map((item) => <SlotItem key={item.key} item={item} />)
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={`Add a plan at ${label}`} onPress={() => addPlan(row.day, row.hour)} className="min-h-[48px] active:bg-secondary" />
        )}
      </View>
    </View>
  );
}

function SlotItem({ item }: { item: DayItem }) {
  if (item.kind === "date") return null;
  const done = item.kind === "plan" ? item.done : item.task.done;
  const title = item.kind === "plan" ? item.plan.title : item.task.title;
  const detail = item.kind === "plan" ? `${fmtTime(item.plan.start)} to ${fmtTime(item.plan.end)}${item.plan.location ? `, ${item.plan.location}` : ""}` : `Task due ${fmtTime(item.task.dueTime ?? "09:00")}`;
  const toggle = () => (item.kind === "plan" ? planner.togglePlanDone(item.plan.id, item.day) : planner.toggleTask(item.task.id));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}`}
      onPress={() => openItem(item)}
      className="mt-inline min-h-[52px] flex-row items-center rounded-control border border-white/70 bg-white/55 pl-item active:opacity-80 dark:border-white/15 dark:bg-white/[0.07]"
    >
      <View className="flex-1 py-stack">
        <Text className={cn("text-[17px] leading-[22px]", done && "text-muted-foreground")} style={done ? { textDecorationLine: "line-through" } : undefined}>
          {title}
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">{detail}</Text>
      </View>
      <CheckCircle checked={done} onToggle={toggle} label={`${title}, done`} />
    </Pressable>
  );
}

interface MonthProps {
  year: number;
  month: number;
  today: string;
  counts: Record<string, number>;
  firstWeekday: number;
}

function monthCells(year: number, month: number, firstWeekday: number): (string | null)[] {
  const first = `${year}-${pad2(month)}-01`;
  const lead = (weekdayOf(first) - firstWeekday + 7) % 7;
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= daysInMonth(year, month); d++) cells.push(`${year}-${pad2(month)}-${pad2(d)}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}

function MonthView({ year, month, selected, today, counts, firstWeekday, onSelect }: MonthProps & { selected: string; onSelect: (day: string) => void }) {
  const cells = monthCells(year, month, firstWeekday);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  return (
    <View className="mt-stack">
      <View className="flex-row">
        {Array.from({ length: 7 }, (_, i) => (
          <Text key={i} className="flex-1 pb-inline text-center text-[13px] text-muted-foreground">
            {new Date(2026, 1, 1 + ((firstWeekday + i) % 7)).toLocaleDateString(undefined, { weekday: "narrow" })}
          </Text>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} className="flex-row">
          {week.map((day, i) => {
            if (!day) return <View key={i} className="h-[48px] flex-1" />;
            const isSelected = day === selected;
            const isToday = day === today;
            const count = counts[day] ?? 0;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${fmtDay(day, { weekday: "long", day: "numeric", month: "long" })}${count ? `, ${count} planned` : ""}`}
                onPress={() => {
                  tick();
                  onSelect(day);
                }}
                className="h-[48px] flex-1 items-center justify-center"
              >
                <View className={cn("h-[36px] w-[36px] items-center justify-center rounded-full", isSelected && "bg-accent")}>
                  <Text
                    style={tabular}
                    className={cn("text-[17px]", isSelected ? "font-semibold text-accent-foreground" : isToday ? "font-bold text-accent" : "text-foreground")}
                  >
                    {parts(day).d}
                  </Text>
                </View>
                <View className={cn("h-[4px] w-[4px] rounded-full", count && !isSelected ? "bg-muted-foreground" : "bg-transparent")} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** A month at a glance for the year view: one square per day, filled where something is planned. */
function MiniMonth({ year, month, today, counts, firstWeekday, onPress }: MonthProps & { onPress: () => void }) {
  const cells = monthCells(year, month, firstWeekday);
  const prefix = `${year}-${pad2(month)}`;
  const planned = cells.filter((day) => day && counts[day]).length;
  const name = new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: "long" });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} ${year}, ${planned} days with plans`}
      onPress={onPress}
      style={{ width: "31%" }}
      className="rounded-control py-stack active:bg-secondary"
    >
      <Text className={cn("mb-inline text-[15px] font-semibold", today.startsWith(prefix) && "text-accent")}>{name.slice(0, 3)}</Text>
      <View className="flex-row flex-wrap">
        {cells.map((day, i) => (
          <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 1.5 }}>
            {day ? <View className={cn("flex-1 rounded-[3px]", counts[day] ? "bg-accent" : "bg-secondary", day === today && "border border-foreground")} /> : null}
          </View>
        ))}
      </View>
    </Pressable>
  );
}
