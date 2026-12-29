import type { Output } from "./analytics";
import type { ChapterId } from "./book";
import { visitChoice } from "../visit-count.ts";

// Arbor's own count of how far people get in the planner (arbor-core's docs/planner-counts.md): a total for each day,
// about nobody. It uses no cookies and keeps nothing in the browser. Someone who has said no to being counted isn't.

export const STEPS = [
  "looked", "started",
  "part_1", "part_2", "part_3", "part_4", "part_5", "part_6", "part_7",
  "finished",
  "kept_pdf", "kept_booklet", "kept_page19", "kept_calendar", "kept_share", "kept_book_file", "kept_lock_screen", "kept_account",
] as const;
export type Step = (typeof STEPS)[number];

export const isStep = (x: unknown): x is Step => typeof x === "string" && (STEPS as readonly string[]).includes(x);
export const partStep = (ch: ChapterId) => `part_${ch.slice(1)}` as Step;
export const keptStep = (output: Output): Step => `kept_${output}`;

export function count(step: Step): void {
  if (visitChoice() === "no") return;
  try {
    // keepalive: it still goes if they leave the page straight after.
    void fetch("/year/count", { method: "POST", body: step, keepalive: true, credentials: "omit" }).catch(() => {});
  } catch {
    // Counting never gets in the way.
  }
}
