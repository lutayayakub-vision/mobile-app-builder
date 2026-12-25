import { addDays, atTime, dayKey, fmtTime } from "./dates";
import { nextAnniversary } from "./importantDates";
import { dateKindOf } from "./labels";
import { occurrencesBetween } from "./recurrence";
import type { PlannerData } from "./types";

export interface Reminder {
  id: string;
  kind: "plan" | "task" | "date";
  title: string;
  body: string;
  at: Date;
  target: string;
}

const PLAN_HORIZON_DAYS = 60;
const PER_PLAN = 3;

/** Every reminder still ahead of `now`, soonest first, capped so the phone's limit on pending notifications holds. */
export function buildReminders(data: PlannerData, now: Date, limit = 30): Reminder[] {
  const today = dayKey(now);
  const out: Reminder[] = [];
  const ahead = (at: Date) => at.getTime() > now.getTime();

  for (const plan of data.plans) {
    if (plan.reminder == null) continue;
    let count = 0;
    for (const day of occurrencesBetween(plan.date, plan.repeat, today, addDays(today, PLAN_HORIZON_DAYS))) {
      if (count >= PER_PLAN) break;
      if (plan.doneOn.includes(day)) continue;
      const at = new Date(atTime(day, plan.start).getTime() - plan.reminder * 60_000);
      if (!ahead(at)) continue;
      const where = plan.location ? `, ${plan.location}` : "";
      out.push({
        id: `plan-${plan.id}-${day}`,
        kind: "plan",
        title: plan.title,
        body: plan.reminder === 0 ? `Starting now${where}` : `Starts at ${fmtTime(plan.start)}${where}`,
        at,
        target: plan.id,
      });
      count++;
    }
  }

  for (const task of data.tasks) {
    if (task.done || !task.dueDate) continue;
    const at = atTime(task.dueDate, task.dueTime ?? "09:00");
    if (ahead(at)) out.push({ id: `task-${task.id}`, kind: "task", title: task.title, body: task.dueTime ? "Due now" : "Due today", at, target: task.id });
  }

  for (const date of data.dates) {
    const day = nextAnniversary(date.month, date.day, today);
    const kind = dateKindOf(date.kind).label.toLowerCase();
    for (const before of date.remind) {
      const at = atTime(addDays(day, -before), "09:00");
      if (!ahead(at)) continue;
      const when = before === 0 ? "today" : before === 1 ? "tomorrow" : before === 7 ? "in one week" : `in ${before} days`;
      out.push({ id: `date-${date.id}-${before}`, kind: "date", title: date.name, body: `${kind[0].toUpperCase()}${kind.slice(1)} ${when}`, at, target: date.id });
    }
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, limit);
}
