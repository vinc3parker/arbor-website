import { current, list, set, type Book } from "./book.ts";
import { MAP, SEE, type SeeId } from "./content.ts";
import { capital, sentences } from "./derive.ts";
import { choices, pictured } from "./map.ts";
import { lay, left, spaceFor } from "./room.ts";

// The board (Part V, pages 24 and 25): a collage across the spread, of twenty things or more. What they gather on page 23 is
// on it already, each a tile of its own to put a photo in or leave as words, and they add as many more as they like. A piece
// is placed by its middle, on one page or the other, never across the fold, so the printed book doesn't cut a picture in half.
//
// Until they move something it's laid out for them, and laid out again as things come and go. Once they've placed a piece by
// hand nothing moves unless they ask for it.

export interface Piece {
  id: string;
  kind: "photo" | "note";
  photo?: string;
  text?: string;
  colour?: string;
  /** What it was gathered as on page 23, if it was. */
  see?: string;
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

// ---------- what they gather, page 23

export const seePath = (id: SeeId): string => `c5.see.${id}`;
export const gathered = (b: Book, id: SeeId): string[] => list<string>(b, seePath(id));

/** Letters left for another in this part, on its lines on page 23. */
export const seeLeft = (b: Book, id: SeeId, next: string): number => Math.min(TILE_LONGEST - next.length, left([...gathered(b, id), next].join(" · "), spaceFor(seePath(id))));

export function gather(b: Book, id: SeeId, text: string): Book {
  const t = text.replace(/\s+/g, " ").trim();
  const now = gathered(b, id);
  return !t || now.includes(t) || seeLeft(b, id, t) < 0 ? b : set(b, seePath(id), [...now, t]);
}
export const letGo = (b: Book, id: SeeId, text: string): Book => set(b, seePath(id), gathered(b, id).filter((t) => t !== text));

/** Something they wrote, in pieces short enough to picture: "a run by the river", "coffee on the way back". */
const bits = (text: string): string[] =>
  sentences(text).flatMap((s) => s.split(/[,;:]\s+/)).flatMap((s) => (s.length > 34 ? s.split(/\s+(?:and|then)\s+/) : [s])).map((x) => capital(x.replace(/^(and|then|but|so)\s+/i, "").replace(/[.!?…]+$/, "").trim())).filter((x) => x.length > 5 && x.length <= 40 && x.includes(" ") && !HALF.test(x));

/** Half a thought, left over from the middle of a sentence: it says nothing alone on a tile. */
const HALF = /^(because|which|that|who|when|while|if|not|or|to|as|with|for|than|until|whether|he|she|they|it)\b/i;

/** What they could gather for each part, from what they've pictured so far. */
export function couldSee(b: Book, id: SeeId): string[] {
  const wrote = (...paths: string[]) => paths.flatMap((p) => bits(current(b, p)));
  const hopes = (...ids: string[]) => ids.flatMap((x) => choices(b, MAP.findIndex((m) => m.id === x))).flatMap((h) => [h, ...h.off]).map((h) => h.label);
  const named = new Map(MAP.flatMap((_, i) => choices(b, i)).flatMap((h) => h.off).map((h) => [h.title, h.label]));
  const got = (x: "purpose" | "people" | "body" | "list") => pictured(b, x).map((g) => named.get(g.title) ?? g.title);
  const all = {
    people: () => [...list<{ name?: string }>(b, "c4.date.people").map((p) => p?.name?.trim() ?? ""), ...got("people"), ...wrote("c4.scene.last"), ...hopes("connections")],
    purpose: () => [...got("purpose"), ...wrote("c4.scene.hour", "c4.scene.purpose"), ...hopes("purpose")],
    day: () => wrote("c4.weekday.morning.text", "c4.weekday.daytime.text", "c4.weekday.evening.text"),
    body: () => [...got("body"), ...wrote("c4.scene.body"), ...hopes("health")],
    list: () => [...got("list"), ...hopes("adventure", "growth", "finance", "organisation")],
    reminders: () => [...sentences(current(b, "c4.letter.advice")).map((x) => x.replace(/[.]$/, "")).filter((x) => x.length <= TILE_LONGEST), ...wrote("c4.letter.advice"), ...hopes("wellbeing")],
  }[id]();
  // The same thing said twice, or part of something already here, is only offered once.
  const out: string[] = [];
  for (const t of all) if (t && t.length <= TILE_LONGEST && !out.some((x) => x.toLowerCase().includes(t.toLowerCase()))) out.push(t);
  return out.slice(0, 12);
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

const hash = (t: string) => [...t].reduce((n, c) => (Math.imul(n, 31) + c.codePointAt(0)!) >>> 0, 7).toString(36);
const TINTS = ["paper", "sage", "paper", "amber", "paper", "dark", "sage", "paper", "amber"];

/** A tile for each thing they've gathered, a part at a time in turn, so what's alike isn't all together. */
function tiles(b: Book): Piece[] {
  const parts = SEE.map((s) => gathered(b, s.id).map((text) => ({ text, see: `${s.id}|${text}`, words: s.id === "reminders" })));
  const out: Piece[] = [];
  for (let i = 0; parts.some((p) => p[i]); i++) for (const [g, p] of parts.entries()) {
    const t = p[i];
    if (t) out.push({ id: `s${hash(t.see)}`, kind: "note", text: t.text, see: t.see, colour: TINTS[(out.length * 2 + g) % TINTS.length], p: 0, x: 0, y: 0, w: 130, h: 100, r: 0, a: t.words ? 1.5 : 1.25 });
  }
  return out;
}

const stored = (b: Book): Piece[] => list<Piece>(b, "c5.board").filter((p) => p?.kind === "photo" || p?.kind === "note");
/** Whether where things are is ours, not theirs. */
const ours = (b: Book): boolean => b.answers["c5.laid"] === true || !stored(b).length;

/** Every piece, lowest first. */
export function pieces(b: Book): Piece[] {
  const all = tiles(b);
  const was = stored(b);
  // One let go on page 23 comes off the board, unless they've put a photo in it.
  const kept = was.filter((p) => !p.see || p.kind === "photo" || all.some((t) => t.see === p.see));
  const fresh = all.filter((t) => !kept.some((p) => p.see === t.see));
  if (!was.length) return collage(fresh);
  if (!fresh.length && kept.length === was.length) return was;
  return ours(b) ? collage(mixed([...kept, ...fresh])) : [...kept, ...strewn(fresh, (p) => parseInt(p.id.slice(1), 36))];
}

const keep = (b: Book, all: Piece[], laid: boolean): Book => set(set(b, "c5.board", all), "c5.laid", laid ? true : undefined);

/** Move a piece by hand, and bring it to the top: the last one touched lies over the others. */
export function movePiece(b: Book, id: string, patch: Partial<Piece>): Book {
  const all = pieces(b);
  const was = all.find((p) => p.id === id);
  return was ? keep(b, [...all.filter((p) => p.id !== id), settle({ ...was, ...patch })], false) : b;
}
/** Change what a piece is, and leave it where it is. */
export const changePiece = (b: Book, id: string, patch: Partial<Piece>): Book => keep(b, pieces(b).map((p) => (p.id === id ? settle({ ...p, ...patch }) : p)), ours(b));

/** Take a piece off the board, and off page 23 if it was gathered there. */
export function removePiece(b: Book, id: string): Book {
  const all = pieces(b);
  const it = all.find((p) => p.id === id);
  if (!it) return b;
  const rest = all.filter((p) => p.id !== id);
  const [part, ...text] = (it.see ?? "").split("|");
  const next = keep(b, ours(b) ? collage(rest) : rest, ours(b));
  return it.see ? letGo(next, part as SeeId, text.join("|")) : next;
}

export type NewPiece = Pick<Piece, "id" | "kind"> & Partial<Piece>;
/** Add more. If they've placed things by hand the new ones land on top, and nothing under them moves. */
export function addPieces(b: Book, more: NewPiece[]): Book {
  const all = pieces(b);
  const next = more.map((m): Piece => ({ p: 0, x: 0, y: 0, w: 130, h: 100, r: 0, ...m }));
  return ours(b) ? keep(b, collage(mixed([...all, ...next])), true) : keep(b, [...all, ...strewn(next, (_, i) => all.length + i)], false);
}

/** Lay everything out again, as a collage that fills both pages. */
export const layOut = (b: Book): Book => keep(b, collage(mixed(pieces(b))), true);
/** Put the board back as it was in `from`. */
export const putBack = (b: Book, from: Book): Book => keep(b, stored(from), from.answers["c5.laid"] === true);

// ---------- laying it out

/** Photos and words, each in the order they were, spread through each other. */
function mixed(all: Piece[]): Piece[] {
  const at = new Map<string, number>();
  for (const kind of ["photo", "note"]) all.filter((p) => p.kind === kind).forEach((p, i, l) => at.set(p.id, (i + 0.5) / l.length));
  return [...all].sort((a, b) => at.get(a.id)! - at.get(b.id)!);
}

const ROOM = { w: 479, h: 588, top: 78, gap: 9, tallest: 230 };
const shape = (p: Piece) => clamp(p.a ?? p.w / p.h, 0.6, 1.9);

/** Rows that fill each page from edge to edge, as many as suits what there is. A few on their own stay a size to look at. */
export function collage(all: Piece[]): Piece[] {
  const half = Math.ceil(all.length / 2);
  return [all.slice(0, half), all.slice(half)].flatMap((on, page) => {
    if (!on.length) return [];
    const tries = on.map((_, n) => {
      const rows = Array.from({ length: n + 1 }, (_, i) => on.slice(Math.round((i * on.length) / (n + 1)), Math.round(((i + 1) * on.length) / (n + 1))));
      const tall = rows.map((r) => (ROOM.w - ROOM.gap * (r.length - 1)) / r.reduce((sum, p) => sum + shape(p), 0));
      return { rows, tall, most: ROOM.h - ROOM.gap * n, sum: tall.reduce((a, b) => a + b, 0) };
    });
    const { rows, tall, most, sum } = tries.reduce((a, b) => (Math.abs(b.sum - b.most) < Math.abs(a.sum - a.most) ? b : a));
    const high = tall.map((h) => Math.min(ROOM.tallest, h * (most / sum)));
    let y = ROOM.top + (most - high.reduce((a, b) => a + b, 0)) / 2;
    return rows.flatMap((row, i) => {
      const wide = row.map((p) => Math.min(tall[i], ROOM.tallest) * shape(p));
      let x = (page ? 36 : 44) + (ROOM.w - wide.reduce((a, b) => a + b, 0) - ROOM.gap * (row.length - 1)) / 2;
      const out = row.map((p, j) => {
        const at = settle({ ...p, a: shape(p), p: page ? 1 : 0, x: x + wide[j] / 2, y: y + high[i] / 2, w: wide[j], h: high[i], r: ((i * 7 + j * 5 + page * 3) % 3) - 1 });
        x += wide[j] + ROOM.gap;
        return at;
      });
      y += high[i] + ROOM.gap;
      return out;
    });
  });
}

/** Dropped here and there over both pages, for them to place. */
const strewn = (all: Piece[], nth: (p: Piece, i: number) => number): Piece[] => all.map((p, i) => {
  const n = nth(p, i) % 997;
  return settle({ ...p, p: n % 2 ? 0 : 1, x: 110 + ((n * 0.618) % 1) * 340, y: 140 + ((n * 0.382) % 1) * 460, r: (n % 5) - 2 });
});

/** A frame for a photo of this shape, its longer side 170. */
export function frameFor(wide: number, tall: number): { w: number; h: number; a: number } {
  const [w, h] = wide > 0 && tall > 0 ? [wide, tall] : [4, 3];
  const k = 170 / Math.max(w, h);
  return { w: Math.round(w * k), h: Math.round(h * k), a: Math.round((w / h) * 100) / 100 };
}

/** The biggest writing that keeps all of a tile's words on it. */
export function tileSize(text: string, w: number, h: number): number {
  for (let font = Math.min(30, Math.max(15, w * 0.15)); font > 8; font -= 0.5) {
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
