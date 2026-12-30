"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { visitChoice } from "@/lib/visit-count";
import { count, keptStep } from "./count";

// Arbor Planner's GA4 events (docs/arbor-year.md §11.5): where someone got to
// and what they tapped. Never any of their writing: every parameter is one of
// the fixed values typed here.

export type Output = "pdf" | "booklet" | "page19" | "calendar" | "share" | "book_file" | "lock_screen" | "account";

type PlannerEvent =
  | { name: "planner_start"; params: { resumed: boolean } }
  | { name: "planner_step"; params: { step: string } }
  | { name: "planner_chapter"; params: { chapter: string } }
  | { name: "planner_sealed" }
  | { name: "planner_output"; params: { output: Output } };

export function track(e: PlannerEvent): void {
  // Arbor's own count takes what they kept from here. The other steps it counts once a book, where they happen.
  if (e.name === "planner_output") count(keptStep(e.params.output));
  // Only once they've said yes to being counted.
  if (visitChoice() !== "yes") return;
  try {
    sendGAEvent("event", e.name, "params" in e ? e.params : {});
  } catch {
    // Analytics never gets in the way.
  }
}
