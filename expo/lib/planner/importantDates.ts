import { daysInMonth, diffDays, pad2, parts } from "./dates";
import type { ImportantDate } from "./types";

/** The next day, on or after `from`, that a yearly date falls on. 29 February falls on the 28th in other years. */
export function nextAnniversary(month: number, day: number, from: string): string {
  const { y } = parts(from);
  for (const year of [y, y + 1]) {
    const key = `${year}-${pad2(month)}-${pad2(Math.min(day, daysInMonth(year, month)))}`;
    if (key >= from) return key;
  }
  return from;
}

export function daysUntil(date: Pick<ImportantDate, "month" | "day">, today: string): number {
  return diffDays(today, nextAnniversary(date.month, date.day, today));
}

/** How many years it will have been on the next occurrence, when the first year is known. */
export function yearsOnNext(date: Pick<ImportantDate, "month" | "day" | "year">, today: string): number | null {
  if (date.year == null) return null;
  const years = parts(nextAnniversary(date.month, date.day, today)).y - date.year;
  return years > 0 ? years : null;
}

/** The day a yearly date falls on within one calendar year. */
export function anniversaryIn(date: Pick<ImportantDate, "month" | "day">, year: number): string {
  return `${year}-${pad2(date.month)}-${pad2(Math.min(date.day, daysInMonth(year, date.month)))}`;
}
