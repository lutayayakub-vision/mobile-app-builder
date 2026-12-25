export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Local day key, "2026-12-25". */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parts(key: string): { y: number; m: number; d: number } {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m, d };
}

/** Local midnight of a day key. */
export function parseDay(key: string): Date {
  const { y, m, d } = parts(key);
  return new Date(y, m - 1, d);
}

/** Days since the epoch, free of time zones and daylight saving. */
export function dayNumber(key: string): number {
  const { y, m, d } = parts(key);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function keyOfDayNumber(n: number): string {
  const d = new Date(n * 86_400_000);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

export function addDays(key: string, n: number): string {
  return keyOfDayNumber(dayNumber(key) + n);
}

export function diffDays(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function weekdayOf(key: string): number {
  return (((dayNumber(key) + 4) % 7) + 7) % 7; // 1970-01-01 was a Thursday
}

export function startOfWeek(key: string, firstWeekday: number): string {
  return addDays(key, -((weekdayOf(key) - firstWeekday + 7) % 7));
}

export function toHM(d: Date): string {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function minutesOf(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
}

export function hmOfMinutes(total: number): string {
  const t = ((total % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(t / 60))}:${pad2(t % 60)}`;
}

/** The local moment of `hm` on a day. */
export function atTime(key: string, hm: string): Date {
  const { y, m, d } = parts(key);
  const [h, min] = hm.split(":").map(Number);
  return new Date(y, m - 1, d, h, min, 0, 0);
}

export function fmtTime(hm: string): string {
  return atTime("2026-01-01", hm).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function fmtDay(key: string, options: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" }): string {
  return parseDay(key).toLocaleDateString(undefined, options);
}

/** "Today", "Tomorrow", "Yesterday", a weekday within the coming week, otherwise a date. */
export function relativeDay(key: string, today: string): string {
  const diff = diffDays(today, key);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return fmtDay(key, { weekday: "long" });
  const sameYear = parts(key).y === parts(today).y;
  return fmtDay(key, sameYear ? { weekday: "short", month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export const isoYear = (key: string) => parts(key).y;
