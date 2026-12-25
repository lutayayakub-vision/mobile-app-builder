import type { CategoryId, DateKind, Priority, RepeatUnit } from "./types";

export const CATEGORIES: { id: CategoryId; label: string; icon: string }[] = [
  { id: "personal", label: "Personal", icon: "person" },
  { id: "work", label: "Work", icon: "briefcase" },
  { id: "study", label: "Study", icon: "graduationcap" },
  { id: "health", label: "Health", icon: "heart" },
  { id: "family", label: "Family", icon: "house" },
  { id: "social", label: "Social", icon: "person.2" },
  { id: "errands", label: "Errands", icon: "cart" },
];

export const categoryOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

export const DATE_KINDS: { id: DateKind; label: string; icon: string }[] = [
  { id: "birthday", label: "Birthday", icon: "birthday.cake" },
  { id: "anniversary", label: "Anniversary", icon: "heart" },
  { id: "graduation", label: "Graduation", icon: "graduationcap" },
  { id: "occasion", label: "Occasion", icon: "gift" },
  { id: "milestone", label: "Milestone", icon: "flag" },
  { id: "other", label: "Other", icon: "star" },
];

export const dateKindOf = (id: DateKind) => DATE_KINDS.find((k) => k.id === id) ?? DATE_KINDS[5];

export const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export const REMINDER_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: "None" },
  { value: 0, label: "At start" },
  { value: 10, label: "10 min before" },
  { value: 30, label: "30 min before" },
  { value: 60, label: "1 hour before" },
  { value: 1440, label: "1 day before" },
];

export const DATE_REMIND_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "On the day" },
  { value: 1, label: "One day before" },
  { value: 3, label: "Three days before" },
  { value: 7, label: "One week before" },
];

export const REPEAT_UNITS: { value: RepeatUnit; label: string }[] = [
  { value: "day", label: "Days" },
  { value: "week", label: "Weeks" },
  { value: "month", label: "Months" },
  { value: "year", label: "Years" },
];
