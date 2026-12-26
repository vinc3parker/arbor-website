import { current, list, set, type Book } from "./book.ts";
import { FOUR_LIKE, GOOD_LIFE, MAP } from "./content.ts";
import { capital, sentences, values } from "./derive.ts";
import { choices, pictured } from "./map.ts";
import { lay } from "./room.ts";

// The board (Part V, pages 24 and 25): a collage across the spread, of twenty things or more. It grows out of page 23, where
// they name the four things they value most in a good life. Each has a quarter of the board, in a colour of its own, and
// fills it to begin with. Photos and words are added to one of the four at a time, and gather round its name. A piece is
// placed by its middle, on one page or the other, never across the fold, so the printed book doesn't cut a picture in half.
//
// Until they move something it's laid out for them, and laid out again as things come and go. Once they've placed a piece by
// hand nothing moves unless they ask for it.

export interface Piece {
  id: string;
  kind: "photo" | "note";
  /** Which of the four it belongs to, 0 to 3. */
  g?: number;
  /** The name of one of the four, from page 23. */
  head?: true;
  photo?: string;
  /** Where a photo they searched for came from, so pressing it again takes it off. */
  src?: string;
  text?: string;
  colour?: string;
  /** The page it's on: 0 is the left (24), 1 the right (25). */
  p: 0 | 1;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Turned, in degrees. */
  r: number;
  /** A photo's own shape, across over down, for when it's laid out. */
  a?: number;
  /** A photo in its frame: how far in, and which part shows (0 to 100 each way). */
  zoom?: number;
  ox?: number;
  oy?: number;
}

/** A page, and the part of it pieces keep their middles inside: clear of the running head and the foot. */
export const BOARD = { w: 559, h: 794, left: 30, right: 529, top: 56, bottom: 676 };
export const COLOURS = ["paper", "sage", "amber", "dark"] as const;
/** The most letters a tile takes. */
export const TILE_LONGEST = 48;

// ---------- the four, page 23

const FOUR = "c5.four";
/** The four in their places, "" where there isn't one yet. A place keeps its photos if what it's called changes. */
export const four = (b: Book): string[] => { const f = list<string>(b, FOUR); return [0, 1, 2, 3].map((g) => f[g] ?? ""); };
/** Letters left for one of the four. Each has one line on page 23, in big writing. */
export const fourLeft = (text: string): number => (lay(text, 425 / 33).rows > 1 || text.split(" ").some((w) => lay(w, Infinity).most > 425 / 33) ? -1 : 28 - text.length);

function putFour(b: Book, next: string[]): Book {
  const f = [...next];
  while (f.length && !f.at(-1)) f.pop();
  return set(b, FOUR, f);
}
/** Name another of the four, in the first place that's free. */
export function name(b: Book, text: string): Book {
  const t = capital(text.replace(/\s+/g, " ").trim());
  const f = four(b);
  const g = f.indexOf("");
  return !t || g < 0 || f.includes(t) || fourLeft(t) < 0 ? b : putFour(b, f.map((x, i) => (i === g ? t : x)));
}
export const unname = (b: Book, text: string): Book => putFour(b, four(b).map((x) => (x === text ? "" : x)));
/** What's offered: what they ringed in Part II, then things you could take a photo of. */
export const goodLife = (b: Book): string[] => [...new Set([...values(b), ...GOOD_LIFE])].filter((t) => fourLeft(t) >= 0);

/** An example for each of the four that's still empty, never one they've chosen. */
export function fourLike(b: Book): string[] {
  const f = four(b);
  const spare = FOUR_LIKE.filter(([t]) => !f.includes(t));
  const own = f.map((t, g) => (t ? undefined : spare.find((x) => x === FOUR_LIKE[g])));
  const rest = spare.filter((x) => !own.includes(x) && FOUR_LIKE.indexOf(x) > 3);
  return f.map((t, g) => { const x = t ? undefined : own[g] ?? rest.shift(); return x ? `Like ${x[0][0].toLowerCase()}${x[0].slice(1)}: ${x[1]}` : ""; });
}

// ---------- what they might look for

/** Half a thought, left over from the middle of a sentence: it says nothing alone on a tile. */
const HALF = /^(because|which|that|who|when|while|if|not|or|to|as|with|for|than|until|whether|he|she|they|it)\b/i;
/** Something they wrote, in pieces short enough to picture: "a run by the river", "coffee on the way back". */
const bits = (text: string): string[] =>
  sentences(text).flatMap((s) => s.split(/[,;:]\s+/)).flatMap((s) => (s.length > 34 ? s.split(/\s+(?:and|then)\s+/) : [s])).map((x) => capital(x.replace(/^(and|then|but|so)\s+/i, "").replace(/[.!?…]+$/, "").trim())).filter((x) => x.length > 5 && x.length <= 40 && x.includes(" ") && !HALF.test(x));

type From = "people" | "purpose" | "day" | "body" | "list" | "reminders";
/** Which parts of what they've written go with one of the four, by the words in its name. */
const GOES: [RegExp, From[]][] = [
  [/famil|friend|love|people|partner|kids|child|mum|dad|being there|kind|communit|together|marriage/i, ["people"]],
  [/work|job|career|purpose|ambition|craft|making|creat|build|business|difference|learn|growth/i, ["purpose"]],
  [/health|body|fit|sport|strong|strength|energy|sleep|run/i, ["body", "reminders"]],
  [/calm|peace|mind|rest|home|quiet|faith|simple|slow/i, ["day", "reminders"]],
  [/adventur|travel|freedom|fun|outdoor|nature|explor|courage|world/i, ["list"]],
];

function wroteOf(b: Book): Record<From, string[]> {
  const wrote = (...paths: string[]) => paths.flatMap((p) => bits(current(b, p)));
  const hopes = (...ids: string[]) => ids.flatMap((x) => choices(b, MAP.findIndex((m) => m.id === x))).flatMap((h) => [h, ...h.off]).map((h) => h.label);
  const named = new Map(MAP.flatMap((_, i) => choices(b, i)).flatMap((h) => h.off).map((h) => [h.title, h.label]));
  const got = (x: "purpose" | "people" | "body" | "list") => pictured(b, x).map((g) => named.get(g.title) ?? g.title);
  return {
    people: [...got("people"), ...wrote("c4.scene.last"), ...hopes("connections")],
    purpose: [...got("purpose"), ...wrote("c4.scene.hour", "c4.scene.purpose"), ...hopes("purpose")],
    day: wrote("c4.weekday.morning.text", "c4.weekday.daytime.text", "c4.weekday.evening.text"),
    body: [...got("body"), ...wrote("c4.scene.body"), ...hopes("health")],
    list: [...got("list"), ...hopes("adventure", "growth", "finance", "organisation")],
    reminders: [...sentences(current(b, "c4.letter.advice")).map((x) => x.replace(/[.]$/, "")), ...hopes("wellbeing")],
  };
}

/** What they've written that goes with one of the four, best first. What's on another of the four already isn't offered. */
export function goesWith(b: Book, g: number): string[] {
  const all = wroteOf(b);
  const own = GOES.find(([is]) => is.test(four(b)[g]))?.[1] ?? [];
  const rest = (Object.keys(all) as From[]).filter((k) => !own.includes(k));
  const turns = Array.from({ length: 12 }, (_, i) => rest.map((k) => all[k][i])).flat();
  const taken = new Set(pieces(b).filter((p) => p.g !== g).map((p) => p.text?.toLowerCase()));
  const out: string[] = [];
  const theirs = own.flatMap((k) => all[k]);
  // The same thing said twice, or part of something already here, is only offered once.
  for (const [i, t] of [...theirs, ...turns].entries()) if (t && (i < theirs.length || out.length < 5) && t.length <= TILE_LONGEST && !taken.has(t.toLowerCase()) && !out.some((x) => x.toLowerCase().includes(t.toLowerCase()))) out.push(t);
  return out.slice(0, 8);
}

// ---------- the pieces

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Kept on its page and to a size that can still be picked up. */
export function settle(p: Piece): Piece {
  return {
    ...p,
    p: p.p ? 1 : 0,
    x: Math.round(clamp(p.x, BOARD.left, BOARD.right)),
    y: Math.round(clamp(p.y, BOARD.top, BOARD.bottom)),
    w: Math.round(clamp(p.w, 44, 480)),
    h: Math.round(clamp(p.h, 44, 600)),
    r: Math.round(((((p.r + 180) % 360) + 360) % 360) - 180),
    ...(p.kind === "photo" ? { zoom: Math.round(clamp(p.zoom ?? 1, 1, 4) * 100) / 100, ox: Math.round(clamp(p.ox ?? 50, 0, 100)), oy: Math.round(clamp(p.oy ?? 50, 0, 100)) } : {}),
  };
}

/** The colour each of the four has, and its words with it. */
export const HUE = ["dark", "amber", "sage", "paper"] as const;
const heads = (b: Book): Piece[] => four(b).flatMap((text, g): Piece[] => (text ? [{ id: `four-${g}`, kind: "note", head: true, g, text, colour: HUE[g], p: g > 1 ? 1 : 0, x: 0, y: 0, w: 150, h: 100, r: 0, a: 1.35 }] : []));

const stored = (b: Book): Piece[] => list<Piece>(b, "c5.board").filter((p) => p?.kind === "photo" || p?.kind === "note");
/** Whether where things are is ours, not theirs. */
const ours = (b: Book): boolean => b.answers["c5.laid"] === true || !stored(b).length;

/** Every piece, lowest first. */
export function pieces(b: Book): Piece[] {
  const now = heads(b);
  // What the four are called comes from page 23, whatever has been moved here.
  const was = stored(b).flatMap((p) => (!p.head ? [p] : now.filter((h) => h.g === p.g).map((h) => ({ ...p, text: h.text }))));
  const fresh = now.filter((h) => !was.some((p) => p.head && p.g === h.g));
  if (ours(b)) return collage([...was, ...fresh]);
  return fresh.length ? [...was, ...strewn(fresh, () => 1)] : was;
}

const keep = (b: Book, all: Piece[], laid: boolean): Book => set(set(b, "c5.board", all), "c5.laid", laid ? true : undefined);

/** Whose quarter of the board this is. */
const quarter = (p: Piece): number => p.p * 2 + (p.y > MIDDLE ? 1 : 0);

/** Move a piece by hand, and bring it to the top: the last one touched lies over the others. It belongs with whatever it's put by. */
export function movePiece(b: Book, id: string, patch: Partial<Piece>): Book {
  const all = pieces(b);
  const was = all.find((p) => p.id === id);
  if (!was) return b;
  const next = settle({ ...was, ...patch });
  const moved = next.p !== was.p || next.x !== was.x || next.y !== was.y;
  return keep(b, [...all.filter((p) => p.id !== id), moved && !next.head && four(b)[quarter(next)] ? { ...next, g: quarter(next) } : next], false);
}
/** Change what a piece is, and leave it where it is. */
export const changePiece = (b: Book, id: string, patch: Partial<Piece>): Book => keep(b, pieces(b).map((p) => (p.id === id ? settle({ ...p, ...patch }) : p)), ours(b));

/** Take a piece off the board. What the four are called stays: that's page 23's to change. */
export function removePiece(b: Book, id: string): Book {
  const all = pieces(b);
  const next = all.filter((p) => p.id !== id || p.head);
  return ours(b) ? keep(b, next, true) : keep(b, still(all, next, all.find((p) => p.id === id)?.g) ?? next, false);
}

/** The one of the four with least to show so far. */
export function barest(b: Book, all = pieces(b)): number {
  const f = four(b);
  const at = [0, 1, 2, 3].filter((g) => f[g] || !f.some(Boolean));
  const has = (g: number) => all.filter((p) => !p.head && p.g === g).length;
  return at.reduce((a, g) => (has(g) < has(a) ? g : a));
}

export type NewPiece = Pick<Piece, "id" | "kind"> & Partial<Piece>;
/** Add more to one of the four. If they've placed things there by hand the new ones land on top, and nothing under them moves. */
export function addPieces(b: Book, g: number, more: NewPiece[]): Book {
  const all = pieces(b);
  const next = more.map((m): Piece => ({ p: 0, x: 0, y: 0, w: 130, h: 100, r: 0, ...(m.kind === "note" ? { a: 1.45, colour: HUE[g] } : {}), ...m, g }));
  return ours(b) ? keep(b, [...all, ...next], true) : keep(b, still(all, [...all, ...next], g) ?? [...all, ...strewn(next, (i) => all.length + i)], false);
}

/** Lay everything out again, as a collage that fills both pages. */
export function layOut(b: Book): Book {
  const all = pieces(b);
  // Anything from before the four goes where there's most room.
  for (const [i, p] of all.entries()) if (p.g == null) all[i] = { ...p, g: barest(b, all) };
  return keep(b, collage(all), true);
}
/** Put the board back as it was in `from`. */
export const putBack = (b: Book, from: Book): Book => keep(b, stored(from), from.answers["c5.laid"] === true);

// ---------- laying it out

const ROOM = { w: 479, h: 582, top: 78, gap: 9, between: 14 };
/** Where one quarter of a page ends and the next begins, before there's more in one than the other. */
const MIDDLE = ROOM.top + ROOM.h / 2;
const shape = (p: Piece) => clamp(p.a ?? p.w / p.h, 0.6, 1.9);
/** Where each one's name goes among its photos, so the four don't look alike. */
const NAMED = [0, 3, 2, 1];

/** Photos and words, each in the order they were added, spread through each other, and the name among them. */
function mixed(all: Piece[], g: number): Piece[] {
  const at = new Map<string, number>();
  const rest = all.filter((p) => !p.head);
  for (const kind of ["photo", "note"]) rest.filter((p) => p.kind === kind).forEach((p, i, l) => at.set(p.id, (i + 0.5) / l.length));
  rest.sort((a, b) => at.get(a.id)! - at.get(b.id)!);
  rest.splice(Math.min(NAMED[g], rest.length), 0, ...all.filter((p) => p.head));
  return rest;
}

/** The four, each filling its quarter from edge to edge in as many rows as suits what it has. */
export function collage(all: Piece[]): Piece[] {
  const by = [0, 1, 2, 3].map((g) => mixed(all.filter((p) => (p.g ?? 0) === g), g));
  return [0, 1].flatMap((page) => {
    const [up, down] = [by[page * 2], by[page * 2 + 1]];
    if (!up.length || !down.length) return rows(up.length ? up : down, page, ROOM.top, ROOM.h);
    // One with more in it gets more of the page, up to a point.
    const high = Math.round((ROOM.h - ROOM.between) * clamp(up.length / (up.length + down.length), 0.38, 0.62));
    return [...rows(up, page, ROOM.top, high), ...rows(down, page, ROOM.top + high + ROOM.between, ROOM.h - ROOM.between - high)];
  });
}

/** `next`, with this one of the four laid out again in the room it has, if they haven't moved anything in it. */
function still(all: Piece[], next: Piece[], g?: number): Piece[] | undefined {
  const on = all.filter((p) => p.g === g);
  if (g == null || !on.length || on.some((p) => p.p !== on[0].p)) return;
  const top = Math.min(...on.map((p) => p.y - p.h / 2));
  const high = Math.max(...on.map((p) => p.y + p.h / 2)) - top;
  const lay = (x: Piece[]) => new Map(rows(mixed(x, g), on[0].p, top, high).map((p) => [p.id, p]));
  const was = lay(on);
  if (!on.every((p) => { const q = was.get(p.id)!; return q.r === p.r && [p.x - q.x, p.y - q.y, p.w - q.w, p.h - q.h].every((d) => Math.abs(d) < 4); })) return;
  const now = lay(next.filter((p) => p.g === g));
  return next.map((p) => now.get(p.id) ?? p);
}

function rows(on: Piece[], page: number, top: number, height: number): Piece[] {
  if (!on.length) return [];
  if (on.length === 1 && on[0].head) return [settle({ ...on[0], p: page ? 1 : 0, x: (page ? 36 : 44) + ROOM.w / 2, y: top + height / 2, w: ROOM.w, h: height, r: 0 })];
  const tries = on.map((_, n) => {
    const each = Array.from({ length: n + 1 }, (_, i) => on.slice(Math.round((i * on.length) / (n + 1)), Math.round(((i + 1) * on.length) / (n + 1))));
    const tall = each.map((r) => (ROOM.w - ROOM.gap * (r.length - 1)) / r.reduce((sum, p) => sum + shape(p), 0));
    return { each, tall, most: height - ROOM.gap * n, sum: tall.reduce((a, b) => a + b, 0) };
  });
  const off = (t: (typeof tries)[number]) => (t.most > 0 ? Math.abs(Math.log(t.sum / t.most)) : Infinity);
  const { each, tall, most, sum } = tries.reduce((a, b) => (off(b) < off(a) ? b : a));
  let y = top;
  return each.flatMap((row, i) => {
    const h = tall[i] * (most / sum);
    let x = page ? 36 : 44;
    const out = row.map((p, j) => {
      const w = tall[i] * shape(p);
      const at = settle({ ...p, a: shape(p), p: page ? 1 : 0, x: x + w / 2, y: y + h / 2, w, h, r: p.head ? 0 : ((i * 7 + j * 5 + page * 3) % 3) - 1 });
      x += w + ROOM.gap;
      return at;
    });
    y += h + ROOM.gap;
    return out;
  });
}

/** Dropped here and there over their quarter, for them to place. */
const strewn = (all: Piece[], nth: (i: number) => number): Piece[] => all.map((p, i) => {
  const n = nth(i) + 1;
  const g = p.g ?? 0;
  return settle({ ...p, p: g > 1 ? 1 : 0, x: 110 + ((n * 0.618) % 1) * 340, y: ROOM.top + 60 + (g % 2) * (ROOM.h / 2) + ((n * 0.382) % 1) * 170, r: p.head ? 0 : (n % 5) - 2 });
});

/** A frame for a photo of this shape, its longer side 170. */
export function frameFor(wide: number, tall: number): { w: number; h: number; a: number } {
  const [w, h] = wide > 0 && tall > 0 ? [wide, tall] : [4, 3];
  const k = 170 / Math.max(w, h);
  return { w: Math.round(w * k), h: Math.round(h * k), a: Math.round((w / h) * 100) / 100 };
}

/** The biggest writing that keeps all of a tile's words on it, up to `most`. */
export function tileSize(text: string, w: number, h: number, most = 30): number {
  for (let font = Math.min(most, Math.max(15, w * 0.15)); font > 8; font -= 0.5) {
    const across = (w * 0.86) / font;
    const { rows } = lay(text, across);
    if (rows * font * 1.15 <= h * 0.84 && text.split(" ").every((word) => lay(word, Infinity).most <= across)) return font;
  }
  return 8;
}

/** How far a turned piece reaches from its middle, down or up the page. */
export function reach(p: Piece): number {
  const a = (p.r * Math.PI) / 180;
  return (Math.abs(p.w * Math.sin(a)) + Math.abs(p.h * Math.cos(a))) / 2;
}
