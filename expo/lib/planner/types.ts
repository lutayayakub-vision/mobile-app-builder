export type Priority = "low" | "medium" | "high";
export type CategoryId = "personal" | "work" | "study" | "health" | "family" | "social" | "errands";
export type RepeatUnit = "day" | "week" | "month" | "year";

/** Every `every` units from the plan's first date. `null` on a plan means it happens once. */
export interface Repeat {
  unit: RepeatUnit;
  every: number;
}

export interface Plan {
  id: string;
  title: string;
  notes: string;
  /** Day of the first occurrence, "2026-12-25". */
  date: string;
  /** "HH:mm", 24-hour. */
  start: string;
  end: string;
  /** Minutes before the start; null for no reminder. */
  reminder: number | null;
  category: CategoryId;
  priority: Priority;
  repeat: Repeat | null;
  location: string;
  /** Days whose occurrence is marked done. */
  doneOn: string[];
  createdAt: number;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  dueDate: string | null;
  dueTime: string | null;
  priority: Priority;
  done: boolean;
  doneAt: number | null;
  createdAt: number;
}

export interface Note {
  id: string;
  text: string;
  createdAt: number;
  updatedAt: number;
}

export type DateKind = "birthday" | "anniversary" | "graduation" | "occasion" | "milestone" | "other";

export interface ImportantDate {
  id: string;
  name: string;
  kind: DateKind;
  /** 1 to 12. */
  month: number;
  day: number;
  /** The year it first happened, when known. */
  year: number | null;
  /** Days before the date to remind on; 0 is the day itself. */
  remind: number[];
  notes: string;
  createdAt: number;
}

export interface PromptSetting {
  enabled: boolean;
  hour: number;
  minute: number;
}

export interface Settings {
  name: string;
  evening: PromptSetting;
  night: PromptSetting;
  /** Skip a day's prompts once something was recorded that day. */
  smartPrompts: boolean;
  defaultReminder: number | null;
  defaultDateRemind: number[];
}

export interface PlannerData {
  version: 1;
  plans: Plan[];
  tasks: Task[];
  notes: Note[];
  dates: ImportantDate[];
  settings: Settings;
  activity: { lastRecordedDay: string | null };
}

export const defaultSettings: Settings = {
  name: "",
  evening: { enabled: true, hour: 18, minute: 0 },
  night: { enabled: true, hour: 0, minute: 0 },
  smartPrompts: true,
  defaultReminder: 10,
  defaultDateRemind: [0, 1],
};

export function emptyData(): PlannerData {
  return {
    version: 1,
    plans: [],
    tasks: [],
    notes: [],
    dates: [],
    settings: defaultSettings,
    activity: { lastRecordedDay: null },
  };
}
