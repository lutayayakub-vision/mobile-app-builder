import { router, useRootNavigationState } from "expo-router";
import { useEffect, useMemo, useRef } from "react";

import { useNow } from "@/components/native";
import { NotificationPrimer } from "@/components/os/NotificationPrimer";
import { defineNotifications, type Planned } from "@/lib/os/notifications";

import { planPrompt, PROMPT_TEXT } from "./prompts";
import { buildReminders } from "./reminders";
import { usePlanner, usePlannerLoaded } from "./store";

type Kind = "prompt" | "plan" | "task" | "date";

export const notifications = defineNotifications<Kind>({
  prompt: { label: "Daily planning prompts" },
  plan: { label: "Plan reminders", interruption: "timeSensitive", hiddenPreview: "Plan reminder" },
  task: { label: "Task reminders", hiddenPreview: "Task reminder" },
  date: { label: "Birthdays and important dates", hiddenPreview: "Important date" },
});

/** Keeps the phone's pending notifications equal to what the planner holds, and opens the right screen on a tap. */
function Sync() {
  const data = usePlanner();
  const now = useNow("hour");
  const ready = useRootNavigationState()?.key != null;
  const waiting = useRef<string[]>([]);

  const list = useMemo<Planned<Kind>[]>(() => {
    const { settings, activity } = data;
    const options = { smart: settings.smartPrompts, lastRecordedDay: activity.lastRecordedDay, now };
    const prompts = (["evening", "night"] as const).flatMap((id) =>
      planPrompt(id, settings[id], options).map((entry) => ({ id: entry.id, kind: "prompt" as const, at: entry.at, ...PROMPT_TEXT[id] })),
    );
    const reminders = buildReminders(data, now).map((r) => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, at: r.at, data: { target: r.target } }));
    return [...prompts, ...reminders];
  }, [data, now]);
  notifications.useSchedule(list);

  const open = (href: string) => {
    if (ready) router.push(href as never);
    else waiting.current.push(href);
  };
  useEffect(() => {
    if (ready) for (const href of waiting.current.splice(0)) router.push(href as never);
  }, [ready]);

  notifications.useAction("prompt", () => open("/quick"));
  notifications.useAction("plan", (e) => open(`/add?type=plan&id=${String(e.data.target ?? "")}`));
  notifications.useAction("task", (e) => open(`/add?type=task&id=${String(e.data.target ?? "")}`));
  notifications.useAction("date", () => open("/dates"));

  const hasSomething = data.plans.length + data.tasks.length + data.notes.length + data.dates.length > 0;
  return (
    <NotificationPrimer
      when={hasSomething}
      symbol="bell.badge"
      title="Reminders for your plans"
      body="Plannora can remind you before a plan starts and ahead of birthdays, and nudge you in the evening on days you haven't planned yet."
    />
  );
}

export function ReminderSync() {
  // Before saved data is read the list would be empty, which would cancel every pending reminder.
  return usePlannerLoaded() ? <Sync /> : null;
}
