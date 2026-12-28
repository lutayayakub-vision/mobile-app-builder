import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";

import { DateField, Toggle } from "@/components/native";
import { ConfirmSheet } from "@/components/planner/ConfirmSheet";
import { Chips, Divider, Group } from "@/components/planner/form";
import { Icon } from "@/components/planner/Icon";
import { useTabScreenPadding } from "@/components/planner/screen";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { readable } from "@/lib/layout";
import { useNotificationPermission } from "@/lib/os/notifications";
import { shareBackup } from "@/lib/planner/backup";
import { dayKey } from "@/lib/planner/dates";
import { DATE_REMIND_OPTIONS, REMINDER_OPTIONS } from "@/lib/planner/labels";
import { planner, usePlanner } from "@/lib/planner/store";
import type { PromptSetting } from "@/lib/planner/types";
import { Backdrop } from "@/components/planner/Backdrop";
import { useThemeColors } from "@/lib/theme";

const timeOf = (p: PromptSetting) => new Date(2026, 0, 1, p.hour, p.minute);

function LinkRow({ icon, label, destructive, onPress }: { icon: string; label: string; destructive?: boolean; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[44px] flex-row items-center gap-item active:opacity-60">
      <Icon name={icon} size={22} color={destructive ? c.destructive : c.accent} />
      <Text className={destructive ? "flex-1 text-[17px] text-destructive" : "flex-1 text-[17px]"}>{label}</Text>
      {destructive ? null : <Icon name="chevron.right" size={18} color={c.mutedForeground} />}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { settings, plans, tasks, notes, dates } = usePlanner();
  const c = useThemeColors();
  const padding = useTabScreenPadding(true);
  const toast = useToast();
  const permission = useNotificationPermission();
  const [confirming, setConfirming] = useState(false);
  const onPhone = Platform.OS !== "web";

  const setPrompt = (id: "evening" | "night", patch: Partial<PromptSetting>) => planner.updateSettings({ [id]: { ...settings[id], ...patch } });
  const exportBackup = async () => {
    try {
      await shareBackup(planner.exportJson(), `plannora-backup-${dayKey(new Date())}.json`);
    } catch {
      toast.show({ message: "The backup could not be created. Try again." });
    }
  };
  const toggleDateRemind = (v: number) =>
    planner.updateSettings({ defaultDateRemind: settings.defaultDateRemind.includes(v) ? settings.defaultDateRemind.filter((x) => x !== v) : [...settings.defaultDateRemind, v] });

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Backdrop />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, padding, { paddingHorizontal: 16 }]}>
        <Group label="Your name" footer="Used only for the greeting on Home.">
          <TextInput
            value={settings.name}
            onChangeText={(name) => planner.updateSettings({ name })}
            placeholder="First name (optional)"
            placeholderTextColor={c.mutedForeground}
            autoCapitalize="words"
            textContentType="givenName"
            accessibilityLabel="Your name"
            style={{ fontSize: 17, color: c.foreground, minHeight: 44, outlineWidth: 0 }}
          />
        </Group>

        <Group label="Daily prompts" footer="With quiet days on, a day's prompts are skipped once you've written down a plan, task or note that day.">
          <Toggle label="Evening prompt" detail="A nudge to plan the hours and days ahead" value={settings.evening.enabled} onChange={(enabled) => setPrompt("evening", { enabled })} />
          {settings.evening.enabled ? (
            <>
              <Divider />
              <DateField label="Evening time" mode="time" value={timeOf(settings.evening)} onChange={(d) => setPrompt("evening", { hour: d.getHours(), minute: d.getMinutes() })} />
            </>
          ) : null}
          <Divider />
          <Toggle label="End of day prompt" detail="A last call before the day closes" value={settings.night.enabled} onChange={(enabled) => setPrompt("night", { enabled })} />
          {settings.night.enabled ? (
            <>
              <Divider />
              <DateField label="End of day time" mode="time" value={timeOf(settings.night)} onChange={(d) => setPrompt("night", { hour: d.getHours(), minute: d.getMinutes() })} />
            </>
          ) : null}
          <Divider />
          <Toggle label="Quiet on days I've planned" value={settings.smartPrompts} onChange={(smartPrompts) => planner.updateSettings({ smartPrompts })} />
        </Group>

        {onPhone && !permission.allowed && permission.state !== "unknown" ? (
          <Group footer="Prompts and reminders can only arrive once notifications are allowed for Plannora.">
            <LinkRow icon="bell.badge" label="Allow notifications" onPress={() => (permission.state === "denied" ? permission.openSettings() : permission.ask())} />
          </Group>
        ) : null}

        <Group label="Remind me before a plan" footer="Used for new plans. Each plan can have its own.">
          <Chips options={REMINDER_OPTIONS} isSelected={(v) => v === settings.defaultReminder} onPress={(defaultReminder) => planner.updateSettings({ defaultReminder })} />
        </Group>
        <Group label="Remind me of important dates" footer="Used for new birthdays and other dates.">
          <Chips options={DATE_REMIND_OPTIONS} isSelected={(v) => settings.defaultDateRemind.includes(v)} onPress={toggleDateRemind} />
        </Group>

        <Group>
          <LinkRow icon="gift" label="Important dates" onPress={() => router.push("/dates")} />
          <Divider />
          <LinkRow icon="magnifyingglass" label="Search everything" onPress={() => router.push("/search")} />
        </Group>

        <Group label="Your data" footer={`${plans.length} plans, ${tasks.length} tasks, ${notes.length} notes and ${dates.length} important dates are kept on this device only. No account, nothing uploaded.`}>
          <LinkRow icon="square.and.arrow.up" label="Export a backup" onPress={exportBackup} />
          <Divider />
          <LinkRow icon="trash" label="Delete all data" destructive onPress={() => setConfirming(true)} />
        </Group>

        <View className="items-center pt-pause">
          <Text className="text-[22px] font-bold" style={{ letterSpacing: -0.5 }}>
            Plannora
          </Text>
          <Text className="text-[13px] text-muted-foreground">Version 1.0.0</Text>
        </View>
      </ScrollView>
      <ConfirmSheet
        open={confirming}
        title="Delete everything?"
        message="Every plan, task, note and important date on this device will be removed, and settings go back to how they came. This can't be undone."
        confirmLabel="Delete all data"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          planner.clearAll();
          setConfirming(false);
          toast.show({ message: "All data deleted" });
        }}
      />
    </KeyboardAvoidingView>
  );
}
