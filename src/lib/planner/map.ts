import { current, isDry, list, set, type Book } from "./book.ts";
import { MAP } from "./content.ts";
import { lay, shorten } from "./room.ts";

// The map on pages 18 and 19 (docs/arbor-year.md, Part III): what they hope for in each part of life, up to three to a
// part, and up to two more off each of those. A part is kept as lines of text, `c3.life.<part>`: a hope to a line, and
// what branches off it on the lines after, each begun with a tab.

/** Something on the map. `line` is which line of its part it is, which never changes once the ink's dry. */
export interface Twig { t: string; line: number; was?: string }
export interface Hope extends Twig { off: Twig[] }

export const MOST_HOPES = 3;
export const MOST_OFF = 2;
/** The most letters each takes. Short enough that all of them, full, still fit the page. */
export const LETTERS = { hope: 32, off: 24 };

const pathOf = (i: number) => `c3.life.${MAP[i].id}`;
export const linePath = (i: number, line: number): string => `${pathOf(i)}.${line}`;

/** One part of the map, with any crossed-out lines replaced. */
export function branches(b: Book, i: number): Hope[] {
  const out: Hope[] = [];
  current(b, pathOf(i)).split("\n").filter((x) => x.trim()).forEach((x, line) => {
    const c = b.crossings[linePath(i, line)];
    const one: Twig = { t: c ? c.replacement : x.trim(), line, ...(c && { was: c.original }) };
    const on = out.at(-1);
    if (x.startsWith("\t") && on) on.off.push(one); else out.push({ ...one, off: [] });
  });
  return out;
}

const clean = (t: string) => t.replace(/\s+/g, " ").trim();
export const putBranches = (b: Book, i: number, all: Hope[]): Book =>
  set(b, pathOf(i), all.flatMap((h) => [clean(h.t), ...h.off.map((o) => clean(o.t)).filter(Boolean).map((t) => `\t${t}`)]).filter((t) => t.trim()).join("\n"));

/** Which one is being written: a hope, or one of those off it. */
export interface At { i: number; h: number; o?: number }

/** A part with this written there. One that isn't there yet is added, and it can be blank while they think. */
export function withWords(all: Hope[], at: At, t: string): Hope[] {
  const next = all.map((h) => ({ ...h, off: [...h.off] }));
  const line = -1; // lines are counted again when it's read back
  if (at.o == null) next[at.h] = next[at.h] ? { ...next[at.h], t } : { t, line, off: [] };
  else next[at.h].off[at.o] = { ...next[at.h].off[at.o], t, line: next[at.h].off[at.o]?.line ?? line };
  return next;
}

/** What's kept of it: a blank one goes, but not while something still branches off it. */
export function kept(was: Hope[], at: At, t: string): Hope[] {
  const next = withWords(was, at, t);
  if (clean(t)) return next;
  if (at.o != null) next[at.h].off.splice(at.o, 1);
  else if (next[at.h].off.length) next[at.h].t = was[at.h].t;
  else next.splice(at.h, 1);
  return next;
}

/** What they can choose from in Part VI: every hope, and what branches off it, which is named for both. */
export interface Choice { title: string; label: string; off: Choice[] }
export const choices = (b: Book, i: number): Choice[] =>
  branches(b, i).map((h) => ({ title: h.t, label: h.t, off: h.off.map((o) => ({ title: `${h.t}: ${o.t}`, label: o.t, off: [] })) }));

/** How many of them can have happened in the life they picture on page 20. Any more and it's the whole map again. */
export const MOST_GOT = 4;
/** One of those: `name` is what it's called on the page, and `i` the part of life it's from, or -1 if it's gone from the map. */
export interface Got { title: string; name: string; i: number }
export function pictured(b: Book): Got[] {
  const every = MAP.flatMap((_, i) => choices(b, i).flatMap((h) => [h, ...h.off]).map((h) => ({ ...h, i })));
  return list<string>(b, "c4.scene.got").slice(0, MOST_GOT).map((title) => {
    const on = every.find((h) => h.title === title);
    return { title, name: title.length <= LETTERS.hope ? title : on?.label ?? title, i: on?.i ?? -1 };
  });
}
/** Whether there's anything on the map to choose from. */
export const mapped = (b: Book): boolean => MAP.some((_, i) => choices(b, i).length > 0);

// ---------- where it all goes

/** The page, measured out from the fold on both sides: the parts, then where their branches begin, and how much room there is. */
export const MID = 425;
const TOP = 160;
const TALL = 530;
const OUT = { x: [172, 186, 186, 172], w: 110, wide: 128, from: 278, room: 242 };

/** Words where they go: `x` is how far they start from the fold, and `y` is the middle of them. */
export interface Placed { key: string; t: string; struck?: string; h: number; o?: number; x: number; y: number; w: number; tall: number; font: number; one: boolean; line: number }
export interface Part { i: number; x: number; y: number; w: number; tall: number; items: Placed[]; ends: Record<string, number> }
export interface Laid { font: number; fits: boolean; parts: Part[] }

const LINE = 1.18;
const struck = (was?: string) => (was ? shorten(was, (t) => t.length <= 16) : undefined);
/** How wide and tall some words are. On more than one line they're as narrow as they go, so the lines are even and a branch meets them. */
function measure(t: string, most: number, font: number) {
  const words = t || " ";
  let { rows, most: far } = lay(words, (most / font) * 0.985); // eslint-disable-line prefer-const
  if (rows > 1) for (let e = far - 0.2; e > 2; e -= 0.2) { const l = lay(words, e); if (l.rows > rows) break; far = Math.min(far, l.most); }
  return { w: Math.min(most, Math.ceil((far * font) / 0.985) + 4), tall: rows * font * LINE + 4, one: rows === 1 };
}

/** Set out some parts of the map, top to bottom. The writing gets smaller until it fits. */
export function layMap(parts: { i: number; all: Hope[] }[], on?: At): Laid {
  const at = (font: number): Laid => {
    const small = Math.max(11.5, font - 1.5);
    const gap = font > 14 ? 9 : 6;
    const set = parts.map(({ i, all }) => {
      const rows = all.map((h, n) => {
        const words = (x: Twig, most: number, size: number, o?: number): Placed => {
          const was = struck(x.was);
          const m = measure(was ? `${was} ${x.t}` : x.t, most, size);
          const now = !!on && on.i === i && on.h === n && on.o === o;
          return { key: `${i}.${n}${o == null ? "" : `.${o}`}`, t: x.t, struck: was, h: n, o, x: 0, y: 0, ...m, tall: now ? Math.max(36, m.tall) : m.tall, font: size, line: x.line };
        };
        // What branches off it has a line of its own if it can, so a hope gives way to it.
        const widest = Math.max(0, ...h.off.map((o) => words(o, 206, small).w));
        const own = words(h, h.off.length ? Math.max(96, OUT.room - 28 - widest) : 206, font);
        const off = h.off.map((o, k) => words(o, Math.max(90, OUT.room - own.w - 28), small, k));
        const side = off.reduce((sum, o) => sum + o.tall, 0) + Math.max(0, off.length - 1) * 2;
        return { own, off, side, tall: Math.max(own.tall, side) };
      });
      const words = rows.reduce((sum, r) => sum + r.tall, 0) + Math.max(0, rows.length - 1) * gap;
      return { i, rows, words, tall: Math.max(64, words) };
    });
    const used = set.reduce((sum, p) => sum + p.tall, 0);
    const air = Math.max(6, (TALL - used) / 4);
    let y = TOP + (TALL - used - air * 3) / 2;
    const out = set.map((p, n): Part => {
      const mid = y + p.tall / 2;
      y += p.tall + air;
      const items: Placed[] = [];
      const ends: Record<string, number> = {};
      let top = mid - p.words / 2;
      for (const { own, off, side, tall } of p.rows) {
        own.x = OUT.from;
        own.y = top + tall / 2;
        items.push(own);
        let down = own.y - side / 2;
        for (const o of off) { o.x = OUT.from + own.w + 28; o.y = down + o.tall / 2; down += o.tall + 2; items.push(o); }
        ends[own.key] = own.x + own.w;
        top += tall + gap;
      }
      const long = MAP[p.i].name.length > 9;
      return { i: p.i, x: OUT.x[n % 4], y: mid, w: long ? OUT.wide : OUT.w, tall: 48, items, ends };
    });
    return { font, fits: used + 18 <= TALL, parts: out };
  };
  for (let font = 17; ; font -= 0.5) { const l = at(font); if (l.fits || font <= 12) return l; }
}

/** The parts down one page. */
export const partsOn = (pages: number[], rowsOf: (page: number) => number[], b: Book) => pages.flatMap(rowsOf).map((i) => ({ i, all: branches(b, i) }));

/** Letters left for this one, if it said this. The book is paper, so it's the page that decides. */
export function roomFor(beside: { i: number; all: Hope[] }[], at: At, t: string): number {
  const most = (at.o == null ? LETTERS.hope : LETTERS.off) - t.length;
  return most >= 0 && !layMap(beside.map((p) => (p.i === at.i ? { i: p.i, all: withWords(p.all, at, t) } : p))).fits ? -1 : most;
}

/** Whether they can add to it: its ink is still wet, and it isn't sealed. */
export const wet = (b: Book): boolean => !isDry(b, "c3.life");
