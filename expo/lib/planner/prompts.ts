import { dayKey } from "./dates";
import type { PromptSetting } from "./types";

export interface PromptEntry {
  id: string;
  at: Date | { daily: { hour: number; minute: number } };
}

/** A prompt in the small hours (midnight) closes the day before it. */
const SMALL_HOURS = 4;
/** Days of dated prompts to plan while today's is skipped; a repeating one takes over when the app is next opened. */
const DAYS_AHEAD = 14;

function next(hour: number, minute: number, after: Date): Date {
  const d = new Date(after);
  d.setHours(hour, minute, 0, 0);
  if (d.getTime() <= after.getTime()) d.setDate(d.getDate() + 1);
  return d;
}

/** The day a prompt asks about: its own day, or the day before for a prompt just after midnight. */
export function dayPromptCloses(at: Date): string {
  if (at.getHours() >= SMALL_HOURS) return dayKey(at);
  const before = new Date(at);
  before.setDate(before.getDate() - 1);
  return dayKey(before);
}

/**
 * When a daily prompt should fire.
 *
 * Normally every day at its time. With smart prompts on, once something was recorded on the day the next prompt
 * asks about, that one prompt is skipped and the following days are planned one by one.
 */
export function planPrompt(
  id: string,
  setting: PromptSetting,
  options: { smart: boolean; lastRecordedDay: string | null; now: Date },
): PromptEntry[] {
  if (!setting.enabled) return [];
  const { hour, minute } = setting;
  const upcoming = next(hour, minute, options.now);
  const skip = options.smart && options.lastRecordedDay != null && options.lastRecordedDay === dayPromptCloses(upcoming);
  if (!skip) return [{ id, at: { daily: { hour, minute } } }];
  const entries: PromptEntry[] = [];
  for (let i = 1; i <= DAYS_AHEAD; i++) {
    const at = new Date(upcoming);
    at.setDate(at.getDate() + i);
    entries.push({ id: `${id}-${dayKey(at)}`, at });
  }
  return entries;
}

export const PROMPT_TEXT = {
  evening: {
    title: "Good evening!",
    body: "Do you have any plans for the next few hours, tomorrow, or the coming days? Take a moment to write them down.",
  },
  night: {
    title: "Before the day ends",
    body: "Is there anything you need to remember, plan, or note down? Open your planner and capture it.",
  },
} as const;
