import { describe, expect, test } from "bun:test";

import { groupTasks, isOverdue, itemsForDay } from "./agenda";
import { nextAnniversary } from "./importantDates";
import { dayPromptCloses, planPrompt } from "./prompts";
import { occurrencesBetween, occursOn } from "./recurrence";
import { buildReminders } from "./reminders";
import { search } from "./search";
import { defaultSettings, emptyData, type Plan, type Task } from "./types";

const plan = (over: Partial<Plan>): Plan => ({
  id: "p1", title: "Class", notes: "", date: "2026-12-25", start: "09:00", end: "10:00", reminder: 10,
  category: "study", priority: "medium", repeat: null, location: "", doneOn: [], createdAt: 1, ...over,
});
const task = (over: Partial<Task>): Task => ({
  id: "t1", title: "Pay rent", notes: "", dueDate: null, dueTime: null, priority: "medium", done: false, doneAt: null, createdAt: 1, ...over,
});

describe("repeating plans", () => {
  test("a one-time plan happens only on its day", () => {
    expect(occursOn("2026-12-25", null, "2026-12-25")).toBe(true);
    expect(occursOn("2026-12-25", null, "2026-12-26")).toBe(false);
  });
  test("daily, weekly, monthly and yearly", () => {
    expect(occurrencesBetween("2026-12-25", { unit: "day", every: 1 }, "2026-12-25", "2026-12-28")).toHaveLength(4);
    expect(occurrencesBetween("2026-12-25", { unit: "week", every: 1 }, "2026-12-25", "2027-01-15")).toEqual(["2026-12-25", "2027-01-01", "2027-01-08", "2027-01-15"]);
    expect(occursOn("2026-12-25", { unit: "month", every: 1 }, "2027-01-25")).toBe(true);
    expect(occursOn("2026-12-25", { unit: "year", every: 1 }, "2027-12-25")).toBe(true);
    expect(occursOn("2026-12-25", { unit: "year", every: 1 }, "2027-11-25")).toBe(false);
  });
  test("custom: every 2 weeks", () => {
    expect(occursOn("2026-12-25", { unit: "week", every: 2 }, "2027-01-01")).toBe(false);
    expect(occursOn("2026-12-25", { unit: "week", every: 2 }, "2027-01-08")).toBe(true);
  });
  test("the 31st falls on the last day of shorter months", () => {
    expect(occursOn("2027-01-31", { unit: "month", every: 1 }, "2027-02-28")).toBe(true);
  });
  test("nothing happens before the first date", () => {
    expect(occursOn("2026-12-25", { unit: "day", every: 1 }, "2026-12-24")).toBe(false);
  });
});

describe("daily prompts", () => {
  const afternoon = new Date(2026, 11, 25, 14, 0);
  test("defaults are 6:00 PM and midnight", () => {
    expect(defaultSettings.evening).toEqual({ enabled: true, hour: 18, minute: 0 });
    expect(defaultSettings.night).toEqual({ enabled: true, hour: 0, minute: 0 });
  });
  test("midnight asks about the day that is ending", () => {
    expect(dayPromptCloses(new Date(2026, 11, 26, 0, 0))).toBe("2026-12-25");
    expect(dayPromptCloses(new Date(2026, 11, 25, 18, 0))).toBe("2026-12-25");
  });
  test("with nothing recorded, both prompts repeat every day", () => {
    const options = { smart: true, lastRecordedDay: null, now: afternoon };
    expect(planPrompt("evening", defaultSettings.evening, options)).toEqual([{ id: "evening", at: { daily: { hour: 18, minute: 0 } } }]);
    expect(planPrompt("night", defaultSettings.night, options)).toEqual([{ id: "night", at: { daily: { hour: 0, minute: 0 } } }]);
  });
  test("after recording today, today's 6 PM and midnight prompts are skipped", () => {
    const options = { smart: true, lastRecordedDay: "2026-12-25", now: afternoon };
    const evening = planPrompt("evening", defaultSettings.evening, options);
    const night = planPrompt("night", defaultSettings.night, options);
    expect((evening[0].at as Date).getTime()).toBe(new Date(2026, 11, 26, 18, 0).getTime());
    expect((night[0].at as Date).getTime()).toBe(new Date(2026, 11, 27, 0, 0).getTime());
    expect(evening.length).toBeGreaterThanOrEqual(7);
  });
  test("yesterday's entry does not silence today", () => {
    const options = { smart: true, lastRecordedDay: "2026-12-24", now: afternoon };
    expect(planPrompt("evening", defaultSettings.evening, options)[0].at).toEqual({ daily: { hour: 18, minute: 0 } });
  });
  test("smart prompts off: always sent; prompt off: never sent", () => {
    expect(planPrompt("evening", defaultSettings.evening, { smart: false, lastRecordedDay: "2026-12-25", now: afternoon })).toHaveLength(1);
    expect(planPrompt("evening", { ...defaultSettings.evening, enabled: false }, { smart: true, lastRecordedDay: null, now: afternoon })).toEqual([]);
  });
});

describe("important dates", () => {
  test("come round every year", () => {
    expect(nextAnniversary(3, 14, "2026-12-25")).toBe("2027-03-14");
    expect(nextAnniversary(12, 25, "2026-12-25")).toBe("2026-12-25");
    expect(nextAnniversary(2, 29, "2027-01-01")).toBe("2027-02-28");
  });
  test("remind one day, three days and one week before, and on the day", () => {
    const data = emptyData();
    data.dates.push({ id: "d1", name: "Amina", kind: "birthday", month: 1, day: 10, year: 1990, remind: [0, 1, 3, 7], notes: "", createdAt: 1 });
    const days = buildReminders(data, new Date(2026, 11, 25, 12, 0)).map((r) => `${r.at.getMonth() + 1}/${r.at.getDate()}`);
    expect(days).toEqual(["1/3", "1/7", "1/9", "1/10"]);
  });
  test("show up on their day with the years counted", () => {
    const data = emptyData();
    data.dates.push({ id: "d1", name: "Amina", kind: "birthday", month: 1, day: 10, year: 1990, remind: [], notes: "", createdAt: 1 });
    const [item] = itemsForDay(data, "2027-01-10");
    expect(item.kind === "date" && item.years).toBe(37);
  });
});

describe("reminders and tasks", () => {
  test("a plan reminds the chosen minutes before it starts, and not once done", () => {
    const data = emptyData();
    data.plans.push(plan({ date: "2026-12-26", reminder: 30 }));
    const now = new Date(2026, 11, 25, 12, 0);
    expect(buildReminders(data, now)[0].at.getTime()).toBe(new Date(2026, 11, 26, 8, 30).getTime());
    data.plans[0].doneOn = ["2026-12-26"];
    expect(buildReminders(data, now)).toHaveLength(0);
  });
  test("overdue, pending and completed tasks are kept apart", () => {
    const now = new Date(2026, 11, 25, 12, 0);
    const tasks = [
      task({ id: "a", dueDate: "2026-12-24" }),
      task({ id: "b", dueDate: "2026-12-25", dueTime: "18:00", priority: "low" }),
      task({ id: "c", priority: "high" }),
      task({ id: "d", done: true, doneAt: 5 }),
    ];
    expect(isOverdue(tasks[0], now)).toBe(true);
    const byPriority = groupTasks(tasks, "priority", now);
    expect(byPriority.overdue.map((t) => t.id)).toEqual(["a"]);
    expect(byPriority.pending.map((t) => t.id)).toEqual(["c", "b"]);
    expect(byPriority.completed.map((t) => t.id)).toEqual(["d"]);
    expect(groupTasks(tasks, "deadline", now).pending.map((t) => t.id)).toEqual(["b", "c"]);
  });
  test("search finds plans and notes, by words, category and date", () => {
    const data = emptyData();
    data.plans.push(plan({ id: "old", title: "Dentist", date: "2024-03-01", category: "health" }), plan({ id: "new", title: "Dentist check", date: "2027-02-01", category: "health" }));
    data.notes.push({ id: "n", text: "Ask the dentist about braces", createdAt: 1, updatedAt: 1 });
    const today = "2026-12-25";
    expect(search(data, { q: "dentist", category: null, when: "any", today })).toHaveLength(3);
    expect(search(data, { q: "dentist", category: "health", when: "past", today }).map((r) => r.key)).toEqual(["plan-old"]);
    expect(search(data, { q: "", category: null, when: "upcoming", today }).map((r) => r.key)).toEqual(["plan-new"]);
  });
});
