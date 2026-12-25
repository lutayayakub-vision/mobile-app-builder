import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { dayKey, newId } from "./dates";
import { defaultSettings, emptyData, type ImportantDate, type Note, type Plan, type PlannerData, type Settings, type Task } from "./types";

// Everything the person records lives in this one entry on the device; nothing leaves the phone.
const KEY = "plannora.data.v1";

let state: PlannerData = emptyData();
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  for (const notify of listeners) notify();
}
function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

function commit(next: PlannerData, recorded = false) {
  if (!loaded) return;
  state = recorded ? { ...next, activity: { lastRecordedDay: dayKey(new Date()) } } : next;
  emit();
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch((error) => console.warn("Could not save", error));
}

function restoreShape(raw: Partial<PlannerData>): PlannerData {
  const base = emptyData();
  return {
    version: 1,
    plans: raw.plans ?? base.plans,
    tasks: raw.tasks ?? base.tasks,
    notes: raw.notes ?? base.notes,
    dates: raw.dates ?? base.dates,
    settings: { ...defaultSettings, ...raw.settings },
    activity: { ...base.activity, ...raw.activity },
  };
}

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) state = restoreShape(JSON.parse(raw) as Partial<PlannerData>);
  })
  .catch((error) => console.warn("Could not read saved data", error))
  .finally(() => {
    loaded = true;
    emit();
  });

export function usePlanner(): PlannerData {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** False for the first moments after launch, while saved data is read. */
export function usePlannerLoaded(): boolean {
  return useSyncExternalStore(subscribe, () => loaded, () => loaded);
}

export type PlanInput = Omit<Plan, "id" | "createdAt" | "doneOn">;
export type TaskInput = Omit<Task, "id" | "createdAt" | "done" | "doneAt">;
export type DateInput = Omit<ImportantDate, "id" | "createdAt">;

const replace = <T extends { id: string }>(list: T[], item: T) => list.map((x) => (x.id === item.id ? item : x));

export const planner = {
  get: () => state,
  /** Puts back an earlier state, for Undo. */
  restore(previous: PlannerData) {
    commit(previous);
  },

  savePlan(input: PlanInput, id?: string): string {
    const existing = id ? state.plans.find((p) => p.id === id) : undefined;
    if (existing) {
      commit({ ...state, plans: replace(state.plans, { ...existing, ...input }) }, true);
      return existing.id;
    }
    const plan: Plan = { ...input, id: newId(), createdAt: Date.now(), doneOn: [] };
    commit({ ...state, plans: [...state.plans, plan] }, true);
    return plan.id;
  },
  togglePlanDone(id: string, day: string) {
    commit({
      ...state,
      plans: state.plans.map((p) =>
        p.id === id ? { ...p, doneOn: p.doneOn.includes(day) ? p.doneOn.filter((d) => d !== day) : [...p.doneOn, day] } : p,
      ),
    });
  },
  removePlan(id: string) {
    commit({ ...state, plans: state.plans.filter((p) => p.id !== id) });
  },

  saveTask(input: TaskInput, id?: string): string {
    const existing = id ? state.tasks.find((t) => t.id === id) : undefined;
    if (existing) {
      commit({ ...state, tasks: replace(state.tasks, { ...existing, ...input }) }, true);
      return existing.id;
    }
    const task: Task = { ...input, id: newId(), createdAt: Date.now(), done: false, doneAt: null };
    commit({ ...state, tasks: [...state.tasks, task] }, true);
    return task.id;
  },
  toggleTask(id: string) {
    commit({ ...state, tasks: state.tasks.map((t) => (t.id === id ? { ...t, done: !t.done, doneAt: t.done ? null : Date.now() } : t)) });
  },
  removeTask(id: string) {
    commit({ ...state, tasks: state.tasks.filter((t) => t.id !== id) });
  },

  /** Creates a note, or saves new text into one. */
  saveNote(text: string, id?: string): string {
    const now = Date.now();
    const existing = id ? state.notes.find((n) => n.id === id) : undefined;
    if (existing) {
      if (existing.text !== text) commit({ ...state, notes: replace(state.notes, { ...existing, text, updatedAt: now }) }, true);
      return existing.id;
    }
    const note: Note = { id: newId(), text, createdAt: now, updatedAt: now };
    commit({ ...state, notes: [note, ...state.notes] }, true);
    return note.id;
  },
  removeNote(id: string) {
    commit({ ...state, notes: state.notes.filter((n) => n.id !== id) });
  },

  saveDate(input: DateInput, id?: string): string {
    const existing = id ? state.dates.find((d) => d.id === id) : undefined;
    if (existing) {
      commit({ ...state, dates: replace(state.dates, { ...existing, ...input }) }, true);
      return existing.id;
    }
    const date: ImportantDate = { ...input, id: newId(), createdAt: Date.now() };
    commit({ ...state, dates: [...state.dates, date] }, true);
    return date.id;
  },
  removeDate(id: string) {
    commit({ ...state, dates: state.dates.filter((d) => d.id !== id) });
  },

  updateSettings(patch: Partial<Settings>) {
    commit({ ...state, settings: { ...state.settings, ...patch } });
  },

  /** Removes every plan, task, note and important date, and puts the settings back to how they came. */
  clearAll() {
    commit(emptyData());
  },

  /** The whole planner as text, for a backup file. */
  exportJson(): string {
    return JSON.stringify({ app: "Plannora", exportedAt: new Date().toISOString(), ...state }, null, 2);
  },
};
