import { current, list, set, type Book } from "./book.ts";
import { things } from "./derive.ts";

// The board (Part V, pages 24 and 25): an open canvas across the spread. Their few words are pieces on it, and so is
// every picture, so anything can be dragged anywhere. A piece is placed by its middle, on one page or the other, never
// across the fold, so the printed book doesn't cut a picture in half.

export interface Piece {
  id: string;
  kind: "word" | "photo" | "note";
  /** Which of their words, for a word. */
  i?: number;
  photo?: string;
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
  /** A photo in its frame: how far in, and which part shows (0 to 100 each way). */
  zoom?: number;
  ox?: number;
  oy?: number;
}

/** A page, and the part of it pieces keep their middles inside: clear of the running head and the foot. */
export const BOARD = { w: 559, h: 794, left: 30, right: 529, top: 56, bottom: 676 };
export const MOST_WORDS = 4;
export const WORD_LONGEST = 16;
export const COLOURS = ["paper", "sage", "amber", "dark"] as const;

export const boardWords = (b: Book): string[] => things(current(b, "c5.words")).slice(0, MOST_WORDS);
export const wordsHidden = (b: Book): boolean => b.answers["c5.wordsHidden"] === true;

/** How much more a word will take, and whether there's room for another word at all. */
export function wordsLeft(text: string): number {
  const all = things(text);
  return all.length > MOST_WORDS ? -1 : WORD_LONGEST - Math.max(0, ...all.map((w) => w.length));
}

/** Where each word starts: a corner of its own, two to a page. */
const HOME: [0 | 1, number, number][] = [[0, 150, 150], [0, 400, 430], [1, 160, 150], [1, 400, 430]];
const wordPiece = (i: number): Piece => ({ id: `word-${i}`, kind: "word", i, p: HOME[i][0], x: HOME[i][1], y: HOME[i][2], w: 0, h: 40, r: 0 });

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Kept on its page and to a size that can still be picked up. */
export function settle(p: Piece): Piece {
  const word = p.kind === "word";
  return {
    ...p,
    p: p.p ? 1 : 0,
    x: Math.round(clamp(p.x, BOARD.left, BOARD.right)),
    y: Math.round(clamp(p.y, BOARD.top, BOARD.bottom)),
    w: word ? 0 : Math.round(clamp(p.w, 44, 480)),
    h: Math.round(word ? clamp(p.h, 20, 96) : clamp(p.h, 44, 600)),
    r: Math.round(((((p.r + 180) % 360) + 360) % 360) - 180),
    ...(p.kind === "photo" ? { zoom: Math.round(clamp(p.zoom ?? 1, 1, 4) * 100) / 100, ox: Math.round(clamp(p.ox ?? 50, 0, 100)), oy: Math.round(clamp(p.oy ?? 50, 0, 100)) } : {}),
  };
}

/** Every piece, lowest first. A word that hasn't been moved yet sits in its corner, on top. */
export function pieces(b: Book): Piece[] {
  const n = boardWords(b).length;
  const kept = list<Piece>(b, "c5.board").filter((p) => p && (p.kind !== "word" || (p.i ?? 0) < n));
  const fresh = Array.from({ length: n }, (_, i) => i).filter((i) => !kept.some((p) => p.kind === "word" && p.i === i)).map(wordPiece);
  return [...kept, ...fresh];
}

/** Change a piece, and bring it to the top: the last one touched lies over the others. */
export function movePiece(b: Book, id: string, patch: Partial<Piece>): Book {
  const all = pieces(b);
  const was = all.find((p) => p.id === id);
  if (!was) return b;
  return set(b, "c5.board", [...all.filter((p) => p.id !== id), settle({ ...was, ...patch })]);
}

/** Take a picture off the board. A word stays: it's taken off on page 23. */
export function removePiece(b: Book, id: string): Book {
  const all = pieces(b);
  return all.some((p) => p.id === id && p.kind !== "word") ? set(b, "c5.board", all.filter((p) => p.id !== id)) : b;
}

/** Around a word, where each new picture lands: below it first, then round. */
const ROUND: [number, number][] = [[-70, 110], [90, 120], [150, -30], [-150, -20], [10, -120], [0, 200]];

type NewPiece = Pick<Piece, "id" | "kind"> & Partial<Piece>;

/** Add a picture beside one of their words. It lands by the word, and they move it from there. */
export const addBy = (b: Book, word: number, piece: NewPiece): Book => addNear(b, pieces(b).find((p) => p.kind === "word" && p.i === word) ?? wordPiece(0), piece);
/** Add a picture to a page without going through a word, for when the words are hidden. It lands around the middle. */
export const addTo = (b: Book, page: 0 | 1, piece: NewPiece): Book => addNear(b, { p: page, x: BOARD.w / 2, y: (BOARD.top + BOARD.bottom) / 2 }, piece);

function addNear(b: Book, by: Pick<Piece, "p" | "x" | "y">, piece: NewPiece): Book {
  const all = pieces(b);
  const [dx, dy] = ROUND[all.filter((p) => p.kind !== "word").length % ROUND.length];
  const next = settle({ w: 150, h: 110, r: 0, ...piece, p: by.p, x: by.x + dx, y: by.y + dy });
  // It lands whole on the page. After that it can hang off an edge if they want it to.
  const x = clamp(next.x, next.w / 2 + 16, BOARD.w - next.w / 2 - 16);
  const y = clamp(next.y, BOARD.top + next.h / 2 - 12, BOARD.bottom - next.h / 2 + 12);
  return set(b, "c5.board", [...all, settle({ ...next, x, y })]);
}

/** A frame for a photo of this shape, its longer side 170. */
export function frameFor(wide: number, tall: number): { w: number; h: number } {
  const k = wide > 0 && tall > 0 ? 170 / Math.max(wide, tall) : 0;
  return k ? { w: Math.round(wide * k), h: Math.round(tall * k) } : { w: 170, h: 128 };
}

/** How far a turned piece reaches from its middle, down or up the page. */
export function reach(p: Piece): number {
  const a = (p.r * Math.PI) / 180;
  const w = p.kind === "word" ? p.h * 3 : p.w;
  return (Math.abs(w * Math.sin(a)) + Math.abs(p.h * Math.cos(a))) / 2;
}
