import { router } from "expo-router";
import { useMemo } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState, HeaderActions, useNow } from "@/components/native";
import { ItemRow, RowSeparator } from "@/components/planner/ItemRow";
import { readable } from "@/lib/layout";
import { upcomingDates } from "@/lib/planner/agenda";
import { dayKey } from "@/lib/planner/dates";
import { usePlanner, usePlannerLoaded } from "@/lib/planner/store";
import { Backdrop } from "@/components/planner/Backdrop";
import { useThemeColors } from "@/lib/theme";

const addDate = () => router.push({ pathname: "/add", params: { type: "date" } });

/** Birthdays, anniversaries and other yearly dates, the next one first. */
export default function DatesScreen() {
  const data = usePlanner();
  const loaded = usePlannerLoaded();
  const today = dayKey(useNow("hour"));
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const items = useMemo(() => upcomingDates(data, today, 366), [data, today]);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Backdrop />
      <HeaderActions actions={[{ icon: "plus", label: "Add a date", onPress: addDate }]} />
      <FlatList
        data={loaded ? items : []}
        keyExtractor={(item) => item.key}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[readable, { paddingTop: 8, paddingBottom: insets.bottom + 32, flexGrow: 1 }]}
        renderItem={({ item }) => <ItemRow item={item} today={today} showDay />}
        ItemSeparatorComponent={RowSeparator}
        ListEmptyComponent={
          loaded ? (
            <EmptyState
              title="No important dates yet"
              systemImage="gift"
              description="Add birthdays, anniversaries and milestones once. They come round every year, with reminders ahead of time."
              action={{ label: "Add a date", onPress: addDate }}
            />
          ) : undefined
        }
      />
    </View>
  );
}
