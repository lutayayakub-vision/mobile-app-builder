import { addDays, atTime, parts } from "./dates";
import { anniversaryIn, yearsOnNext } from "./importantDates";
import { PRIORITY_RANK } from "./labels";
import { nextOccurrence, occurrencesBetween, occursOn } from "./recurrence";
import type { ImportantDate, Plan, PlannerData, Task } from "./types";

export type DayItem =
  | { kind: "plan"; key: string; day: string; plan: Plan; done: boolean }
  | { kind: "task"; key: string; day: string; task: Task }
  | { kind: "date"; key: string; day: string; date: ImportantDate; years: number | null };

const order = (item: DayItem) => (item.kind === "date" ? "00:00a" : item.kind === "plan" ? `${item.plan.start}b` : `${item.task.dueTime ?? "23:59"}c`);

function dateItem(date: ImportantDate, day: string): DayItem {
  const years = date.year != null ? parts(day).y - date.year : null;
  return { kind: "date", key: `date-${date.id}-${day}`, day, date, years: years != null && years > 0 ? years : null };
}

/** Everything that falls on one day: important dates first, then plans and due tasks by time. */
export function itemsForDay(data: PlannerData, day: string): DayItem[] {
  const items: DayItem[] = [];
  const { y } = parts(day);
  for (const date of data.dates) if (anniversaryIn(date, y) === day) items.push(dateItem(date, day));
  for (const plan of data.plans) {
    if (occursOn(plan.date, plan.repeat, day)) items.push({ kind: "plan", key: `plan-${plan.id}-${day}`, day, plan, done: plan.doneOn.includes(day) });
  }
  for (const task of data.tasks) if (task.dueDate === day) items.push({ kind: "task", key: `task-${task.id}`, day, task });
  return items.sort((a, b) => order(a).localeCompare(order(b)));
}

/** Days from `from` to `to` that have anything on them, with a count. */
export function countsBetween(data: PlannerData, from: string, to: string): Record<string, number> {
  const counts: Record<string, number> = {};
  const bump = (day: string) => {
    if (day >= from && day <= to) counts[day] = (counts[day] ?? 0) + 1;
  };
  for (const plan of data.plans) for (const day of occurrencesBetween(plan.date, plan.repeat, from, to)) bump(day);
  for (const task of data.tasks) if (task.dueDate && !task.done) bump(task.dueDate);
  for (let y = parts(from).y; y <= parts(to).y; y++) for (const date of data.dates) bump(anniversaryIn(date, y));
  return counts;
}

/** Plans still to come after `today`, soonest first: each plan once, on its next day. */
export function upcomingPlans(data: PlannerData, today: string, days: number, limit: number): DayItem[] {
  const to = addDays(today, days);
  const items: DayItem[] = [];
  for (const plan of data.plans) {
    let day = nextOccurrence(plan.date, plan.repeat, addDays(today, 1), days + 1);
    while (day && day <= to && plan.doneOn.includes(day)) day = nextOccurrence(plan.date, plan.repeat, addDays(day, 1), days + 1);
    if (day && day <= to) items.push({ kind: "plan", key: `plan-${plan.id}-${day}`, day, plan, done: false });
  }
  return items.sort((a, b) => `${a.day}${order(a)}`.localeCompare(`${b.day}${order(b)}`)).slice(0, limit);
}

/** Important dates coming up within `days`, soonest first. */
export function upcomingDates(data: PlannerData, today: string, days: number): DayItem[] {
  const to = addDays(today, days);
  const items: DayItem[] = [];
  for (const date of data.dates) {
    for (const y of [parts(today).y, parts(today).y + 1]) {
      const day = anniversaryIn(date, y);
      if (day >= today && day <= to) {
        items.push({ kind: "date", key: `date-${date.id}-${day}`, day, date, years: yearsOnNext(date, today) });
        break;
      }
    }
  }
  return items.sort((a, b) => a.day.localeCompare(b.day));
}

export function isOverdue(task: Task, now: Date): boolean {
  if (task.done || !task.dueDate) return false;
  const due = task.dueTime ? atTime(task.dueDate, task.dueTime) : atTime(addDays(task.dueDate, 1), "00:00");
  return due.getTime() <= now.getTime();
}

export type TaskSort = "priority" | "deadline";

const dueStamp = (t: Task) => (t.dueDate ? `${t.dueDate}T${t.dueTime ?? "23:59"}` : "9999");

export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  return [...tasks].sort((a, b) => {
    const byDue = dueStamp(a).localeCompare(dueStamp(b));
    const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    return (sort === "priority" ? byPriority || byDue : byDue || byPriority) || a.createdAt - b.createdAt;
  });
}

export function groupTasks(tasks: Task[], sort: TaskSort, now: Date) {
  const overdue = sortTasks(tasks.filter((t) => isOverdue(t, now)), sort);
  const pending = sortTasks(tasks.filter((t) => !t.done && !isOverdue(t, now)), sort);
  const completed = tasks.filter((t) => t.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));
  return { overdue, pending, completed };
}
