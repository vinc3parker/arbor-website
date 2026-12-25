import { current, list, rows, set, str, type Book } from "./book.ts";
import { AREAS5, LITTLE_PARTS, VALUES } from "./content.ts";

// Things worked out from what someone has written: never written for them.
// No AI anywhere (docs/arbor-year.md §11.4): every line is their own words.

export interface Goal { title: string; tag: string }
export interface Month { text: string; quiet?: boolean; photo?: string }
export interface Remembered { month: number | null; text: string; why?: string }
export interface Little { t: string; part: string }
export interface Scene { words: string; full: string; group: string }
export interface Tile { kind: "words" | "own"; colour?: string; photo?: string }

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const months = (b: Book): Month[] => {
  const m = rows<Month>(b, "c1.months");
  return Array.from({ length: 12 }, (_, i) => m[i] ?? { text: "" });
};
export const remembered = (b: Book) => rows<Remembered>(b, "c1.remember");
/** Change one of the three moments. A month on its own counts, so choosing one can offer its sentences. */
export function withMoment(rem: Remembered[], i: number, r: Partial<Remembered>): Remembered[] {
  const next: Remembered[] = [0, 1, 2].map((j) => rem[j] ?? { month: null, text: "" });
  next[i] = { ...next[i], ...r };
  while (next.length && !next[next.length - 1].text && !next[next.length - 1].why && next[next.length - 1].month == null) next.pop();
  return next;
}
export const goals = (b: Book) => list<Goal>(b, "c4.three").filter((g) => g && g.title);
export const values = (b: Book) => list<string>(b, "c2.values");
export const twoYears = (b: Book) => rows<{ t: string }>(b, "c4.twoYears").map((r) => r?.t ?? "").filter(Boolean);
/** The 2028 line a goal moves towards, as it reads now: the goal keeps the line as it was when chosen. */
export function twoYearsNow(b: Book, chosen: string): string {
  const i = list<{ t: string }>(b, "c4.twoYears").findIndex((r) => r?.t === chosen);
  return i < 0 ? chosen : current(b, `c4.twoYears.${i}.t`);
}
export const scenes = (b: Book) => list<Scene>(b, "c5.scenes");
export const workTiles = (b: Book) => list<{ words: string; goal: number }>(b, "c5.work");
export const tiles = (b: Book) => list<Tile>(b, "c5.tiles");
const little = (b: Book, which: "better" | "worse"): Little[] =>
  LITTLE_PARTS.flatMap(([part]) => current(b, `c1.little.${part}.${which}`).split(/\n+/).map((t) => t.trim()).filter(Boolean).map((t) => ({ t, part })));
export const littleBetter = (b: Book) => little(b, "better");
export const littleWorse = (b: Book) => little(b, "worse");
export const leaving = (b: Book) => list<{ t: string; instead: string }>(b, "c4.leave");

/** The last word of the year the book is for: the year behind it. */
export const pastYear = (b: Book) => b.year - 1;

export function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length > 3);
}

/** A short label from a sentence, for a board tile: up to six words, no full stop. */
export function shortLabel(s: string): string {
  const words = s.replace(/[.!?]+$/, "").split(/\s+/);
  const out = words.slice(0, 6).join(" ");
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/** Chapter IV step 2's options, each tagged by where it came from. */
export function goalOptions(b: Book): Goal[] {
  const out: Goal[] = [];
  const tags: Record<string, string> = { spare: "Spare time", moving: "Moving", learning: "Learning", money: "Money", home: "Home" };
  for (const a of AREAS5) {
    const s = sentences(str(b, `c3.rest.${a.id}.a1`))[0];
    if (s) out.push({ title: s.replace(/[.]$/, ""), tag: tags[a.id] });
  }
  const w = sentences(str(b, "c3.work.w1"))[0];
  if (w) out.push({ title: w.replace(/[.]$/, ""), tag: "Work" });
  for (const l of leaving(b)) if (l.instead) out.push({ title: l.instead.replace(/[.]$/, ""), tag: "Little things" });
  const seen = new Set<string>();
  return out.filter((g) => !seen.has(g.title) && seen.add(g.title));
}

/** What "choose three" lists: the options, their own, and any of their three made smaller since. */
export function threeOptions(b: Book): Goal[] {
  const seen = new Set<string>();
  return [...goalOptions(b), ...list<Goal>(b, "c4.own"), ...goals(b)].filter((g) => !seen.has(g.title) && seen.add(g.title));
}

/** What was written for a goal they've taken out, kept in case they choose it again. Its place in each path is "#". */
interface Aside { title: string; answers: Record<string, unknown>; crossings: Book["crossings"]; tiles: number[] }

/**
 * Change their three. A goal's plan, sureness and first step are stored by its
 * place (c4.plan.0…), and work tiles point to that place, so they all move
 * with the goal. A goal taken out has its writing kept aside, and gets it back
 * if it's chosen again.
 */
export function chooseThree(b: Book, next: Goal[]): Book {
  const before = goals(b).map((g) => g.title);
  const three = next.filter((g, i) => next.findIndex((x) => x.title === g.title) === i).slice(0, 3);
  const place = (title: string) => three.findIndex((g) => g.title === title);
  const kept = list<Aside>(b, "c4.aside");
  const back = kept.filter((a) => place(a.title) >= 0);
  const out: Aside[] = before.filter((t) => place(t) < 0).map((title) => ({ title, answers: {}, crossings: {}, tiles: [] }));
  const outFor = (title: string) => out.find((a) => a.title === title)!;

  const move = <V>(from: Record<string, V>, aside: "answers" | "crossings"): Record<string, V> => {
    const to: Record<string, V> = {};
    for (const [path, v] of Object.entries(from)) {
      const m = /^(c4\.plan|c4\.honest|c6\.first)\.(\d+)\.(.+)$/.exec(path);
      const title = m ? before[Number(m[2])] : undefined;
      if (!m || title === undefined) to[path] = v;
      else if (place(title) >= 0) to[`${m[1]}.${place(title)}.${m[3]}`] = v;
      else (outFor(title)[aside] as Record<string, V>)[`${m[1]}.#.${m[3]}`] = v;
    }
    for (const a of back)
      for (const [k, v] of Object.entries(a[aside] as Record<string, V>)) to[k.replace("#", String(place(a.title)))] = v;
    return to;
  };
  const moved = { ...b, answers: move(b.answers, "answers"), crossings: move(b.crossings, "crossings") };

  const work = workTiles(b).map((w, i) => {
    const title = before[w.goal];
    if (title !== undefined) {
      if (place(title) < 0) outFor(title).tiles.push(i);
      return { ...w, goal: place(title) };
    }
    const a = back.find((x) => x.tiles.includes(i));
    return a ? { ...w, goal: place(a.title) } : w;
  });
  const aside = [...kept.filter((a) => !back.includes(a)), ...out].filter((a) => Object.keys(a.answers).length || a.tiles.length);
  return set(set(set(moved, "c4.three", three), "c5.work", work), "c4.aside", aside);
}

/** Swap one of their three for the smaller version, and keep it as an option of their own. */
export function takeSmaller(b: Book, i: number, title: string): Book {
  if (goals(b).some((x) => x.title === title)) return b;
  const g = { ...goals(b)[i], title };
  const own = list<Goal>(b, "c4.own");
  const next = set(b, "c4.three", goals(b).map((x, j) => (j === i ? g : x)));
  return set(own.some((x) => x.title === title) ? next : set(next, "c4.own", [...own, g]), `c4.honest.${i}.score`, "");
}

/** Everything offered but not chosen: kept for later, never dropped. */
export function notThisYear(b: Book): Goal[] {
  const chosen = new Set(goals(b).map((g) => g.title));
  return [...goalOptions(b), ...list<Goal>(b, "c4.own")].filter((g) => !chosen.has(g.title));
}

/** Scene candidates for the board, from their 2031 writing. */
export function sceneOptions(b: Book): Scene[] {
  const out: Scene[] = [];
  for (const id of ["morning", "daytime", "evening", "night"])
    for (const s of sentences(str(b, `c3.weekday.${id}.text`))) out.push({ words: shortLabel(s), full: s, group: "Your ordinary weekday" });
  for (const a of AREAS5)
    for (const s of sentences(str(b, `c3.rest.${a.id}.a1`))) out.push({ words: shortLabel(s), full: s, group: "The rest of your life" });
  return out;
}

/** "What people come to you for", as chips for Chapter IV. */
export function strengths(b: Book): string[] {
  return ["c2.comeTo.message", "c2.comeTo.friends", "c2.comeTo.work", "c2.comeTo.easy"]
    .map((k) => shortLabel(current(b, k)))
    .filter(Boolean);
}

export function valueOptions(b: Book): string[] {
  return [...VALUES, ...list<string>(b, "c2.ownValues")];
}

/** Moments from their year, to jog Chapter II. */
export function yearMoments(b: Book): string[] {
  const r = remembered(b).map((m) => shortLabel(m.text));
  const p = rows<{ did: string }>(b, "c1.proud").map((x) => shortLabel(x?.did ?? ""));
  return [...r, ...p].filter(Boolean).slice(0, 6);
}

// ---------- Across your life (§11.4)

export const LIFE = [
  { id: "health", name: "Health", app: "Aevo" },
  { id: "finance", name: "Money", app: "Nura" },
  { id: "wellbeing", name: "Mind", app: "Salus" },
  { id: "adventure", name: "Experiences", app: "Wend" },
  { id: "organisation", name: "Organisation", app: "Thrive" },
  { id: "purpose", name: "Purpose", app: "Telos" },
  { id: "connections", name: "People", app: "Kith" },
  { id: "growth", name: "Growth", app: "Sage" },
] as const;
export type LifeId = (typeof LIFE)[number]["id"];

const TAG_TO_LIFE: Record<string, LifeId> = {
  Moving: "health", Money: "finance", "Little things": "wellbeing", "Spare time": "adventure", Home: "organisation", Work: "purpose", People: "connections", Learning: "growth",
};
const AREA5_TO_LIFE: Record<string, LifeId> = { moving: "health", money: "finance", spare: "adventure", home: "organisation", learning: "growth" };

export interface LifeRow { id: LifeId; name: string; weight: number; star: boolean; line: string; goal?: string }

export function acrossLife(b: Book): LifeRow[] {
  const gs = goals(b);
  const text: Record<LifeId, string[]> = { health: [], finance: [], wellbeing: [], adventure: [], organisation: [], purpose: [], connections: [], growth: [] };
  const felt: Partial<Record<LifeId, string>> = {};
  for (const [a, id] of Object.entries(AREA5_TO_LIFE)) {
    text[id].push(str(b, `c3.rest.${a}.a1`), str(b, `c3.rest.${a}.a2`), str(b, `c1.living.${a}.a1`), str(b, `c1.living.${a}.a2`));
    const f = str(b, `c1.living.${a}.felt`);
    if (f) felt[id] = f;
  }
  // Never the hard part ("c1.hard."): nothing repeats it outside its own page.
  text.wellbeing.push(...leaving(b).map((l) => l.instead), ...littleBetter(b).map((l) => l.t), ...littleWorse(b).map((l) => l.t));
  text.purpose.push(str(b, "c3.work.w1"), str(b, "c3.work.w2"), str(b, "c2.known.work"));
  text.connections.push(...rows<{ name: string; line: string }>(b, "c1.people").map((p) => (p ? `${p.name} ${p.line}` : "")), str(b, "c3.become.people"), str(b, "c6.corner.name"));

  return LIFE.map((l) => {
    const goal = gs.find((g) => TAG_TO_LIFE[g.tag] === l.id);
    const chars = text[l.id].join(" ").trim().length;
    let weight = chars > 400 ? 3 : chars > 150 ? 2 : chars > 0 ? 1 : 0;
    if (goal) weight = Math.min(4, weight + 1);
    if (felt[l.id] === "Hard") weight = Math.max(weight, 2);
    // Their own words: the first thing they wrote here, most hopeful sources first.
    const first = text[l.id].map((t) => t.trim()).find(Boolean) ?? "";
    const own = sentences(first)[0] ?? first;
    const parts = [goal ? goal.title + "." : own ? `“${own.replace(/[.]$/, "")}.”` : "", felt[l.id] ? `This year felt ${felt[l.id]!.toLowerCase()}.` : ""];
    return { id: l.id, name: l.name, weight: Math.max(weight, 1), star: !!goal, line: parts.filter(Boolean).join(" ") || "Nothing written here yet.", goal: goal?.title };
  });
}

export function quietThisYear(rows: LifeRow[]): string {
  const quiet = rows.filter((r) => !r.star && r.weight <= 1).map((r) => r.name);
  if (!quiet.length) return "";
  const names = quiet.length === 1 ? quiet[0] : quiet.slice(0, -1).join(", ") + " and " + quiet[quiet.length - 1];
  return `${names} ${quiet.length === 1 ? "has" : "have"} little in this year’s plan. That can be the right call; it’s worth a look at a season check-in.`;
}
