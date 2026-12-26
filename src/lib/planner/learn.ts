import { current, list, type Book } from "./book.ts";
import { MONTH_NAMES, dateTitle, goals, held, leaving, littleBetter, littleWorse, strengths, values } from "./derive.ts";

// What someone's apps can learn from their finished book (docs/arbor-year.md §11.3): their own lines, each ticked or
// not by them. Nothing else in the book is ever offered, and the hard parts never are. (A test holds us to that.)

export interface LearnGroup {
  id: string;
  /** In their voice, as the book says it. */
  title: string;
  lines: { id: string; text: string }[];
  /** Plans they made to be used start ticked. What says who they are waits for them to tick it. */
  plan: boolean;
}

const day = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTH_NAMES[Number(iso.slice(5, 7)) - 1]}`;

export function learnable(b: Book): LearnGroup[] {
  const dates = held(b).filter((d) => d.label.trim()).sort((x, y) => x.date.localeCompare(y.date));
  // Only goals they wrote or chose, and then left for later. Page 23 also lists hopeful lines from earlier parts, which stay in the book.
  const chosen = new Set(goals(b).map((g) => g.title));
  const later = [...list<{ title: string }>(b, "c6.own"), ...list<{ title: string }>(b, "c6.aside")].map((g) => g.title).filter((t) => !chosen.has(t));
  const all: [id: string, title: string, plan: boolean, lines: string[]][] = [
    ["yearFor", `${b.year} is for`, true, [current(b, "c6.yearFor")]],
    ["three", "My three non-negotiables, and their plans", true, goals(b).map((g) => g.title)],
    ["habits", "My habits", true, leaving(b).map((l) => l?.instead ?? "")],
    ["days", "Days that matter", true, dates.map((d) => `${dateTitle(d)}, ${d.to ? `${Number(d.date.slice(8))} to ${day(d.to)}` : day(d.date)}`)],
    ["corner", "Someone who’ll ask how it’s going", true, [current(b, "c7.corner.name")]],
    ["ahead", `By December ${b.year}`, true, goals(b).map((_, i) => current(b, `c6.plan.${i}.dec`))],
    ["later", "Not this year", true, later],
    ["values", "What I value", false, values(b)],
    ["lifts", "What lifts my days", false, littleBetter(b).map((l) => l.t)],
    ["wears", "What wears me down", false, littleWorse(b).map((l) => l.t)],
    ["come", "What people come to me for", false, strengths(b)],
  ];
  return all.flatMap(([id, title, plan, lines]) => {
    const own = [...new Set(lines.map((t) => t.trim()).filter(Boolean))];
    return own.length ? [{ id, title, plan, lines: own.map((text, i) => ({ id: `${id}.${i}`, text })) }] : [];
  });
}
