import { current, list, set, type Book } from "./book.ts";
import { FOUR_LIKE, GOOD_LIFE, MAP } from "./content.ts";
import { capital, goals, sentences, values } from "./derive.ts";
import { choices, pictured } from "./map.ts";
import { lay } from "./room.ts";

// The board (Part V, pages 24 and 25). It grows out of page 23, where they name the four things they value most in a good
// life. Each is a card printed on the page, a quarter of the board in a colour of its own, and it never moves. Photos and
// words lie on top, wherever they put them: moved, resized, turned and cropped by hand, and nothing moves by itself. A piece
// is placed by its middle, on one page or the other, never across the fold, so the printed book doesn't cut a picture in half.

export interface Piece {
  id: string;
  kind: "photo" | "note";
  /** Which of the four it's with, 0 to 3. */
  g?: number;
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
  /** A photo's own shape, across over down, before any of it is cropped. */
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
/** What's offered: what they ringed in Part II, then things you could take a photo of. Friends isn't offered beside Friendship. */
export const goodLife = (b: Book): string[] => [...new Set([...values(b), ...GOOD_LIFE])].filter((t, _, all) => fourLeft(t) >= 0 && !(t === "Friends" && all.includes("Friendship")));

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
  [/famil|friend|love|people|partner|kids|child|mum|dad|parent|being there|kind|communit|together|marriage|animal|\bpet|\bdog|\bcat/i, ["people"]],
  [/work|job|career|purpose|ambition|craft|making|creat|build|business|difference|learn|growth/i, ["purpose"]],
  [/health|body|fit|sport|strong|strength|energy|sleep|run|challenge|\bfood/i, ["body", "reminders"]],
  [/calm|peace|mind|rest|home|quiet|faith|simple|slow|clear head|myself|\bfood/i, ["day", "reminders"]],
  [/adventur|travel|freedom|fun|outdoor|nature|explor|courage|world|\bsea\b|music|money/i, ["list"]],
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

/** What a value has to be about for each part of the map to be for it. */
const ABOUT: Record<string, RegExp> = {
  connections: GOES[0][0], purpose: /work|job|career|purpose|ambition|business|difference/i, health: GOES[2][0], wellbeing: /calm|peace|mind|rest|quiet|faith|simple|slow|clear head|myself/i,
  growth: /learn|growth|craft|making|creat/i, finance: /money|secur/i, adventure: GOES[4][0], organisation: /home|simple/i,
};
/** Which of the four a hope from this part of the map is for. Only said when one of them fits and no other does: otherwise they're asked. */
export function isFor(b: Book, tag: string): number | undefined {
  const about = ABOUT[MAP.find((m) => m.tag === tag)?.id ?? ""];
  const fits = four(b).flatMap((t, g) => (t && about?.test(t) ? [g] : []));
  return fits.length === 1 ? fits[0] : undefined;
}
/** The four they've named that none of their three is for, once all three are chosen and each has been placed. */
export function leftOut(b: Book): string[] {
  const three = goals(b);
  return three.length < 3 || three.some((g) => g.four == null) ? [] : four(b).filter((t, g) => t && !three.some((x) => x.four === g));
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
    ...(p.kind === "photo" ? { zoom: Math.round(clamp(p.zoom ?? 1, 1, 12) * 1000) / 1000, ox: Math.round(clamp(p.ox ?? 50, 0, 100) * 10) / 10, oy: Math.round(clamp(p.oy ?? 50, 0, 100) * 10) / 10 } : {}),
  };
}

// ---------- the four cards

/** The colour each of the four has, and the colour words are on top of it, so they show. */
export const HUE = ["dark", "amber", "sage", "paper"] as const;
const OVER = ["paper", "paper", "paper", "dark"] as const;
/** Where each card is on its page. They're part of the paper: the same whatever is put on them. */
export const card = (g: number) => ({ p: (g > 1 ? 1 : 0) as 0 | 1, x: g > 1 ? 36 : 44, y: g % 2 ? 376 : 78, w: 479, h: 284 });
const quarter = (p: Piece): number => p.p * 2 + (p.y > 369 ? 1 : 0);

// Where new pieces land: along the top and the foot of the card, so its name still shows between them. Across, then down.
const LAND = [[1 / 6, 0], [5 / 6, 1], [5 / 6, 0], [1 / 6, 1], [1 / 2, 0], [1 / 2, 1], [1 / 3, 0], [2 / 3, 1], [2 / 3, 0], [1 / 3, 1]];
function land(on: Piece[], g: number, m: NewPiece): Piece {
  const c = card(g);
  const n = on.length;
  const at = LAND.map(([x, y]) => [c.x + c.w * x, y ? c.y + c.h - 60 : c.y + 60]);
  const free = at.find(([x, y]) => !on.some((p) => p.p === c.p && Math.hypot(p.x - x, p.y - y) < 40));
  // With no room left, a little off one that's there, so each can be seen to be picked up.
  const [x, y] = free ?? [at[n % at.length][0] + 14, at[n % at.length][1] + ((n % 5) - 2) * 9];
  const a = m.kind === "photo" ? m.a ?? 4 / 3 : 1.7;
  const w = Math.min(146, 104 * a);
  return settle({ ...m, g, p: c.p, x, y, w, h: w / a, r: (n % 5) - 2, ...(m.kind === "note" ? { colour: m.colour && m.colour !== HUE[g] ? m.colour : OVER[g] } : {}) });
}

// ---------- on the board

type Stored = Piece & { head?: true };
/** Every piece, lowest first. */
export function pieces(b: Book): Piece[] {
  const all = list<Stored>(b, "c5.board").filter((p) => (p?.kind === "photo" || p?.kind === "note") && !p.head);
  // Before the cards were part of the page the board laid itself out, and only what was on it was kept.
  return b.answers["c5.laid"] === true ? all.reduce<Piece[]>((on, p) => [...on, land(on, p.g ?? 0, p)], []) : all;
}

const keep = (b: Book, all: Piece[]): Book => set(set(b, "c5.board", all), "c5.laid", undefined);

/** Move a piece, and bring it to the top: the last one touched lies over the others. It's with whichever card it's put on. */
export function movePiece(b: Book, id: string, patch: Partial<Piece>): Book {
  const all = pieces(b);
  const was = all.find((p) => p.id === id);
  if (!was) return b;
  const next = settle({ ...was, ...patch });
  return set(keep(b, [...all.filter((p) => p.id !== id), four(b)[quarter(next)] ? { ...next, g: quarter(next) } : next]), "c5.moved", true);
}
/** Change what a piece is, and leave it where it is. */
export const changePiece = (b: Book, id: string, patch: Partial<Piece>): Book => keep(b, pieces(b).map((p) => (p.id === id ? settle({ ...p, ...patch }) : p)));
export const removePiece = (b: Book, id: string): Book => keep(b, pieces(b).filter((p) => p.id !== id));

/** The one of the four with least on it so far. */
export function barest(b: Book): number {
  const f = four(b);
  const all = pieces(b);
  const has = (g: number) => all.filter((p) => p.g === g).length;
  return [0, 1, 2, 3].filter((g) => f[g] || !f.some(Boolean)).reduce((a, g) => (has(g) < has(a) ? g : a));
}

export type NewPiece = Pick<Piece, "id" | "kind"> & Partial<Piece>;
/** Put more on one of the four. */
export const addPieces = (b: Book, g: number, more: NewPiece[]): Book => keep(b, more.reduce((on, m) => [...on, land(on, g, m)], pieces(b)));

// ---------- resizing and cropping, however the piece is turned

const turned = (p: Piece, x: number, y: number) => { const a = (p.r * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
/** A place on the page as the piece sees it: from its own middle, turned back to upright. */
const within = (p: Piece, x: number, y: number) => turned({ ...p, r: -p.r }, x - p.x, y - p.y);

/** Drag a corner to here. The corner across from it stays put, and a photo keeps its shape. `sx` and `sy` say which: -1 is left or top. */
export function sizeTo(p: Piece, sx: number, sy: number, x: number, y: number): Partial<Piece> {
  const [lx, ly] = within(p, x, y);
  const [vx, vy] = [lx * sx + p.w / 2, ly * sy + p.h / 2];
  const k = clamp((vx * p.w + vy * p.h) / (p.w ** 2 + p.h ** 2), 44 / Math.min(p.w, p.h), Math.min(480 / p.w, 600 / p.h));
  const [w, h] = p.kind === "photo" ? [p.w * k, p.h * k] : [clamp(vx, 44, 480), clamp(vy, 44, 600)];
  const [cx, cy] = turned(p, (sx * (w - p.w)) / 2, (sy * (h - p.h)) / 2);
  return { w, h, x: p.x + cx, y: p.y + cy };
}

/** The whole photo behind its frame: how big it is there, and where, from the frame's top left. */
export function behind(p: Piece): { x: number; y: number; w: number; h: number } {
  const a = p.a ?? p.w / p.h;
  const w = Math.max(p.w, p.h * a) * (p.zoom ?? 1);
  const h = w / a;
  return { x: ((p.w - w) * (p.ox ?? 50)) / 100, y: ((p.h - h) * (p.oy ?? 50)) / 100, w, h };
}
/** A frame of this size, with the photo behind it this wide and there. */
function framed(p: Piece, w: number, h: number, x: number, y: number, wide: number): Partial<Piece> {
  const a = p.a ?? p.w / p.h;
  const part = (at: number, room: number) => (room > -0.5 ? 50 : clamp((at / room) * 100, 0, 100));
  return { w, h, zoom: wide / Math.max(w, h * a), ox: part(x, w - wide), oy: part(y, h - wide / a) };
}

/** Drag an edge to here, and cut off what's past it, or bring it back. The photo itself stays still. */
export function cropTo(p: Piece, sx: number, sy: number, x: number, y: number): Partial<Piece> {
  const [lx, ly] = within(p, x, y);
  const s = behind(p);
  const [L, T] = [s.x - p.w / 2, s.y - p.h / 2];
  const l = sx < 0 ? clamp(lx, L, p.w / 2 - 44) : -p.w / 2;
  const r = sx > 0 ? clamp(lx, 44 - p.w / 2, L + s.w) : p.w / 2;
  const t = sy < 0 ? clamp(ly, T, p.h / 2 - 44) : -p.h / 2;
  const f = sy > 0 ? clamp(ly, 44 - p.h / 2, T + s.h) : p.h / 2;
  const [cx, cy] = turned(p, (l + r) / 2, (t + f) / 2);
  return { ...framed(p, r - l, f - t, L - l, T - t, s.w), x: p.x + cx, y: p.y + cy };
}

/** Move the photo behind its frame by this much on the page. */
export function slideIn(p: Piece, dx: number, dy: number): Partial<Piece> {
  const [lx, ly] = turned({ ...p, r: -p.r }, dx, dy);
  const s = behind(p);
  return framed(p, p.w, p.h, clamp(s.x + lx, p.w - s.w, 0), clamp(s.y + ly, p.h - s.h, 0), s.w);
}

/** All of the photo again, where it lies now. */
export function uncrop(p: Piece): Partial<Piece> {
  const s = behind(p);
  const k = Math.min(1, 480 / s.w, 600 / s.h);
  const [cx, cy] = turned(p, s.x + s.w / 2 - p.w / 2, s.y + s.h / 2 - p.h / 2);
  return { w: s.w * k, h: s.h * k, x: p.x + cx, y: p.y + cy, zoom: 1, ox: 50, oy: 50 };
}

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
