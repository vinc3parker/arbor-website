import type { AppId } from "../brand.ts";
import { current, list, type Book } from "./book.ts";
import { DAYS, MAP } from "./content.ts";
import { shortDay } from "./dates.ts";
import { MONTH_NAMES, dateTitle, firstTime, goals, held, leaving, littleBetter, littleWorse, markOf, onDay, saidAsDone, startsIn, stopPath, strengths, values, type Held } from "./derive.ts";

// What someone's apps can learn from their finished book (docs/arbor-year.md §11.3): their own lines, each ticked or
// not by them. Nothing else in the book is ever offered, and the hard parts never are. (A test holds us to that.)
// Everything a line would pass on is on the screen beside its tick, so nobody passes on something they can't see.

/** One line as Arbor Core gets it. The words are always theirs, as they wrote them. */
export type Gives =
  | { kind: "goal"; title: string; /** The part of life, by Core's name for it. */ area?: string; /** "2027-01" */ starts?: string; /** Where it is by the end of the year. */ by?: string; /** What it takes most weeks. */ week?: string; days?: string[]; first?: string }
  | { kind: "habit"; /** What sets it off. */ when?: string; do: string; first?: { on: string; what: string } }
  | { kind: "date"; title: string; date: string; to?: string; /** Whose it is. */ birthday?: string }
  | { kind: "values"; words: string[] }
  | { kind: "lifts" | "wears" | "strength"; text: string };

export interface LearnLine {
  id: string;
  text: string;
  /** The rest of what it passes on, a line each. */
  more: string[];
  /** The app that would pick it up. What's about them goes to all of them. */
  app?: AppId;
  gives: Gives;
}

export interface LearnGroup {
  id: string;
  /** In their voice, as the book says it. */
  title: string;
  lines: LearnLine[];
  /** Plans they made to be used start ticked. What says who they are waits for them to tick it. */
  plan: boolean;
}

const APP: Record<(typeof MAP)[number]["id"], AppId> = { purpose: "telos", health: "aevo", connections: "kith", wellbeing: "salus", growth: "sage", finance: "nura", adventure: "wend", organisation: "thrive" };
const RACE = /\b(\d+ ?k|(half )?marathon|parkrun|race|triathlon|sportive)\b/i;
const appFor = (d: Held): AppId => (markOf(d) === "plane" ? "wend" : RACE.test(d.label) ? "aevo" : "thrive");

const day = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTH_NAMES[Number(iso.slice(5, 7)) - 1]}`;
const and = (all: string[]) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : all.join(""));
const beforeWhy = (t: string) => t.split(/[\s,;:–—-]+because\b/i)[0].trim() || t;

type Line = Omit<LearnLine, "id">;

/** One of their three, with the plan they made for it. An app can't do much with only its name. */
function goalLine(b: Book, i: number): Line {
  const g = goals(b)[i];
  const area = MAP.find((m) => m.tag === g.tag)?.id;
  const m = startsIn(b, i);
  const by = current(b, stopPath(i, "dec")).trim();
  const week = current(b, `c7.plan.${i}.week`).trim();
  const days = DAYS.filter((d) => list<string>(b, `c7.plan.${i}.days`).includes(d));
  const first = current(b, stopPath(i, "first")).trim();
  const from = [m >= 0 && `From ${MONTH_NAMES[m]}`, days.length && `${m >= 0 ? "on" : "On"} ${and(days)}`].filter(Boolean).join(", ");
  return {
    text: g.title,
    more: [from, week && `Most weeks: ${week}`, first && `First: ${first}`, by && `${saidAsDone(by) ? "By December" : "This year"}: ${by}`].filter((x): x is string => !!x),
    app: area ? APP[area] : "thrive",
    gives: { kind: "goal", title: g.title, ...(area && { area }), ...(m >= 0 && { starts: `${b.year}-${String(m + 1).padStart(2, "0")}` }), ...(by && { by }), ...(week && { week }), ...(days.length && { days: [...days] }), ...(first && { first }) },
  };
}

/** What they'll do instead, and what sets it off. What they're leaving stays in the book: save the do, not the don't. */
function habitLines(b: Book): Line[] {
  const { day: on, what } = firstTime(b);
  return leaving(b).flatMap((l, i): Line[] => {
    const instead = l.instead?.trim();
    if (!instead) return [];
    const first = i === 0 && on && what ? { on, what } : undefined;
    return [{ text: l.when ? `When ${l.when}, ${instead}` : instead, more: first ? [`First, on ${shortDay(on)}: ${what}`] : [], app: "thrive", gives: { kind: "habit", ...(l.when && { when: l.when }), do: instead, ...(first && { first }) } }];
  });
}

const dateLine = (d: Held): Line => {
  const title = dateTitle(d);
  return { text: `${title}, ${d.to ? `${Number(d.date.slice(8))} to ${day(d.to)}` : day(d.date)}`, more: [], app: appFor(d), gives: { kind: "date", title, date: d.date, ...(d.to && { to: d.to }), ...(markOf(d) === "cake" && { birthday: onDay(d) }) } };
};

const about = (kind: "lifts" | "wears" | "strength", all: string[]): Line[] => all.map((t) => ({ text: t.trim(), more: [], gives: { kind, text: t.trim() } }));

export function learnable(b: Book): LearnGroup[] {
  const dates = held(b).filter((d) => d.label.trim()).sort((x, y) => x.date.localeCompare(y.date));
  const mine = values(b);
  const all: [id: string, title: string, plan: boolean, lines: Line[]][] = [
    ["three", ["The one that happens", "The two that happen", "The three that happen"][goals(b).length - 1] ?? "", true, goals(b).map((_, i) => goalLine(b, i))],
    ["habits", "What I’ll do instead", true, habitLines(b)],
    ["days", "Days that matter", true, dates.map(dateLine)],
    ["values", "What I value", false, mine.length ? [{ text: mine.join(", "), more: [], gives: { kind: "values", words: mine } }] : []],
    ["lifts", "What lifts my days", false, about("lifts", littleBetter(b).map((l) => beforeWhy(l.t)))],
    ["wears", "What wears me down", false, about("wears", littleWorse(b).map((l) => l.t))],
    ["come", "What people come to me for", false, about("strength", strengths(b))],
  ];
  return all.flatMap(([id, title, plan, lines]) => {
    const own = lines.filter((l, i) => l.text && lines.findIndex((x) => x.text === l.text) === i);
    return own.length ? [{ id, title, plan, lines: own.map((l, i) => ({ id: `${id}.${i}`, ...l })) }] : [];
  });
}

/**
 * Their goals, which are all that's offered for now. The rest of the list waits until Core has somewhere for it and an
 * app that shows it (docs/arbor-year.md §11.3).
 */
export const goalLines = (b: Book): LearnLine[] => learnable(b).find((g) => g.id === "three")?.lines ?? [];

/** The ticked lines. */
export const tickedLines = (b: Book, ticked: ReadonlySet<string>): LearnLine[] => learnable(b).flatMap((g) => g.lines).filter((l) => ticked.has(l.id));

export interface PassedOn { v: 1; book: string; year: number; lines: ({ slot: string } & Gives)[] }

/** What Arbor Core would be sent: the ticked lines and nothing else. Only goals are sent so far: fixtures/pass-on-goals.json is what Core's tests read. */
export const passOn = (b: Book, ticked: ReadonlySet<string>): PassedOn => ({ v: 1, book: b.id, year: b.year, lines: tickedLines(b, ticked).map((l) => ({ slot: l.id, ...l.gives })) });
