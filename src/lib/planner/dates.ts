import { type Book } from "./book.ts";
import { DAYS } from "./content.ts";
import { MONTH_NAMES, goals, held, milestones } from "./derive.ts";

// Their dates, as a calendar file made in the browser (docs/arbor-year.md §8).
// Event ids are fixed per book and date, so adding the file again updates
// rather than duplicates. Monthly check-ins belong to the apps (19 Dec).

export interface PlannerDate { key: string; date: string; /** The last day, when it's more than one. */ to?: string; title: string; kind: "step" | "season" | "date"; /** What they said they'd have reached by a season check-in. */ notes?: string[] }

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The Sunday on or before a day. */
function sundayBefore(y: number, m: number, d: number): Date {
  const x = new Date(y, m, d);
  x.setDate(x.getDate() - x.getDay());
  return x;
}

/** Season check-ins: the Sunday on or before the 21st of March, September and December. */
export function seasonDates(year: number): string[] {
  return [2, 8, 11].map((m) => ymd(sundayBefore(year, m, 21)));
}

/** The months the season check-ins fall in, by name: page 24 asks what they'll have done by the first two. */
export const seasonMonths = (year: number): string[] => seasonDates(year).map((d) => MONTH_NAMES[Number(d.slice(5, 7)) - 1]);

/** The next given weekday on or after a day (Mon = 0). */
export function nextWeekday(from: Date, day: number): string {
  const target = (day + 1) % 7; // JS: Sunday = 0
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (d.getDay() !== target) d.setDate(d.getDate() + 1);
  return ymd(d);
}

export function plannerDates(b: Book, now: Date = new Date()): PlannerDate[] {
  const out: PlannerDate[] = [];
  const start = now.getFullYear() < b.year ? new Date(b.year, 0, 1) : now;
  goals(b).forEach((g, i) => {
    const step = String(b.answers[`c7.first.${i}.step`] ?? "");
    const day = DAYS.indexOf(String(b.answers[`c7.first.${i}.day`] ?? ""));
    if (step && day >= 0) out.push({ key: `step-${i}`, date: nextWeekday(start, day), title: step, kind: "step" });
  });
  if (b.answers["c7.dates.seasons"] !== false)
    seasonDates(b.year).forEach((d, i) => out.push({ key: `season-${i}`, date: d, title: "Season check-in: open your book", kind: "season", notes: milestones(b, i) }));
  held(b).forEach((d, i) => { if (d.label.trim()) out.push({ key: `date-${i}`, date: d.date, ...(d.to && { to: d.to }), title: d.label.trim(), kind: "date" }); });
  return out.sort((a, b2) => a.date.localeCompare(b2.date));
}

function esc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function icsFile(b: Book, now: Date = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Arbor//Arbor Planner//EN", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${esc(b.title)}`];
  for (const d of plannerDates(b, now)) {
    const day = d.date.replace(/-/g, "");
    const next = new Date((d.to ?? d.date) + "T00:00:00");
    next.setDate(next.getDate() + 1);
    lines.push("BEGIN:VEVENT", `UID:${b.id}-${d.key}@arborapps.co`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${ymd(next).replace(/-/g, "")}`, `SUMMARY:${esc(d.title)}`);
    if (d.notes?.length) lines.push(`DESCRIPTION:${esc(d.notes.join("\n"))}`);
    if (d.kind === "date" && /birthday/i.test(d.title)) lines.push("RRULE:FREQ=YEARLY");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
