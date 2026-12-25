import type { SFSymbol } from "sf-symbols-typescript";

import type { TabAction } from "@/components/tab-action-shared";

export interface AppTab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: string;
  web: string;
}

/** The one list of tabs both tab layouts draw from. */
export const tabs: AppTab[] = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "calendar", title: "Calendar", sf: { default: "calendar", selected: "calendar" }, md: "calendar_today", web: "calendar_today" },
  { name: "tasks", title: "Tasks", sf: { default: "checklist", selected: "checklist" }, md: "checklist", web: "checklist" },
  { name: "notes", title: "Notes", sf: { default: "note.text", selected: "note.text" }, md: "sticky_note_2", web: "sticky_note_2" },
  { name: "settings", title: "Settings", sf: { default: "gearshape", selected: "gearshape.fill" }, md: "settings", web: "settings" },
];

export const tabAction: TabAction = { title: "Add", sf: "plus", md: "add", web: "add", href: "/add" };
