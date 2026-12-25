"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { visitChoice } from "@/lib/visit-count";

// Arbor Year's GA4 events (docs/arbor-year.md §6). Only where someone got to
// and what they tapped: never a score, a seed, a word, an intention or the
// result. Every parameter here is one of the fixed values typed below.

export type YearStep =
  | "landing"
  | "scores"
  | "tree"
  | "seeds"
  | "vision"
  | "board"
  | "intention"
  | "seasons"
  | "result";

type YearEvent =
  | { name: "year_start"; params?: { resumed: boolean } }
  | { name: "year_step"; params: { step: YearStep; step_number: number } }
  | { name: "year_skip"; params: { step: YearStep } }
  | { name: "year_leave"; params: { step: YearStep } }
  | { name: "year_share"; params: { format: "portrait" | "square" | "board"; method: "share" | "download" } }
  | { name: "year_print" }
  | { name: "year_save"; params: { stage: "tap" | "signin" | "consent" | "saved" | "failed" } }
  | { name: "year_app_card"; params: { app: string; action: "open" | "early_access" } }
  | { name: "year_offer" };

export function track(event: YearEvent): void {
  // Only once they've said yes to being counted.
  if (visitChoice() !== "yes") return;
  try {
    sendGAEvent("event", event.name, "params" in event && event.params ? event.params : {});
  } catch {
    // Analytics never gets in the way.
  }
}

const STEP_NUMBERS: Record<YearStep, number> = {
  landing: 0,
  scores: 1,
  tree: 1,
  seeds: 2,
  vision: 3,
  board: 3,
  intention: 4,
  seasons: 5,
  result: 6,
};

export function trackStep(step: YearStep): void {
  track({ name: "year_step", params: { step, step_number: STEP_NUMBERS[step] } });
}
