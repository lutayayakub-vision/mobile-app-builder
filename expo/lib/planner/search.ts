import { nextAnniversary } from "./importantDates";
import { nextOccurrence } from "./recurrence";
import type { CategoryId, ImportantDate, Note, Plan, PlannerData, Task } from "./types";

export type SearchWhen = "any" | "upcoming" | "past";

export type SearchResult =
  | { kind: "plan"; key: string; day: string; plan: Plan }
  | { kind: "task"; key: string; day: string | null; task: Task }
  | { kind: "note"; key: string; day: null; note: Note }
  | { kind: "date"; key: string; day: string; date: ImportantDate };

const has = (text: string, q: string) => text.toLowerCase().includes(q);

/** Plans, tasks, notes and important dates that match the words, the category and the time filter. */
export function search(data: PlannerData, filter: { q: string; category: CategoryId | null; when: SearchWhen; today: string }): SearchResult[] {
  const q = filter.q.trim().toLowerCase();
  const { category, when, today } = filter;
  const inWindow = (day: string | null) => when === "any" || (day != null && (when === "upcoming" ? day >= today : day < today));
  const out: SearchResult[] = [];

  for (const plan of data.plans) {
    if (category && plan.category !== category) continue;
    if (q && !has(`${plan.title} ${plan.notes} ${plan.location}`, q)) continue;
    const next = nextOccurrence(plan.date, plan.repeat, today);
    const day = when === "past" ? plan.date : (next ?? plan.date);
    if (inWindow(day)) out.push({ kind: "plan", key: `plan-${plan.id}`, day, plan });
  }
  // A category belongs to plans only, so choosing one narrows the results to plans.
  if (!category) {
    for (const task of data.tasks) {
      if (q && !has(`${task.title} ${task.notes}`, q)) continue;
      if (inWindow(task.dueDate)) out.push({ kind: "task", key: `task-${task.id}`, day: task.dueDate, task });
    }
    for (const date of data.dates) {
      if (q && !has(`${date.name} ${date.notes}`, q)) continue;
      if (when !== "past") out.push({ kind: "date", key: `date-${date.id}`, day: nextAnniversary(date.month, date.day, today), date });
    }
    if (when === "any") {
      for (const note of data.notes) {
        if (q && !has(note.text, q)) continue;
        out.push({ kind: "note", key: `note-${note.id}`, day: null, note });
      }
    }
  }
  const stamp = (r: SearchResult) => r.day ?? "9999";
  return out.sort((a, b) => (when === "past" ? stamp(b).localeCompare(stamp(a)) : stamp(a).localeCompare(stamp(b))));
}
