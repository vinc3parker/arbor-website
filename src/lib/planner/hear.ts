import type { AppId } from "@/lib/brand";

// Leaving an email at the end, to hear when an app opens (docs/arbor-year.md §5.8). It carries the
// address and where it was left: nothing from the book. The only other thing the planner sends to Arbor is a step's name
// for the daily totals (count.ts), which is about nobody.

/** How the waitlist knows it came from here, and which app they were told about. "planner" when no app had a day. */
export const hearSource = (next: AppId | undefined): string => (next ? `planner:${next}` : "planner");

/** The address as it'll be kept, or nothing if it can't be one. */
export function address(typed: string): string | null {
  const a = typed.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a) ? a : null;
}
