import { current, isDry, list, rows, set, str, type Book } from "./book.ts";
import { AREAS5, DAYS, LITTLE_PARTS, MAP, VALUES } from "./content.ts";

// Things worked out from what someone has written: never written for them.
// No AI anywhere (docs/arbor-year.md §11.4): every line is their own words.

/** One of their three. `four` is which of the four things they value most (page 23) it's for, by its place, or -1 for none of them. */
export interface Goal { title: string; tag: string; four?: number }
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
/** How many there'll be. Two is enough, and so is one, so it's three until the part is finished and then as many as there are. */
const howMany = (b: Book) => (isDry(b, "c6.three") && goals(b).length) || 3;
/** What page 30 and the sheet for the fridge are called. */
export const theyHappen = (b: Book): string => `In ${b.year}, ${["this happens", "these two happen", "these three happen"][howMany(b) - 1]}`;
/** What page 31 makes room for. */
export const roomForThem = (b: Book): string => ["it", "the two", "the three"][howMany(b) - 1];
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

/** The part of life a goal is from, as the map names it. */
export const areaOf = (g?: Goal): string => MAP.find((m) => m.tag === g?.tag)?.name ?? "";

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
export type Leaving = { t: string; /** For a habit, what sets it off: that stays, and only what they do about it goes. */ when?: string; gave?: string; instead?: string };
export const leaving = (b: Book): Leaving[] => rows<Leaving>(b, "c6.leave").slice(0, 2).map((l) => ({ ...l, t: l?.t ?? "" }));

/** Something they tend to do, and what sets it off, each put so it carries on a sentence: "When …, I …". */
export type Habit = { when: string; does: string };
export const habitSays = (h: Habit): string => `When ${h.when}, I ${h.does}`;
/** Books from before 28 December have one open line for what they notice on page 13. Ones with it written keep it. */
export const noticedBefore = (b: Book): boolean => !!current(b, "c2.self.notice").trim();
/** The habit they noticed on page 13. An older book's line is one too, if it was put that way. */
export function habit(b: Book): Habit | undefined {
  const old = /^when\s+([^.!?\n]+?),\s*I\s+([^.!?\n]+)[.!]?$/i.exec(current(b, "c2.self.notice").trim());
  const [when, does] = (old ? [old[1], old[2]] : noticedBefore(b) ? ["", ""] : [current(b, "c2.tend.when"), current(b, "c2.tend.do")]).map((t) => t.trim().replace(/[\s,;:.…]+$/, ""));
  const small = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  const h = {
    when: when.replace(/^when\s+/i, "").replace(/^(someone|something|things|people|everyone|nobody|there|my|the|an?|it|he|she|they|we|you|work)\b.*/i, small),
    does: small(does.replace(/^(I\s+)?(tend to\s+)?/i, "")),
  };
  return h.when && h.does ? h : undefined;
}
/** How they'll help themselves do something else instead: one small thing, and a day in the week after they wrote it. */
export const firstTime = (b: Book): { day: string; what: string } => ({ day: str(b, "c6.first.day"), what: current(b, "c6.first.what").trim() });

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
  const later = sentences(current(b, "c4.later"))[0];
  if (later) out.push({ title: later.charAt(0).toUpperCase() + later.slice(1).replace(/[.]$/, ""), tag: "People" });
  const seen = new Set<string>();
  return out.filter((g) => !seen.has(g.title) && seen.add(g.title));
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

/** The month one of their three starts in, from page 30 (January is 0). -1 if they haven't said. */
export const startsIn = (b: Book, i: number): number => MONTH_NAMES.indexOf(str(b, `c6.plan.${i}.start`));
/** What's on one of their three's path: the goal, then three steps, each simpler than the one before. It had September and March on it (`s1`, `s0`) until 30 December 2026. */
export type Stop = "dec" | "way" | "week" | "first" | "s1" | "s0";
/** Where a stop is kept. The goal is written on page 30, so it's kept with Part VI. */
export const stopPath = (i: number, s: Stop): string => (s === "first" ? `c7.first.${i}.step` : `${s === "dec" ? "c6" : "c7"}.plan.${i}.${s}`);
/** The path in the order it's drawn and asked in. A book that was finished with the old one keeps it, so nothing they wrote goes from the page. */
export function stops(b: Book, i: number): [Stop, Stop, Stop, Stop] {
  const has = (s: Stop) => !!current(b, stopPath(i, s)).trim();
  return b.dry.c7 && !has("way") && (has("s1") || has("s0")) ? ["dec", "s1", "s0", "first"] : ["dec", "way", "week", "first"];
}
/** Whether a goal is written as something that's already so: "I've run the Bristol half". They all were until 30 December 2026. They're under "By December", and the rest finish "This year I will". */
export const saidAsDone = (goal: string): boolean => /^(I|we|my|our)\b/i.test(goal.trim());

/** What their three have reached by each season check-in: the goal in December, and what a book with the old path says about the other two. */
export const milestones = (b: Book, season: number): string[] => {
  const s = (["s0", "s1", "dec"] as const)[season];
  return goals(b).map((_, i) => (stops(b, i).includes(s) ? current(b, stopPath(i, s)).trim() : "")).filter(Boolean);
};

/** What one of them does in the week, or a piece of their perfect normal day to have in it already. `from` is what it says beside the first of its days. */
export interface InWeek { k: string; no: string; path: string; name: string; says: string; from: string }
/** "Run three times, before work", written on each of the three days it's done, is "Run, before work". Only when the days say it for them. */
export function onItsDay(text: string, days: number): string {
  const n = ["", "once", "twice", "three", "four", "five", "six", "seven"][days];
  if (!n) return text;
  const count = days < 3 ? n : `(?:${n}|${days})\\s+times`;
  const short = text.replace(new RegExp(`(?:,\\s*)?\\b${count}(?:\\s+(?:a|per|each|every)\\s+week)${days < 3 ? "" : "?"}\\b`, "i"), "").replace(/^[\s,]+/, "").replace(/\s+(?=[\s,.])/g, "").trim();
  return short !== text && short.length > 2 ? capital(short) : text;
}
/** An ordinary week: what's on each day, and what's on all of them or hasn't got one yet. */
export function ordinaryWeek(b: Book): { days: InWeek[][]; daily: InWeek[]; any: InWeek[] } {
  const three = goals(b);
  const all: (InWeek & { on: string[] })[] = (three.length ? three : [undefined]).map((g, i) => {
    const m = startsIn(b, i);
    const path = stopPath(i, "week");
    const goal = current(b, stopPath(i, "dec")).trim();
    return { k: `days.${i}`, no: `${i + 1}`, path, name: g?.title ?? "My first", says: current(b, path).trim() || capital(goal && !saidAsDone(goal) ? goal : g?.title), from: m > 0 ? `from ${MONTH_NAMES[m]}` : "", on: list<string>(b, `c7.plan.${i}.days`) };
  });
  all.push({ k: "tues", no: "", path: "c7.tues", name: "Something from my perfect normal day", says: current(b, "c7.tues").trim(), from: "from my perfect day", on: list<string>(b, "c7.tuesDays") });
  const has = (x: { on: string[]; says: string }, d: string) => !!x.says && x.on.length < DAYS.length && x.on.includes(d);
  const shown = new Set<string>();
  const days = DAYS.map((d) => all.filter((x) => has(x, d)).map(({ on, ...x }) => {
    const first = !shown.has(x.k);
    shown.add(x.k);
    return { ...x, says: onItsDay(x.says, on.length), from: first ? x.from : "" };
  }));
  const rest = (keep: (n: number) => boolean) => all.filter((x) => !shown.has(x.k) && keep(x.on.length)).map(({ on, ...x }) => ({ ...x, says: on.length ? onItsDay(x.says, on.length) : x.says }));
  return { days, daily: rest((n) => n > 0), any: rest((n) => !n) };
}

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

// ---------- the calendar, pages 26 to 29

/** The little drawings that go on a day (book/Marks.tsx). The first eight are for their own days, the rest are printed. */
export type Mark = "cake" | "plane" | "rings" | "heart" | "glass" | "pen" | "flag" | "boot" | "pan" | "flower" | "egg" | "sun" | "tie" | "pumpkin" | "spark" | "tree" | "gift";

/** Something the year already holds: a day, or the first and last of a few. It can be marked with nothing written by it. A birthday's label is whose it is. */
export interface Held {
  date: string;
  to?: string;
  label: string;
  /** It's what they didn't want to leave until later (page 20), given a day. */
  later?: true;
  mark?: Mark;
}

export const held = (b: Book): Held[] => list<Held>(b, "c6.dates").filter((d) => !!d?.date).map((d) => ({ ...d, label: d.label ?? "" }));

/** The part of the day in five years that they ringed because it could start this year (page 21), as they wrote it. */
export const couldStart = (b: Book): string => {
  const at = str(b, "c4.start");
  return ["morning", "daytime", "evening"].includes(at) ? current(b, `c4.weekday.${at}.text`).trim() : "";
};

/**
 * That Tuesday, in pieces small enough to have in a week now: "a run by the river", "coffee on the way back". The part
 * they said could start this year (page 21) comes first, on its own.
 */
export function ofThatDay(b: Book): { start: string[]; rest: string[] } {
  const at = couldStart(b) && str(b, "c4.start");
  const seen = new Set<string>();
  const bits = (part: string) => sentences(current(b, `c4.weekday.${part}.text`)).flatMap((s) => s.split(/[,;]\s+(?:and\s+|then\s+)?/)).map((x) => x.trim().replace(/[.!]$/, ""))
    .filter((x) => x.includes(" ") && x.length <= 60 && !seen.has(x) && seen.add(x)).map((x) => x[0].toUpperCase() + x.slice(1));
  const start = at ? bits(at).slice(0, 4) : [];
  return { start, rest: ["morning", "daytime", "evening"].filter((p) => p !== at).flatMap(bits).slice(0, 6 - start.length) };
}

/** What they didn't want to leave until later, until it has a day in the year. */
export const waiting = (b: Book): string => (held(b).some((d) => d.later) ? "" : current(b, "c4.later").trim());

/** A month's own, first to last. */
export const heldIn = (b: Book, i: number, all: Held[] = held(b)): Held[] =>
  all.filter((d) => d.date.startsWith(`${b.year}-${String(i + 1).padStart(2, "0")}-`)).sort((x, y) => x.date.localeCompare(y.date) || (x.to ?? x.date).localeCompare(y.to ?? y.date));

// Before the days had marks, a birthday was a line like any other: "Dad's birthday".
const BIRTHDAY = /[’']s birthday$/i;
export const markOf = (d: Held): Mark => d.mark ?? (d.later ? "boot" : BIRTHDAY.test(d.label.trim()) ? "cake" : "flag");
/** What's written on the day itself. A cake says it's a birthday, so that's only whose. */
export const onDay = (d: Held): string => (markOf(d) === "cake" ? d.label.trim().replace(BIRTHDAY, "") : d.label.trim());
/** The same in full, for anywhere there's no cake beside it: "Dad's birthday". */
export const dateTitle = (d: Held): string => (markOf(d) === "cake" && onDay(d) ? `${onDay(d)}’s birthday` : d.label.trim());

/** Their people, by the names they've written, to remember the birthdays of. */
export function peopleNamed(b: Book): string[] {
  const all = ["c4.date.people", "c1.people"].flatMap((k) => list<{ name?: string }>(b, k)).map((p) => p?.name?.trim() ?? "").filter((n) => n && n.length <= 18);
  return all.filter((n, i) => all.findIndex((x) => x.toLowerCase() === n.toLowerCase()) === i);
}

/** "9", or "9–27". */
export const heldDays = (d: Held): string => (d.to && d.to !== d.date ? `${Number(d.date.slice(8))}–${Number(d.to.slice(8))}` : String(Number(d.date.slice(8))));
