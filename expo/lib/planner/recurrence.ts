import { addDays, dayNumber, daysInMonth, keyOfDayNumber, parts } from "./dates";
import type { Repeat } from "./types";

/** Whether a plan that starts on `start` and repeats as `repeat` happens on `day`. */
export function occursOn(start: string, repeat: Repeat | null, day: string): boolean {
  const diff = dayNumber(day) - dayNumber(start);
  if (diff < 0) return false;
  if (!repeat) return diff === 0;
  const every = Math.max(1, Math.floor(repeat.every));
  if (repeat.unit === "day") return diff % every === 0;
  if (repeat.unit === "week") return diff % (7 * every) === 0;
  const a = parts(start);
  const b = parts(day);
  // A date past the end of a shorter month falls on that month's last day (the 31st, 29 February).
  const expectedDay = Math.min(a.d, daysInMonth(b.y, b.m));
  if (b.d !== expectedDay) return false;
  if (repeat.unit === "month") return ((b.y - a.y) * 12 + (b.m - a.m)) % every === 0;
  return b.m === a.m && (b.y - a.y) % every === 0;
}

/** Every day from `from` to `to`, both included, on which the plan happens. */
export function occurrencesBetween(start: string, repeat: Repeat | null, from: string, to: string): string[] {
  if (!repeat) return start >= from && start <= to ? [start] : [];
  const out: string[] = [];
  const first = Math.max(dayNumber(from), dayNumber(start));
  const last = dayNumber(to);
  for (let n = first; n <= last; n++) {
    const key = keyOfDayNumber(n);
    if (occursOn(start, repeat, key)) out.push(key);
  }
  return out;
}

/** The first occurrence on or after `day`, looking up to `horizonDays` ahead. */
export function nextOccurrence(start: string, repeat: Repeat | null, day: string, horizonDays = 366 * 4): string | null {
  if (!repeat) return start >= day ? start : null;
  if (start >= day) return start;
  const found = occurrencesBetween(start, repeat, day, addDays(day, horizonDays));
  return found[0] ?? null;
}

export function describeRepeat(repeat: Repeat | null): string {
  if (!repeat) return "Once";
  const names = { day: ["Daily", "days"], week: ["Weekly", "weeks"], month: ["Monthly", "months"], year: ["Yearly", "years"] } as const;
  const [single, plural] = names[repeat.unit];
  return repeat.every <= 1 ? single : `Every ${repeat.every} ${plural}`;
}
