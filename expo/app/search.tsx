import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl, useNow } from "@/components/native";
import { Icon } from "@/components/planner/Icon";
import { ItemRow, LEADING, RowSeparator } from "@/components/planner/ItemRow";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import type { DayItem } from "@/lib/planner/agenda";
import { dayKey, isoYear } from "@/lib/planner/dates";
import { CATEGORIES } from "@/lib/planner/labels";
import { search, type SearchResult, type SearchWhen } from "@/lib/planner/search";
import { usePlanner } from "@/lib/planner/store";
import type { CategoryId } from "@/lib/planner/types";
import { Backdrop } from "@/components/planner/Backdrop";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

function toItem(result: Exclude<SearchResult, { kind: "note" }>, today: string): DayItem {
  if (result.kind === "plan") return { kind: "plan", key: result.key, day: result.day, plan: result.plan, done: result.plan.doneOn.includes(result.day) };
  if (result.kind === "task") return { kind: "task", key: result.key, day: result.day ?? today, task: result.task };
  const years = result.date.year != null ? isoYear(result.day) - result.date.year : null;
  return { kind: "date", key: result.key, day: result.day, date: result.date, years: years && years > 0 ? years : null };
}

export default function SearchScreen() {
  const data = usePlanner();
  const today = dayKey(useNow("hour"));
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [when, setWhen] = useState<SearchWhen>("any");
  const [category, setCategory] = useState<CategoryId | null>(null);

  const active = q.trim().length > 0 || when !== "any" || category != null;
  const results = useMemo(() => (active ? search(data, { q, category, when, today }) : []), [active, data, q, category, when, today]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Backdrop />
      <FlatList
        data={results}
        keyExtractor={(r) => r.key}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[readable, { paddingBottom: insets.bottom + 32 }]}
        ListHeaderComponent={
          <View className="gap-item pb-item pt-stack">
            <View className="px-margin">
              <Input
                className="text-[17px]"
                placeholder="Plans, tasks, notes, dates"
                value={q}
                onChangeText={setQ}
                autoFocus
                autoCorrect={false}
                returnKeyType="search"
                clearButtonMode="while-editing"
                accessibilityLabel="Search"
              />
            </View>
            <View className="px-margin">
              <SegmentedControl
                options={[
                  { label: "Any time", value: "any" },
                  { label: "Upcoming", value: "upcoming" },
                  { label: "Past", value: "past" },
                ]}
                value={when}
                onChange={setWhen}
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
              {[{ id: null, label: "All categories" }, ...CATEGORIES].map((cat) => {
                const selected = category === cat.id;
                return (
                  <Pressable
                    key={cat.id ?? "all"}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setCategory(cat.id as CategoryId | null)}
                    className={cn("min-h-[44px] justify-center rounded-full px-4 active:opacity-70", selected ? "bg-primary" : "bg-secondary")}
                  >
                    <Text className={cn("text-[15px]", selected ? "font-semibold text-primary-foreground" : "text-foreground")}>{cat.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item: result }) =>
          result.kind === "note" ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/note/[id]", params: { id: result.note.id } })}
              className="min-h-[60px] flex-row items-center px-margin py-stack active:bg-secondary"
            >
              <View style={{ width: LEADING }}>
                <Icon name="note.text" size={24} color={c.accent} />
              </View>
              <View className="flex-1">
                <Text numberOfLines={2} className="text-[17px] leading-[22px]">
                  {result.note.text}
                </Text>
                <Text className="text-[13px] leading-[18px] text-muted-foreground">Note</Text>
              </View>
            </Pressable>
          ) : (
            <ItemRow item={toItem(result, today)} today={today} showDay={result.day != null} />
          )
        }
        ItemSeparatorComponent={RowSeparator}
        ListEmptyComponent={
          <Text className="px-margin pt-stack text-[15px] leading-[21px] text-muted-foreground">
            {active ? "Nothing matches. Try fewer words or another filter." : "Find anything you've recorded, however long ago."}
          </Text>
        }
      />
    </KeyboardAvoidingView>
  );
}
