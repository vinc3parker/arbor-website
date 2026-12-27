"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { visitChoice } from "@/lib/visit-count";

// Arbor Planner's GA4 events (docs/arbor-year.md §11.5): where someone got to
// and what they tapped. Never any of their writing: every parameter is one of
// the fixed values typed here.

export type Output = "pdf" | "booklet" | "page19" | "calendar" | "share" | "book_file" | "lock_screen";

type PlannerEvent =
  | { name: "planner_start"; params: { resumed: boolean } }
  | { name: "planner_step"; params: { step: string } }
  | { name: "planner_chapter"; params: { chapter: string } }
  | { name: "planner_sealed" }
  | { name: "planner_output"; params: { output: Output } };

export function track(e: PlannerEvent): void {
  // Only once they've said yes to being counted.
  if (visitChoice() !== "yes") return;
  try {
    sendGAEvent("event", e.name, "params" in e ? e.params : {});
  } catch {
    // Analytics never gets in the way.
  }
}
