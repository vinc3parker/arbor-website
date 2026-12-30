import { current, list, type Book } from "./book.ts";
import { DAYS } from "./content.ts";
import { MONTH_NAMES, MONTH_SHORT, dateTitle, firstTime, goals, held, milestones, startsIn, stopPath } from "./derive.ts";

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

/** Today and the six days after it. */
export const weekAhead = (now: Date = new Date()): string[] => Array.from({ length: 7 }, (_, i) => ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)));

/** Season check-ins: the Sunday on or before the 21st of March, September and December. */
export function seasonDates(year: number): string[] {
  return [2, 8, 11].map((m) => ymd(sundayBefore(year, m, 21)));
}

/** The months the season check-ins fall in, by name: a path that was finished before 30 December 2026 stops at them. */
export const seasonMonths = (year: number): string[] => seasonDates(year).map((d) => MONTH_NAMES[Number(d.slice(5, 7)) - 1]);

/** The next given weekday on or after a day (Mon = 0). */
export function nextWeekday(from: Date, day: number): string {
  const target = (day + 1) % 7; // JS: Sunday = 0
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (d.getDay() !== target) d.setDate(d.getDate() + 1);
  return ymd(d);
}

/** A first step is on the first of the days they ringed for it, from the start of the month it begins in, or the 1st if they ringed none. Never before the plan was made. */
function firstDay(b: Book, i: number, now: Date): string {
  const made = b.dry.c7 ? new Date(b.dry.c7) : now;
  const month = new Date(b.year, Math.max(0, startsIn(b, i)), 1);
  const from = month > made ? month : made;
  const days = list<string>(b, `c7.plan.${i}.days`).map((d) => DAYS.indexOf(d)).filter((d) => d >= 0);
  return days.length ? days.map((d) => nextWeekday(from, d)).sort()[0] : ymd(from);
}

export function plannerDates(b: Book, now: Date = new Date()): PlannerDate[] {
  const out: PlannerDate[] = [];
  goals(b).forEach((_, i) => {
    const step = current(b, stopPath(i, "first")).trim();
    if (step) out.push({ key: `step-${i}`, date: firstDay(b, i, now), title: step, kind: "step" });
  });
  const { day, what } = firstTime(b);
  if (day && what) out.push({ key: "first-time", date: day, title: what, kind: "step" });
  seasonDates(b.year).forEach((d, i) => out.push({ key: `season-${i}`, date: d, title: `Open ${b.title} again`, kind: "season", notes: [...milestones(b, i), ...(!i && what ? [`How did this go? There’s a line for it on page 31: “${what}”`] : [])] }));
  held(b).forEach((d, i) => { if (d.label.trim()) out.push({ key: `date-${i}`, date: d.date, ...(d.to && { to: d.to }), title: dateTitle(d), kind: "date" }); });
  return out.sort((a, b2) => a.date.localeCompare(b2.date));
}

/** "Mon 1 Feb". */
export function shortDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${DAYS[(d.getDay() + 6) % 7]} ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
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
