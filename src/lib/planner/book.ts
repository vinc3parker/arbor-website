// The book as data (docs/arbor-year.md §11.1). One object per book, the same
// shape on the device and (later) in the account. App screens and book pages
// both render from it. Answers live under stable dotted keys, so a step can
// change its layout without losing anyone's writing.

import { lineText, type LineId } from "./lines.ts";

/** It goes up when pages come out of the book, so a page number kept by an older one has moved (`renumbered`). */
export const BOOK_VERSION = 5;

export type ChapterId = "c1" | "c2" | "c3" | "c4" | "c5" | "c6" | "c7";
export const CHAPTER_IDS: ChapterId[] = ["c1", "c2", "c3", "c4", "c5", "c6", "c7"];

export type CoverId = "rings" | "daylight" | "leaves" | RetiredCover;
/** The first 2027 set. No longer offered, but a book begun with one keeps it. */
export type RetiredCover = "contour" | "tide" | "marmalade" | "meadow" | "kiln" | "weave";

/** A line changed after its chapter dried: the original stays, struck through. */
export interface Crossing {
  original: string;
  replacement: string;
  at: string;
}

export interface Book {
  v: number;
  id: string;
  year: number;
  /** "My 2027". */
  title: string;
  cover: CoverId;
  name: string;
  /** What the paper band round it says, if they put one on. */
  line: LineId | null;
  begunAt: string;
  sealedAt: string | null;
  /** Each chapter's dry date, once finished. Until then its ink is wet. */
  dry: Partial<Record<ChapterId, string>>;
  answers: Record<string, unknown>;
  /** Keyed by answer path. */
  crossings: Record<string, Crossing>;
  /** Where they were, so they can carry on. */
  at: string | null;
  timeMs: number;
  sittings: number;
  updatedAt: string;
}

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "b-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** The year a book written now is for: December plans next year, January this one. */
export function bookYear(now: Date = new Date()): number {
  return now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
}

export function newBook(cover: CoverId, name: string, now: Date = new Date(), line: LineId | null = null): Book {
  const year = bookYear(now);
  const iso = now.toISOString();
  return {
    v: BOOK_VERSION,
    id: uuid(),
    year,
    title: `My ${year}`,
    cover,
    name: name.trim().slice(0, 40),
    line,
    begunAt: iso,
    sealedAt: null,
    dry: {},
    answers: {},
    crossings: {},
    at: null,
    timeMs: 0,
    sittings: 1,
    updatedAt: iso,
  };
}

// ---------- answers by path

export function get<T = unknown>(book: Book, path: string): T | undefined {
  return book.answers[path] as T | undefined;
}

export function str(book: Book, path: string): string {
  const v = book.answers[path];
  return typeof v === "string" ? v : "";
}

export function list<T = unknown>(book: Book, path: string): T[] {
  const v = book.answers[path];
  return Array.isArray(v) ? (v as T[]) : [];
}

export function set(book: Book, path: string, value: unknown): Book {
  const answers = { ...book.answers };
  if (value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) delete answers[path];
  else answers[path] = value;
  return { ...book, answers, updatedAt: new Date().toISOString() };
}

/** A line as first written: an answer of its own, or one cell of a list ("c1.proud.0.did"). */
export function written(book: Book, path: string): string {
  const own = str(book, path);
  if (own) return own;
  // One line of a part of the map (map.ts): "c3.life.health.1".
  const line = /^(c3\.life\.\w+)\.(\d+)$/.exec(path);
  if (line) return str(book, line[1]).split("\n").filter((x) => x.trim())[Number(line[2])]?.trim() ?? "";
  const m = /^(.+)\.(\d+)\.(\w+)$/.exec(path);
  const v = m ? list<Record<string, unknown> | null>(book, m[1])[Number(m[2])]?.[m[3]] : undefined;
  return typeof v === "string" ? v : "";
}

/** The text a line shows now: the replacement if it was crossed out. */
export function current(book: Book, path: string): string {
  const c = book.crossings[path];
  return c ? c.replacement : written(book, path);
}

/** A list of written rows as they read now, with crossed-out cells replaced. */
export function rows<T extends object>(book: Book, key: string): T[] {
  const prefix = `${key}.`;
  const crossed = Object.keys(book.crossings).filter((p) => p.startsWith(prefix));
  const all = list<T>(book, key);
  if (!crossed.length) return all;
  const out = all.map((r) => (r ? { ...r } : r));
  for (const p of crossed) {
    const [i, k] = p.slice(prefix.length).split(".");
    const row = out[Number(i)] as Record<string, unknown> | undefined;
    if (row) row[k] = book.crossings[p].replacement;
  }
  return out;
}

export function cross(book: Book, path: string, replacement: string): Book {
  const original = book.crossings[path]?.original ?? written(book, path);
  return {
    ...book,
    crossings: { ...book.crossings, [path]: { original, replacement, at: new Date().toISOString() } },
    updatedAt: new Date().toISOString(),
  };
}

export function chapterOf(path: string): ChapterId | null {
  const c = path.slice(0, 2);
  return (CHAPTER_IDS as string[]).includes(c) ? (c as ChapterId) : null;
}

export function isDry(book: Book, path: string): boolean {
  if (path === "c6.first.how") return false; // it hasn't happened yet when they write the rest, so this one line stays open, even in a sealed book
  const c = path === "c2.others.said" ? undefined : chapterOf(path); // someone else's answer can come after the part is finished
  return !!(c && book.dry[c]) || !!book.sealedAt;
}

export function dryChapter(book: Book, ch: ChapterId, now: Date = new Date()): Book {
  if (book.dry[ch]) return book;
  return { ...book, dry: { ...book.dry, [ch]: now.toISOString() }, updatedAt: now.toISOString() };
}

export function seal(book: Book, now: Date = new Date()): Book {
  const dry: Book["dry"] = { ...book.dry };
  for (const c of CHAPTER_IDS) dry[c] ??= now.toISOString();
  return { ...book, dry, sealedAt: now.toISOString(), updatedAt: now.toISOString() };
}

/** Chapters open in order, each once the one before is written. One with writing in it stays open whatever comes before. */
export function chapterOpen(book: Book, ch: ChapterId): boolean {
  if (book.sealedAt || book.dry[ch]) return true;
  if (CHAPTER_IDS.slice(0, CHAPTER_IDS.indexOf(ch)).every((c) => book.dry[c])) return true;
  return Object.keys(book.answers).some((k) => k.startsWith(`${ch}.`));
}

/** Sealing can't be undone, so it waits for every chapter. */
export const canSeal = (book: Book): boolean => !book.sealedAt && CHAPTER_IDS.every((c) => book.dry[c]);

export function chaptersWritten(book: Book): number {
  return CHAPTER_IDS.filter((c) => book.dry[c]).length;
}

/** "1 hr 4 min", "38 min". */
export function timeLabel(ms: number): string {
  const mins = Math.max(1, Math.round(ms / 60000));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "5 January 2027". */
export function longDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

/** Every photo id a book refers to (answers hold them as "photo" fields). */
export function photoIds(book: Book): string[] {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string" && v.startsWith("p-")) out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(book.answers);
  return out;
}

/** Is this something we can open as a book? Used for the book file and storage. */
export function isBook(v: unknown): v is Book {
  if (!v || typeof v !== "object") return false;
  const b = v as Record<string, unknown>;
  return typeof b.id === "string" && typeof b.year === "number" && typeof b.answers === "object" && b.answers !== null && typeof b.cover === "string";
}

/** Where each page went, each time the pages changed. 2: "what's real by then" and the page for one line. 3: the first week and across my life became one page of hard days, and two pages of notes became one. 4: the calendar went from two pages to four, and the notes from one to three. 5: the notes went back to one. */
const MOVED: [v: number, to: (n: number) => number][] = [
  [2, (n) => (n < 21 ? n : Math.max(21, n - (n < 24 ? 1 : 2)))],
  [3, (n) => (n < 34 ? n : n === 34 ? 33 : n < 37 ? 34 : n - 2)],
  [4, (n) => (n < 27 ? n : n === 27 ? 28 : n < 35 ? n + 2 : n + 4)],
  [5, (n) => (n < 37 ? n : n < 39 ? 36 : n - 2)],
];
const renumbered = (at: string, v: number) => at.replace(/^p(\d+)$/, (_, n) => `p${MOVED.reduce((x, [since, to]) => (v < since ? to(x) : x), Number(n))}`);

/** Every page of notes there has been, in the order they were in. There's one now, and it holds what was on all of them. */
const NOTES = ["notes.28", "notes.29", "notes.30", "notes.2", "notes.31", "notes.32"];
const joined = (all: unknown[]) => all.filter((x): x is string => typeof x === "string" && !!x.trim()).join("\n\n");
function oneNote({ answers: a = {}, crossings: c = {} }: Pick<Partial<Book>, "answers" | "crossings">): Pick<Book, "answers" | "crossings"> {
  if (!NOTES.some((k) => k !== "notes.30" && (k in a || k in c))) return { answers: { ...a }, crossings: { ...c } };
  const rest = <V>(from: Record<string, V>) => Object.fromEntries(Object.entries(from).filter(([k]) => !NOTES.includes(k)));
  const was = joined(NOTES.map((k) => a[k]));
  const at = NOTES.map((k) => c[k]?.at ?? "").sort().at(-1);
  return {
    answers: { ...rest(a), ...(was && { "notes.30": was }) },
    crossings: { ...rest(c), ...(at && { "notes.30": { original: was, replacement: joined(NOTES.map((k) => c[k]?.replacement ?? a[k])), at } }) },
  };
}

/** Fill in anything an older or hand-edited book file is missing. */
export function normalise(b: Book): Book {
  const { answers, crossings } = oneNote(b);
  // Their dates were in the last part until 26 December. They're on the calendar that opens Part VI now.
  if ("c7.dates.extra" in answers) { answers["c6.dates"] ??= answers["c7.dates.extra"]; delete answers["c7.dates.extra"]; }
  // So were the paths, the week and the hard days, but the other way: they were in Part VI, and are in Part VII now. All but December, which went with them and came back.
  const moved = <V>(from: Record<string, V>): Record<string, V> => Object.fromEntries(Object.entries(from).map(([k, v]) => [k.replace(/^c6\.plan\.(\d+|#)\.(s0|s1|week|days|stop|ill)$/, "c7.plan.$1.$2").replace(/^c7\.plan\.(\d+|#)\.dec$/, "c6.plan.$1.dec"), v]));
  if (Array.isArray(answers["c6.aside"])) answers["c6.aside"] = answers["c6.aside"].map((a) => ({ ...a, answers: moved(a?.answers ?? {}), crossings: moved(a?.crossings ?? {}) }));
  return {
    ...b,
    answers: moved(answers),
    v: BOOK_VERSION,
    title: b.title || `My ${b.year}`,
    name: typeof b.name === "string" ? b.name : "",
    line: lineText(b.line) ? b.line : null,
    sealedAt: b.sealedAt ?? null,
    dry: b.dry ?? {},
    crossings: moved(crossings),
    at: b.at ? renumbered(b.at, Number(b.v) || 1) : null,
    timeMs: Number(b.timeMs) || 0,
    sittings: Number(b.sittings) || 1,
    updatedAt: b.updatedAt || new Date().toISOString(),
  };
}
