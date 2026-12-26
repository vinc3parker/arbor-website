import { current, list, rows, set, str, type Book } from "./book.ts";
import { AREAS5, LITTLE_PARTS, MAP, VALUES } from "./content.ts";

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
/** A month is a short list: one thing to a line. */
export const things = (text = ""): string[] => text.split("\n").map((x) => x.trim()).filter(Boolean);
export const remembered = (b: Book) => rows<Remembered>(b, "c1.remember");
/** Change one of the three moments. A month on its own counts, so choosing one can offer its sentences. */
export function withMoment(rem: Remembered[], i: number, r: Partial<Remembered>): Remembered[] {
  const next: Remembered[] = [0, 1, 2].map((j) => rem[j] ?? { month: null, text: "" });
  next[i] = { ...next[i], ...r };
  while (next.length && !next[next.length - 1].text && !next[next.length - 1].why && next[next.length - 1].month == null) next.pop();
  return next;
}
/**
 * The moments they'll remember, for beside the ring: which side of it, and how far down (0 to 100). Moments close
 * together move apart, so their words never touch.
 */
export function ringMoments(b: Book): { month: number; text: string; right: boolean; y: number }[] {
  const all = remembered(b).flatMap((r, i) => {
    const text = current(b, `c1.remember.${i}.text`).trim();
    const month = r?.month;
    if (month == null || !text) return [];
    return [{ month, text, right: month < 6, y: 50 + 43 * Math.sin(((month * 30 - 75) * Math.PI) / 180) }];
  });
  const GAP = 31;
  return [true, false].flatMap((right) => {
    const side = all.filter((m) => m.right === right).sort((p, q) => p.y - q.y);
    side.forEach((m, i) => { m.y = Math.max(m.y, i ? side[i - 1].y + GAP : 16); });
    for (let i = side.length - 1; i >= 0; i--) side[i].y = Math.min(side[i].y, i === side.length - 1 ? 84 : side[i + 1].y - GAP);
    return side;
  });
}
/** What the things they're proud of show them about themselves. It comes back in "Right now, I am", and when a goal gets hard. */
export const aboutMe = (b: Book): string[] => things(current(b, "c1.proudSays"));
export const goals = (b: Book) => list<Goal>(b, "c6.three").filter((g) => g && g.title);
export const values = (b: Book) => list<string>(b, "c2.values");
/** The one value they want more of, if they still ring it. */
export const moreOf = (b: Book): string => values(b).find((v) => v === str(b, "c2.more")) ?? "";
/** What kept them from more of it, as much as `fits`: all they wrote, or the start of it. It's offered when a goal gets hard. */
export function keptFrom(b: Book, fits: (t: string) => boolean): string {
  const all = current(b, "c2.moreKept").trim();
  const first = sentences(all)[0] ?? "";
  return [all, first, beforeWhy(first)].map((x) => x.replace(/[.\s]+$/, "")).find((x) => x && fits(x)) ?? "";
}
/** Books from before 23 December asked about every value, lived and not lived. Ones with answers keep that page. */
export const livedBefore = (b: Book): boolean => !b.answers["c2.more"] && Object.keys(b.answers).some((k) => k.startsWith("c2.lived."));
/** Those books also asked what people come to them for in four ways. Ones with answers keep that page. */
export const cameBefore = (b: Book): boolean =>
  !Object.keys(b.answers).some((k) => k.startsWith("c2.others.")) && Object.keys(b.answers).some((k) => k.startsWith("c2.comeTo."));
/** Books from before 24 December asked what they want to be known for. Ones with answers keep that page. */
export const knownBefore = (b: Book): boolean => {
  const has = (at: RegExp) => Object.keys(b.answers).some((k) => at.test(k) && !!current(b, k));
  return !has(/^c2\.room\./) && has(/^c2\.known\.(close|work)/);
};
/** Books from before 24 December asked about work and each part of life in five years. Ones with answers keep those pages. */
export const fiveBefore = (b: Book): boolean => {
  const has = (at: RegExp) => Object.keys(b.answers).some((k) => at.test(k));
  return !has(/^c3\.(done|later|now|still|glad)/) && has(/^c3\.(work|become|rest)\./);
};

/** Something they've done by five years from now, and what they do most weeks to get there: one for each part of life on the map that opens Part IV (pages 22 and 23). */
/** What they hope for in each part of life, a line each: the map on pages 18 and 19, in the map's order. */
export const hopes = (b: Book): string[][] => MAP.map((m) => things(current(b, `c3.life.${m.id}`)));
/** One of the five they want real in five years: a hope from the map, the branch it's on, and what it looks like by then. */
export interface Real { i: number; hope: string; t?: string }
export const five = (b: Book): Real[] => rows<Real>(b, "c4.five").filter((r) => r && r.hope).slice(0, 5);
/** Take a hope into the five, or put it back on the map. What they wrote about it is kept aside, and comes back if they choose it again. */
export function chooseFive(b: Book, i: number, hope: string): Book {
  const now = list<Real>(b, "c4.five").filter((r) => r && r.hope);
  const same = (r: Real) => r.i === i && r.hope === hope;
  const was = now.find(same);
  if (!was && now.length >= 5) return b;
  const kept = list<Real>(b, "c4.fiveAside");
  const others = kept.filter((r) => !same(r));
  return was
    ? set(set(b, "c4.five", now.filter((r) => r !== was)), "c4.fiveAside", was.t?.trim() ? [...others, was] : others)
    : set(set(b, "c4.five", [...now, kept.find(same) ?? { i, hope }]), "c4.fiveAside", others);
}

export interface Done { t: string; does: string; part: string; now: string; name: string; hope: string }
const lower = (t: string) => (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
/** The five, as what's real by then. Each reads on from "I've". */
export const doneBy = (b: Book): Done[] => five(b).map((r) => ({
  t: lower((r.t ?? "").trim().replace(/^(i[’']ve|i have)\s+/i, "")),
  does: "",
  part: MAP[r.i]?.tag ?? "",
  name: MAP[r.i]?.name ?? "",
  now: "",
  hope: r.hope,
}));
/** One of the five as one of this year's three. It keeps the name it has on the map. */
export const goalFrom = (d: Done): Goal => ({ title: d.hope, tag: d.part });
/** Which of the five one of their three came from. */
export const branchOf = (b: Book, g?: Goal): Done | undefined => (g ? doneBy(b).find((d) => d.hope === g.title) : undefined);
/** The ones of the five that aren't among their three. They wait, once something's been chosen ahead of them. */
export function notChosen(b: Book): string[] {
  const three = goals(b).map((g) => g.title);
  return three.length ? five(b).map((r) => r.hope).filter((h) => !three.includes(h)) : [];
}
/** What they've done by then, to quote: "I've run my own studio". */
export const doneLines = (b: Book): string[] => doneBy(b).filter((d) => d.t).map((d) => `I’ve ${d.t}`);
/** What they do most weeks by then, as they'd say it: "I write before work". */
export const doesLines = (b: Book): string[] => doneBy(b).filter((d) => d.does).map((d) => `I ${d.does}`);

/** What they'd want said about them at work. */
export const saidAtWork = (b: Book): string => (current(b, "c2.room.work") || current(b, "c2.known.work")).trim();
/** What they'd want said about them, by someone close to them and at work. */
export const saidOfMe = (b: Book): string[] => [(current(b, "c2.room.close") || current(b, "c2.known.close")).trim(), saidAtWork(b)].filter(Boolean);
/** Which part of life a value mostly belongs to, for a goal that comes from it. */
const VALUE_TAG: Record<string, string> = {
  Family: "People", Friendship: "People", "Being there": "People", Kindness: "People", Community: "People", Honesty: "People", Fairness: "People",
  Health: "Moving", Home: "Home", Security: "Money", Growth: "Learning", Learning: "Learning", Craft: "Learning", Creativity: "Learning",
  Ambition: "Work", "Making a difference": "Work", Freedom: "Spare time", Adventure: "Spare time", Fun: "Spare time", Independence: "Spare time", Nature: "Spare time",
};
const little = (b: Book, which: "better" | "worse"): Little[] =>
  LITTLE_PARTS.flatMap(([part]) => current(b, `c1.little.${part}.${which}`).split(/\n+/).map((t) => t.trim()).filter(Boolean).map((t) => ({ t, part })));
const plain = (b: Book, path: string): Little[] => things(current(b, path)).map((t) => ({ t, part: "" }));
/** "Late work messages, because I can't say no" is left behind on page 24 as "Late work messages". */
const beforeWhy = (t: string): string => t.split(/[\s,;:–—-]+because\b/i)[0].trim() || t;
/** What made ordinary days better, and what wore them down. They come back as things to keep doing or leave behind. */
export const littleBetter = (b: Book) => [...little(b, "better"), ...plain(b, "c1.lifted.what")];
export const littleWorse = (b: Book) => [...little(b, "worse"), ...plain(b, "c1.wore.what").map((l) => ({ ...l, t: beforeWhy(l.t) }))];
/** Books from before 23 December had a grid of little things and two questions on each part of life. Ones with answers keep those pages. */
export const listedBefore = (b: Book): boolean =>
  Object.keys(b.answers).some((k) => /^c1\.(little\.|living\.\w+\.a\d$|hard\.(helped|differently)$)/.test(k));
/**
 * The hard parts are for getting things off their chest, and we say they stay on that page. So nothing here or anywhere
 * else reads "c1.hard.": it's never quoted, suggested, weighed or used to pick something. (A test holds us to it.) The same
 * goes for what they judge themselves for, on page 13: only the steps of that page repeat it.
 */
export const HARD_PARTS = /^(c1\.hard|c2\.self\.judge)/;
export const wroteHardParts = (b: Book): boolean => Object.keys(b.answers).some((k) => HARD_PARTS.test(k) && !!current(b, k).trim());
/** The book with those lines blank, for printing. */
export function withoutHardParts(b: Book): Book {
  const answers = Object.fromEntries(Object.entries(b.answers).map(([k, v]) => [k, HARD_PARTS.test(k) ? "" : v]));
  const crossings = Object.fromEntries(Object.entries(b.crossings).filter(([k]) => !HARD_PARTS.test(k)));
  return { ...b, answers, crossings };
}
/** What they're leaving behind: what it is, what it gave them, and what will do that instead. The first can be blank and the second not. */
export type Leaving = { t: string; gave?: string; instead?: string };
export const leaving = (b: Book): Leaving[] => rows<Leaving>(b, "c6.leave").slice(0, 2).map((l) => ({ ...l, t: l?.t ?? "" }));

/** The last word of the year the book is for: the year behind it. */
export const pastYear = (b: Book) => b.year - 1;

export function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 3);
}

/**
 * Put a way to begin after what's already written, as its own sentence (or after a comma, where the ideas carry on a
 * sentence). One they pressed and haven't written from yet gives way to the new one.
 */
export function addIdea(text: string, idea: string, ideas: string[]): string {
  const start = (x: string) => (x.endsWith("…") ? `${x.slice(0, -1)} ` : x);
  let t = text.trimEnd();
  const fresh = (x: string) => { const s = start(x).trimEnd(); return t.endsWith(s) && /(^|[.,!?;]\s+|\n)$/.test(t.slice(0, t.length - s.length)); };
  if (!idea.endsWith("…") && fresh(idea)) return text;
  const unused = ideas.find((x) => x.endsWith("…") && fresh(x));
  if (unused) t = t.slice(0, t.length - start(unused).trimEnd().length).trimEnd();
  if (!t) return start(idea);
  return t + (/[.,!?;:…]$/.test(t) ? " " : /^[a-z]/.test(idea) ? ", " : ". ") + start(idea);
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
  const more = moreOf(b) && sentences(current(b, "c2.moreLooks"))[0];
  if (more) out.push({ title: more.charAt(0).toUpperCase() + more.slice(1).replace(/[.]$/, ""), tag: VALUE_TAG[moreOf(b)] ?? "Little things" });
  const how = sentences(current(b, "c2.known.how"))[0];
  if (how) out.push({ title: how.charAt(0).toUpperCase() + how.slice(1).replace(/[.]$/, ""), tag: "Little things" });
  for (const a of AREAS5) {
    const s = sentences(str(b, `c4.rest.${a.id}.a1`))[0];
    if (s) out.push({ title: s.replace(/[.]$/, ""), tag: tags[a.id] });
  }
  const w = sentences(str(b, "c4.work.w1"))[0];
  if (w) out.push({ title: w.replace(/[.]$/, ""), tag: "Work" });
  // What it takes, most weeks, unless they already do it. One without a part of life is asked for one when it's chosen.
  for (const d of doneBy(b)) {
    const s = d.now !== "Already" && sentences(d.does)[0];
    if (s) out.push({ title: s.charAt(0).toUpperCase() + s.slice(1).replace(/[.]$/, ""), tag: d.part });
  }
  const later = sentences(current(b, "c4.later"))[0];
  if (later) out.push({ title: later.charAt(0).toUpperCase() + later.slice(1).replace(/[.]$/, ""), tag: "People" });
  const seen = new Set<string>();
  return out.filter((g) => !seen.has(g.title) && seen.add(g.title));
}

/** What a goal is on the way to, if it's something they said they'd have to do most weeks. */
const leadsTo = (title: string) => {
  const same = (x: string) => x.toLowerCase().replace(/[.]$/, "");
  return (d: Done) => !!d.t && !!d.does && same(sentences(d.does)[0] ?? "") === same(title);
};
export function goalLeadsTo(b: Book, title: string): string[] {
  return doneBy(b).filter(leadsTo(title)).map((d) => `I’ve ${d.t}`);
}
/** What "choose three" lists: the options, their own, and any of their three made smaller since. */
export function threeOptions(b: Book): Goal[] {
  const seen = new Set<string>();
  return [...goalOptions(b), ...list<Goal>(b, "c6.own"), ...goals(b)].filter((g) => !seen.has(g.title) && seen.add(g.title));
}

/** A goal as it is printed in a list. One that began as "Instead, I'll…" was written to read on from that. */
export const capital = (t = ""): string => t.charAt(0).toUpperCase() + t.slice(1);

/** How many lines page 23 has for what they could do. */
export const COULD_ROWS = 16;

/** What page 23 lists to ring three from. If there's more than the page holds, the ones they've ringed are never the ones left off. */
export function couldDo(b: Book): Goal[] {
  const all = threeOptions(b);
  const chosen = new Set(goals(b).map((g) => g.title));
  let spare = COULD_ROWS - chosen.size;
  return all.length <= COULD_ROWS ? all : all.filter((g) => chosen.has(g.title) || spare-- > 0);
}

/** Things to think about while the list is still wide. They're kinds of thing, not parts of life: those wait for Part VI. */
export const NUDGES = ["Something to finish", "to start", "to learn", "someone to see more of", "somewhere to go", "something to sort out", "something just for fun"];

/** What a goal has reached by each season check-in, the last being December: what they wrote on page 24. */
export const milestones = (b: Book, season: number): string[] =>
  goals(b).map((_, i) => current(b, `c7.plan.${i}.${season < 2 ? `s${season}` : "dec"}`).trim()).filter(Boolean);

/** What was written for a goal they've taken out, kept in case they choose it again. Its place in each path is "#". */
interface Aside { title: string; answers: Record<string, unknown>; crossings: Book["crossings"] }

/**
 * Change their three. A goal's plan, sureness and first step are stored by its
 * place (c6.plan.0…, c7.plan.0…), so they all move
 * with the goal. A goal taken out has its writing kept aside, and gets it back
 * if it's chosen again.
 */
export function chooseThree(b: Book, next: Goal[]): Book {
  const before = goals(b).map((g) => g.title);
  const three = next.filter((g, i) => next.findIndex((x) => x.title === g.title) === i).slice(0, 3);
  const place = (title: string) => three.findIndex((g) => g.title === title);
  const kept = list<Aside>(b, "c6.aside");
  const back = kept.filter((a) => place(a.title) >= 0);
  const out: Aside[] = before.filter((t) => place(t) < 0).map((title) => ({ title, answers: {}, crossings: {} }));
  const outFor = (title: string) => out.find((a) => a.title === title)!;

  const move = <V>(from: Record<string, V>, aside: "answers" | "crossings"): Record<string, V> => {
    const to: Record<string, V> = {};
    for (const [path, v] of Object.entries(from)) {
      const m = /^(c6\.plan|c7\.plan|c6\.honest|c7\.first)\.(\d+)\.(.+)$/.exec(path);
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

  const aside = [...kept.filter((a) => !back.includes(a)), ...out].filter((a) => Object.keys(a.answers).length);
  return set(set(moved, "c6.three", three), "c6.aside", aside);
}

/** Swap one of their three for the smaller version, and keep it as an option of their own. */
export function takeSmaller(b: Book, i: number, title: string): Book {
  if (goals(b).some((x) => x.title === title)) return b;
  const g = { ...goals(b)[i], title };
  const own = list<Goal>(b, "c6.own");
  const next = set(b, "c6.three", goals(b).map((x, j) => (j === i ? g : x)));
  return set(own.some((x) => x.title === title) ? next : set(next, "c6.own", [...own, g]), `c6.honest.${i}.score`, "");
}

/** What's on the list and not ringed: it waits. Nothing waits until they've chosen, or the page would rule things out for them. */
export function notThisYear(b: Book): Goal[] {
  const chosen = new Set(goals(b).map((g) => g.title));
  return chosen.size ? threeOptions(b).filter((g) => !chosen.has(g.title)) : [];
}

/** Scene candidates for the board, from their 2031 writing. */
export function sceneOptions(b: Book): Scene[] {
  const out: Scene[] = [];
  for (const d of doneBy(b)) if (d.t) out.push({ words: shortLabel(d.t), full: `I’ve ${d.t}`, group: "What you’ve done" });
  for (const id of ["morning", "daytime", "evening", "night"])
    for (const s of sentences(str(b, `c4.weekday.${id}.text`))) out.push({ words: shortLabel(s), full: s, group: "Your ordinary weekday" });
  for (const a of AREAS5)
    for (const s of sentences(str(b, `c4.rest.${a.id}.a1`))) out.push({ words: shortLabel(s), full: s, group: "The rest of your life" });
  return out;
}

/** How other people see them, as chips for Chapter IV. */
export function strengths(b: Book): string[] {
  return [...things(current(b, "c2.others.come")), ...["message", "friends", "work", "easy"].map((k) => current(b, `c2.comeTo.${k}`))]
    .map((x) => x.trim().replace(/[.]$/, "")).map((x) => x.charAt(0).toUpperCase() + x.slice(1))
    .filter(Boolean);
}

export function valueOptions(b: Book): string[] {
  return [...VALUES, ...list<string>(b, "c2.ownValues")];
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
    text[id].push(str(b, `c4.rest.${a}.a1`), str(b, `c4.rest.${a}.a2`), str(b, `c1.living.${a}.a1`), str(b, `c1.living.${a}.a2`));
    const f = str(b, `c1.living.${a}.felt`);
    if (f) felt[id] = f;
  }
  // Never the hard part ("c1.hard."): nothing repeats it outside its own page.
  text.wellbeing.push(...leaving(b).map((l) => l.instead ?? ""), ...littleBetter(b).map((l) => l.t), ...littleWorse(b).map((l) => l.t));
  for (const d of doneBy(b)) if (d.part) text[TAG_TO_LIFE[d.part]].push(d.t && `I’ve ${d.t}`, d.does && `I ${d.does}`);
  text.connections.push(current(b, "c4.later"));
  text.purpose.push(str(b, "c4.work.w1"), str(b, "c4.work.w2"), saidAtWork(b));
  text.connections.push(...rows<{ name: string; line: string }>(b, "c1.people").map((p) => (p ? `${p.name} ${p.line}` : "")), str(b, "c4.become.people"), str(b, "c7.corner.name"));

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

// ---------- the calendar, pages 28 and 29

/** Something the year already holds: a day, or the first and last of a few. It can be ringed with nothing written by it. */
export interface Held { date: string; to?: string; label: string }

export const held = (b: Book): Held[] => list<Held>(b, "c6.dates").filter((d) => !!d?.date).map((d) => ({ ...d, label: d.label ?? "" }));

/** A month's own, first to last. */
export const heldIn = (b: Book, i: number, all: Held[] = held(b)): Held[] =>
  all.filter((d) => d.date.startsWith(`${b.year}-${String(i + 1).padStart(2, "0")}-`)).sort((x, y) => x.date.localeCompare(y.date) || (x.to ?? x.date).localeCompare(y.to ?? y.date));

/** The months they've ringed as having room in them. */
export const roomy = (b: Book): number[] => list<number>(b, "c6.room").filter((m) => m >= 0 && m < 12);

/** "9", or "9–27". */
export const heldDays = (d: Held): string => (d.to && d.to !== d.date ? `${Number(d.date.slice(8))}–${Number(d.to.slice(8))}` : String(Number(d.date.slice(8))));
