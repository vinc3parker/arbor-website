import { current, str, type Book } from "./book.ts";
import { listedBefore, fiveBefore, months, things } from "./derive.ts";

// How much each space in the book holds (docs/arbor-year.md, "How much a space holds"). The pages set their writing with
// this and the slips stop at it, so nothing can be written that the page won't show.

/** A space on a page: how wide its lines are, how many, and the size of the writing when there's plenty of room. */
export interface Space {
  w: number;
  n?: number;
  size?: number;
  line?: number;
  /** The most it takes, where running to the edges would be too much. */
  most?: number;
}

// ---------- the handwriting

/** Newsreader italic, in thousandths of an em. The same at every size. */
const WIDE: Record<string, number> = {};
for (const [chars, w] of [
  ["'", 190], [" .,’‘", 236], ["jl!i", 280], ["f", 275], ["t", 318], ["sI-·", 345], ["cre", 396], ["zJ?“”\"", 425], ["obgqvky", 478], ["adhpnux–", 535],
  ["0123456789FLPS", 582], ["7…EBRTZ", 650], ["wVACXYK&", 697], ["DGHNOQU", 765], ["m", 768], ["MW—", 945],
] as [string, number][]) for (const c of chars) WIDE[c] = w / 1000;

/** What a letter takes up on average in ordinary writing, spaces and all. */
const LETTER = 0.39;

const wide = (word: string): number => {
  let sum = 0;
  for (const c of word) sum += WIDE[c] ?? WIDE[c.normalize("NFD")[0]] ?? (c.codePointAt(0)! > 0x2000 ? 1.05 : 0.6);
  return sum;
};

/** How writing falls on lines `em` wide: how many it takes, how far along the last one it gets, and the furthest any does. */
export function lay(text: string, em: number): { rows: number; end: number; most: number } {
  let rows = 0;
  let end = 0;
  let most = 0;
  for (const p of text.split("\n")) {
    rows++;
    end = 0;
    for (const word of p.split(" ")) {
      const w = wide(word);
      if (end > 0 && end + w > em) { rows++; end = 0; }
      if (w <= em) end += w;
      else for (const c of word) { const x = wide(c); if (end + x > em) { rows++; end = 0; } end += x; } // too long for any line
      most = Math.max(most, end);
      end += WIDE[" "];
    }
    end -= WIDE[" "];
  }
  return { rows, end, most };
}

// ---------- fitting it

/** The sizes writing goes through as there's more of it, biggest first: how big, and how far apart the lines are. */
function sizes({ size = 17, line = 26 }: Space): [number, number][] {
  if (line < 26) return [[size, line], [14, line], [13, line], [11.5, 13]];
  return [[size, line], ...(line > 26 ? [[size * 0.8, line], [17, 24]] as [number, number][] : []), [14.5, line > 26 ? 20 : 26], [13, 19.5], [11.5, 13]];
}

const em = (w: number, font: number) => (w / font) * 0.985; // a hair of give, for how letters sit together
const down = (s: Space, gap: number) => Math.floor(((s.n ?? 1) * (s.line ?? 26)) / gap + 0.01);

/** The biggest size it fits at, or the smallest there is. */
export function sized(text: string, s: Space): [number, number] {
  const all = sizes(s);
  return all.find(([font, gap]) => lay(text, em(s.w, font)).rows <= down(s, gap)) ?? all.at(-1)!;
}

/** Letters left in so many lines. Below nothing, it's too long. */
function leftIn(text: string, w: number, rows: number): number {
  const { rows: used, end } = lay(text, w);
  return ((rows - used) * w + w - end) / LETTER;
}

/** Letters left before the edge of the paper, once the writing is as small as it goes. */
function toEdge(text: string, s: Space): number {
  const [font, gap] = sizes(s).at(-1)!;
  return leftIn(text, em(s.w, font), down(s, gap));
}
/** Letters left for them to write in a space. */
export const left = (text: string, s: Space): number => Math.min((s.most ?? Infinity) - text.length, toEdge(text, s));

/** As much of it as passes, ending on a whole word and "…" if some had to go. */
export function shorten(text: string, passes: (t: string) => boolean): string {
  if (passes(text)) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (passes(`${text.slice(0, mid).trimEnd()}…`)) lo = mid; else hi = mid - 1;
  }
  const cut = text.slice(0, lo);
  const words = cut.replace(/[\s,;:.]+\S*$/, "");
  const kept = (/\s/.test(text[lo] ?? " ") ? cut : words.length > lo * 0.6 ? words : cut).replace(/[\s,;:.]+$/, "");
  return kept ? `${kept}…` : "";
}

/** For a space, as it goes on the page. */
export const clip = (text: string, s: Space): string => shorten(text, (t) => toEdge(t, s) >= 0);
/** For a set number of lines at one size, where a page repeats something written elsewhere. */
export const cut = (text: string, w: number, font: number, rows: number): string => shorten(text, (t) => leftIn(t, em(w, font), rows) >= 0);
export const linesOf = (text: string, w: number, font: number): number => lay(text, em(w, font)).rows;

/** A crossed-out line and the one beside it. The new one is always whole; the old one gives way if it must. */
export function beside(was: string, now: string, s: Space): [string, string] {
  const kept = clip(now, s);
  return [shorten(was, (t) => toEdge(`${t} ${kept}`, s) >= 0), kept];
}

/** A few names in bubbles on one row, `w` wide: the biggest writing that keeps them on it. */
export const BUBBLE = { pad: 10, gap: 7 };
export function bubbled(names: string[], w: number): number {
  const all = [14.5, 13.5, 12.5, 11.5, 10.5];
  const wideAt = (font: number) => names.reduce((x, t) => x + (lay(t, Infinity).most * font) / 0.985 + BUBBLE.pad * 2 + 3, BUBBLE.gap * (names.length - 1));
  return all.find((font) => wideAt(font) <= w) ?? all.at(-1)!;
}

/** Something ticked off the bucket list, beside its box. */
export const TICKED: Space = { w: 410, most: 80 };

// ---------- the spaces

export const GOAL: Space = { w: 310, size: 18 };
export const VALUE: Space = { w: 180, most: 28 };
/** Someone close to them. Five ages share a row, so it's a name and not a sentence: two short lines of it. */
export const PERSON: Space = { w: 205, most: 18 };
/** Something they're leaving in the year behind them, on page 29. */
export const LEAVE: Space = { w: 435, size: 20 };
/** A stop on the way back from one of their three: December, September, March, then the first step. Two to a page. */
export const STOP: Space = { w: 205, n: 3, size: 15.5, line: 23, most: 90 };
export const COULD: Space = { w: 403, size: 16.5, line: 24 };
/** A month's lines are shorter with a photo beside them. */
export const MONTH: Space = { w: 347, n: 4, size: 15.5, line: 21 };
export const monthWide = (photo?: string): number => (photo ? 240 : MONTH.w);
/** The front of a board tile. */
export const TILE: Space = { w: 116, n: 4, most: 48 };

/** The back of a board tile sets itself: 122 × 122, at one of these sizes. */
export const BACK = { w: 121, sizes: [[13, 17.5], [11.5, 15], [10.5, 13]] as [number, number][], h: 122 };
export const backLeft = (text: string): number => leftIn(text, em(BACK.w, 10.5), Math.floor(BACK.h / 13));
export function backSized(text: string): [number, number] {
  return BACK.sizes.find(([font, gap]) => linesOf(text, BACK.w, font) <= Math.floor(BACK.h / gap)) ?? BACK.sizes.at(-1)!;
}

const SPACES: [RegExp, Space][] = [
  [/^c1\.name\.title$/, { w: 435, n: 2, size: 29, line: 42, most: 80 }],
  [/^c1\.name\.sentence$/, { w: 435, n: 3, size: 20, line: 32, most: 240 }],
  [/^c1\.months\./, MONTH],
  [/^c1\.remember\.\d\.text$/, { w: 397 }],
  [/^c1\.remember\.\d\.why$/, { w: 397, n: 2, size: 16 }],
  [/^c1\.people\.\d\.name$/, { w: 133 }],
  [/^c1\.people\.\d\.line$/, { w: 296, size: 16 }],
  [/^c1\.proud\.\d\.did$/, { w: 443, n: 3 }],
  [/^c1\.proud\.\d\.took$/, { w: 443, size: 16 }],
  [/^c1\.proudSays$/, { w: 443, n: 3 }],
  [/^c1\.little\./, { w: 174, n: 2, size: 15.5 }],
  [/^c1\.(lifted|wore)\.what$/, { w: 443, n: 4 }],
  [/^c1\.hard\.friend$/, { w: 443, n: 4, size: 18, line: 28 }],
  [/^c1\.hard\./, { w: 443, n: 14, size: 18, line: 28 }],
  [/^c1\.living\./, { w: 443, size: 16 }],
  [/^c1\.taught\./, { w: 415, n: 3, size: 20, line: 32, most: 240 }],

  [/^c2\.portrait$/, { w: 435, n: 4, size: 21, line: 32, most: 300 }],
  [/^c2\.more(When|Kept)$/, { w: 443, n: 3, size: 20, line: 32, most: 240 }],
  [/^c2\.moreLooks$/, { w: 443, n: 3, size: 20, line: 32, most: 160 }], // it can become a goal
  // Two lines each once there are five values, so that's what it takes however many there are.
  [/^c2\.lived\./, { w: 214, n: 2, size: 16 }],
  [/^c2\.comeTo\./, { w: 443 }],
  [/^c2\.self\.notice$/, { w: 443, n: 3 }],
  [/^c2\.self\./, { w: 214, n: 5, size: 16 }],
  [/^c2\.others\.who$/, { w: 230, size: 18 }],
  [/^c2\.others\.(thank|tease)$/, { w: 443, n: 2 }],
  [/^c2\.others\./, { w: 443, n: 3 }],
  [/^c2\.room\./, { w: 443, n: 3 }],
  [/^c2\.known\.how$/, { w: 443, n: 3, most: 160 }], // it can become a goal
  [/^c2\.known\./, { w: 443, n: 3, size: 20, line: 32, most: 240 }],

  [/^c4\.scene\.purpose$/, { w: 435, n: 3 }],
  [/^c4\.scene\./, { w: 435, n: 2 }],
  [/^c4\.sentence$/, { w: 443, n: 2, size: 24, line: 36, most: 240 }],
  [/^c4\.weekday\.night\./, { w: 367, n: 2 }],
  [/^c4\.weekday\./, { w: 367, n: 3 }],
  [/^c4\.later$/, { w: 435, most: 160 }], // it can become a goal
  [/^c4\.become\.kind$/, { w: 443, size: 16 }],
  [/^c4\.become\.someone\./, { w: 317, size: 16 }],
  [/^c3\.(work|become)\./, { w: 443, n: 2, size: 16 }],
  [/^c4\.rest\./, { w: 443, size: 16 }],
  [/^c5\.see\./, { w: 435, n: 2, size: 16 }],
  [/^c4\.letter\.body$/, { w: 443, n: 5 }],
  [/^c4\.letter\.worry$/, { w: 443, n: 2 }],
  [/^c4\.letter\.advice$/, { w: 443, n: 3 }],

  [/^c6\.yearFor$/, { w: 443, n: 2, size: 25, line: 38, most: 110 }], // it's in the middle of the board too
  [/^c6\.honest\.\d\.smaller$/, GOAL],
  [/^c6\.leave\.\d\.t$/, LEAVE],
  [/^c6\.leave\./, { w: 321, size: 16.5 }],
  [/^c7\.(plan\.\d\.(dec|s0|s1)|first\.\d\.step)$/, STOP],
  [/^c7\.plan\.\d\.week$/, { w: 296, size: 16, line: 22, most: 60 }],
  [/^c7\.plan\.\d\.least$/, { w: 420, size: 16.5, most: 70 }],
  [/^c6\.plan\.\d\.why$/, { w: 407, n: 2, size: 16, line: 23, most: 130 }],

  [/^c6\.(work|scenes)\.\d\.words$/, TILE],

  [/^c7\.(tues|stop|sign)$/, { w: 443, n: 2 }],
  [/^c7\.corner\.name$/, { w: 443, most: 40 }],
  [/^notes\./, { w: 443, n: 23, most: 2000 }],
];

export const spaceFor = (path: string): Space => SPACES.find(([at]) => at.test(path))?.[1] ?? { w: 443 };

/** A space as it is in this book, where what's beside it changes how much there is. */
export function spaceIn(b: Book, path: string): Space {
  const s = spaceFor(path);
  const month = /^c1\.months\.(\d+)\./.exec(path);
  if (month) return { ...s, w: monthWide(months(b)[Number(month[1])]?.photo) };
  if (path.startsWith("c1.hard.") && listedBefore(b)) return { w: 214, n: 2, size: 16 };
  if (path.startsWith("c4.weekday.") && fiveBefore(b)) return { ...s, n: 2, size: 16 };
  // A two-year line has what it's on the way to printed over it, so it's one line.
  // Books from before 23 December have what each proud thing took under it.
  if (path === "c1.proudSays" && [0, 1, 2].some((i) => current(b, `c1.proud.${i}.took`))) return { ...s, n: 2 };
  const proud = /^(c1\.proud\.\d)\.did$/.exec(path);
  return proud && current(b, `${proud[1]}.took`) ? { ...s, n: 2 } : s;
}

/** What stands in for a crossed-out line, so there's always some of it to see. */
const STRUCK = "Crossed out… ";

/** Letters left where this path is written, if it said this. `crossing` is for writing beside a line that's dried. */
export function leftAt(b: Book, path: string, text: string, crossing = false): number {
  const s = spaceIn(b, path);
  const most = (s.most ?? Infinity) - text.length;
  if (/^c5\.scenes\.\d\.full$/.test(path)) return backLeft((crossing ? STRUCK : "") + text);
  // What the page puts round it. A month allows for being called quiet, so pressing that never pushes a word out.
  const on = crossing ? STRUCK + text
    : path.startsWith("c1.months.") ? ["A quiet month", ...things(text)].join(" · ")
    : /^(c1\.(proudSays|(lifted|wore)\.what)|c2\.others\.come)$/.test(path) ? things(text).join(" · ")
    : /\.strt$/.test(path) && str(b, path.slice(0, -1)) ? `${str(b, path.slice(0, -1))}: ${text}`
    : text;
  return Math.min(most, toEdge(on, s));
}

/**
 * What a change to a line leaves there: all of it if there's room, or as much of what they added as fits. Taking words
 * out always works, even from a line that's too long.
 */
export function take(was: string, now: string, room: (t: string) => number): { text: string; caret?: number } {
  if (now.length < was.length || room(now) >= 0 || room(now) >= room(was)) return { text: now };
  let p = 0;
  while (p < was.length && p < now.length && was[p] === now[p]) p++;
  let e = 0;
  while (e < was.length - p && e < now.length - p && was[was.length - 1 - e] === now[now.length - 1 - e]) e++;
  const added = now.slice(p, now.length - e);
  const after = now.slice(now.length - e);
  let lo = 0;
  let hi = added.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (room(now.slice(0, p) + added.slice(0, mid) + after) >= 0) lo = mid; else hi = mid - 1;
  }
  if (/[\uD800-\uDBFF]/.test(added[lo - 1] ?? "")) lo--; // never half an emoji
  return { text: now.slice(0, p) + added.slice(0, lo) + after, caret: p + lo };
}

// ---------- pages 26 and 27: what each month already holds

/** Four lines to a month, one to a thing. The days are printed before it, in the small letters. */
export const HELD = { w: 201, font: 14.5, rows: 4 };

const besides = (days: string) => HELD.w - days.length * 7.3 - 8;
/** What's on, as much of it as its line has room for. */
export const heldLine = (days: string, label: string): string => cut(label, besides(days), HELD.font, 1);
/** Letters left on it. */
export const heldLeft = (days: string, label: string): number => leftIn(label, em(besides(days), HELD.font), 1);
/** Something they wrote earlier, short enough to go by a day: whole words from the front, not left hanging on a small one. */
export function forDay(text: string, days: string): string {
  const words = text.trim().split(/[.!?](?:\s|$)/)[0].split(/\s+/);
  const all = words.length;
  while (words.length > 1 && heldLeft(days, words.join(" ")) < 0) words.pop();
  while (words.length > 2 && words.length < all && /^(a|an|the|and|or|but|to|of|in|on|at|for|with|by|from|while|when|if|as|so|i|we|my|our|his|her|their|before|until|about|is|it)$/i.test(words[words.length - 1])) words.pop();
  const out = words.join(" ").replace(/[,;:]$/, "");
  return out.charAt(0).toUpperCase() + out.slice(1);
}
