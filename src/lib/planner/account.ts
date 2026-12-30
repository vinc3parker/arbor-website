import type { ConsentItem } from "../app-consent";
import { photoIds, type Book } from "./book.ts";
import type { PassedOn } from "./learn.ts";

// A book in someone's Arbor account (docs/arbor-year.md §9.2). Once it's there, the account's copy is the book: it opens
// wherever they log in, and this browser doesn't keep one. The only thing held here is writing the account hasn't got
// yet, until it has, so nothing is lost when the connection is.

export interface Kept { book: Book; savedAt: string }
export type Look = { in: false } | { in: true; who: string; email: string | null; books: Kept[]; agree: ConsentItem[] };
/** Why something didn't reach the account. */
export type Why = "out" | "agree" | "changed" | "gone" | "year" | "big" | "failed";
export class NotKept extends Error {
  why: Why;
  constructor(why: Why) { super(why); this.why = why; }
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PATH = new RegExp(`^${UUID}(/goals|/photos(/${UUID})?)?$`, "i");
/** The address in Core for one of the planner's, or null for anything else. */
export function corePath(parts: string[], goals: string | null = null): string | null {
  const path = parts.join("/");
  return PATH.test(path) ? `/${path}${goals === "remove" ? "?goals=remove" : ""}` : null;
}

export function uuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const isUuid = (s: string) => new RegExp(`^${UUID}$`, "i").test(s);
const photoKey = (id: string) => id.replace(/^p-/, "");

/** Books and photos made in an older browser have ids the account can't use. They get new ones on the way in. */
export function fitted(book: Book): { book: Book; was: Record<string, string> } {
  const was: Record<string, string> = {};
  let json = JSON.stringify(book);
  for (const id of new Set(photoIds(book))) {
    const now = isUuid(photoKey(id)) ? id : `p-${uuid()}`;
    was[now] = id;
    if (now !== id) json = json.replaceAll(JSON.stringify(id), JSON.stringify(now));
  }
  const out = JSON.parse(json) as Book;
  return { book: isUuid(out.id) ? out : { ...out, id: uuid() }, was };
}

/** What makes two copies of a book different: not the time it's been open for. */
const gist = (b: Book) => JSON.stringify({ ...b, timeMs: 0, sittings: 0, updatedAt: "" });
/** And what makes them worth asking about: not which page it's open at either. */
const words = (b: Book) => gist({ ...b, at: null });

// ---------- talking to the account

const CODES: Record<string, Why> = { OUT: "out", UNAUTHORIZED: "out", CONSENT_REQUIRED: "agree", BOOK_CHANGED: "changed", NO_BOOK: "gone", YEAR_TAKEN: "year", PAYLOAD_TOO_LARGE: "big", TOO_MANY_PHOTOS: "big" };

async function ask<T>(method: string, path: string, body?: unknown, keepalive = false): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/year/account${path}`, { method, cache: "no-store", keepalive, ...(body !== undefined && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }) });
  } catch {
    throw new NotKept("failed");
  }
  const said = (await res.json().catch(() => null)) as { data?: T; error?: { code?: string } } | null;
  if (!res.ok) throw new NotKept(CODES[said?.error?.code ?? ""] ?? (res.status === 401 ? "out" : res.status === 413 ? "big" : "failed"));
  return (path === "" ? said : said?.data) as T;
}

// ---------- what's known about the account on this page

/** For each book in the account: which save the copy here grew from, and what that save had in it. A new one has no save yet. */
const saves = new Map<string, { savedAt: string | null; gist: string; words: string }>();
const pics = new Map<string, Blob>();
const bookOf = new Map<string, string>();
let who: string | null = null;

export const isKept = (id: string): boolean => saves.has(id);

function know({ book, savedAt }: Kept): void {
  saves.set(book.id, { savedAt, gist: gist(book), words: words(book) });
  for (const p of photoIds(book)) bookOf.set(p, book.id);
}

/** Someone who has never logged in here has no cookie for it, so there's nobody to ask about. */
const maybeIn = () => /(^|;\s*)sb-[^=]+=/.test(document.cookie);

export async function look(): Promise<Look> {
  // Anything still on its way goes first, so what comes back has it in.
  await sending?.catch(() => {});
  const got: Look = maybeIn() ? await ask<Look>("GET", "") : { in: false };
  saves.clear();
  who = got.in ? got.who : null;
  if (!got.in) return got;
  got.books.forEach(know);
  // Writing that's still held grew from an older save. Saying so is what stops it going over a newer one.
  const h = held();
  const there = h?.who === who && got.books.find((k) => k.book.id === h.book.id);
  if (h && there && there.savedAt !== h.base && words(there.book) !== words(h.book)) {
    saves.set(h.book.id, { savedAt: h.base, gist: "", words: "" });
    for (const p of photoIds(h.book)) bookOf.set(p, h.book.id);
  }
  return got;
}

export const agree = (keys: string[]): Promise<unknown> => ask("POST", "", { agreed: keys });

// ---------- writing the account hasn't got yet

const HELD = "arbor-planner-unsent";
interface Held { who: string; base: string | null; book: Book }

export function held(): Held | null {
  try {
    const h = JSON.parse(localStorage.getItem(HELD) ?? "null") as Held | null;
    return h?.book?.id && h.who ? h : null;
  } catch { return null; }
}
const hold = (h: Held) => { try { localStorage.setItem(HELD, JSON.stringify(h)); } catch { /* no room: it's still on the page, and still being sent */ } };
const letGo = (id: string) => { try { if (held()?.book.id === id) localStorage.removeItem(HELD); } catch { /* nothing was held */ } };

/** What someone wrote here that never reached their account: theirs only, and only if the account's copy hasn't moved on. */
export function unsent(books: Kept[]): { book: Book; clash: "changed" | "gone" | null } | null {
  const h = held();
  if (!h || h.who !== who) return null;
  const there = books.find((k) => k.book.id === h.book.id);
  if (!there) return { book: h.book, clash: "gone" };
  if (words(there.book) === words(h.book)) { letGo(h.book.id); return null; }
  return { book: h.book, clash: there.savedAt !== h.base ? "changed" : null };
}

// ---------- saving, one at a time and always the latest

let sending: Promise<void> | null = null;
let latest: Book | null = null;

async function send(leaving: boolean): Promise<void> {
  while (latest) {
    const book = latest;
    const last = saves.get(book.id);
    if (!last) throw new NotKept("failed");
    const now = gist(book);
    if (now !== last.gist) {
      const body = { book, base: last.savedAt };
      // A page being closed can only finish sending something small. Anything bigger is held, and goes next time.
      const small = leaving && JSON.stringify(body).length < 60_000;
      const { savedAt } = await ask<{ savedAt: string }>("PUT", `/books/${book.id}`, body, small);
      saves.set(book.id, { savedAt, gist: now, words: words(book) });
    }
    if (latest === book) { latest = null; letGo(book.id); }
    else if (who) hold({ who, base: saves.get(book.id)!.savedAt, book: latest });
  }
}

/** Save a book that's in the account. What's written while a save is on its way goes in the next one. */
export function save(book: Book, leaving = false): Promise<void> {
  const last = saves.get(book.id);
  if (!last || !who) return Promise.reject(new NotKept("out"));
  for (const p of photoIds(book)) bookOf.set(p, book.id);
  if (!sending && gist(book) === last.gist) { latest = null; letGo(book.id); return Promise.resolve(); }
  latest = book;
  hold({ who, base: last.savedAt, book });
  sending ??= send(leaving).finally(() => { sending = null; });
  return sending;
}

/** The account's copy, if it isn't the one that's open here. */
export async function newer(id: string): Promise<Kept | null> {
  if (sending || latest) return null;
  const got = await ask<Kept>("GET", `/books/${id}`);
  if (sending || latest || got.savedAt === saves.get(id)?.savedAt) return null;
  know(got);
  return got;
}

/** Whether this copy only has a different page open, so there's nothing of theirs to choose between. */
export const onlyMoved = (book: Book): boolean => words(book) === saves.get(book.id)?.words;

/**
 * They've changed it in two places. Take the account's copy, or save this one over it. Answers with the book they have
 * now: none if they deleted it somewhere else and don't want this copy back.
 */
export async function settle(book: Book, mine: boolean): Promise<Book | null> {
  const got = await ask<Kept>("GET", `/books/${book.id}`).catch((e) => { if (e instanceof NotKept && e.why === "gone") return null; throw e; });
  latest = null;
  if (mine) {
    saves.set(book.id, { savedAt: got?.savedAt ?? null, gist: "", words: "" });
    await save(book);
    return book;
  }
  letGo(book.id);
  if (got) know(got);
  else saves.delete(book.id);
  return got?.book ?? null;
}

// ---------- moving a book in, and taking it out

const asText = (blob: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result));
  r.onerror = () => rej(new NotKept("failed"));
  r.readAsDataURL(blob);
});

/** Put a book in the account: its photos, then the book, so it's never there with any missing. */
export async function moveIn(book: Book, photo: (id: string) => Promise<Blob | null>, say: (done: number, of: number) => void): Promise<Book> {
  const { book: fit, was } = fitted(book);
  const ids = Object.keys(was);
  const there = new Set(ids.length ? (await ask<{ ids: string[] }>("GET", `/books/${fit.id}/photos`)).ids : []);
  for (const [i, id] of ids.entries()) {
    say(i, ids.length);
    const blob = await photo(was[id]);
    if (!blob) continue;
    if (!there.has(photoKey(id).toLowerCase())) await ask("PUT", `/books/${fit.id}/photos/${photoKey(id)}`, { image: await asText(blob) });
    pics.set(id, blob);
  }
  say(ids.length, ids.length);
  const { savedAt } = await ask<{ savedAt: string }>("PUT", `/books/${fit.id}`, { book: fit, base: null });
  know({ book: fit, savedAt });
  return fit;
}

export async function addPhoto(blob: Blob, bookId: string): Promise<string> {
  const id = uuid();
  await ask("PUT", `/books/${bookId}/photos/${id}`, { image: await asText(blob) });
  pics.set(`p-${id}`, blob);
  bookOf.set(`p-${id}`, bookId);
  return `p-${id}`;
}

export async function photo(id: string): Promise<Blob | null> {
  const have = pics.get(id);
  if (have) return have;
  const book = bookOf.get(id);
  if (!book || !saves.has(book)) return null;
  const { image } = await ask<{ image: string }>("GET", `/books/${book}/photos/${photoKey(id)}`);
  const blob = await (await fetch(image)).blob();
  pics.set(id, blob);
  return blob;
}

export async function remove(id: string, goalsToo: boolean): Promise<void> {
  await ask("DELETE", `/books/${id}${goalsToo ? "?goals=remove" : ""}`);
  saves.delete(id);
  if (latest?.id === id) latest = null;
  letGo(id);
}

// ---------- the goals their apps have from it

/** Which goals they have, and since when. A book written in after that has newer words for them. */
export const goalsOut = (id: string): Promise<{ slots: string[]; since: string | null }> => ask("GET", `/books/${id}/goals`);
export const passGoals = async (sent: PassedOn): Promise<string[]> => (await ask<{ slots: string[] }>("PUT", `/books/${sent.book}/goals`, sent)).slots;

// ---------- which year's planner is in an account, so this browser can offer to log in to it

const HOME = "arbor-planner-account";
/** The year and nothing else: not whose it is. */
export const homeYear = (): number | null => { try { return Number(localStorage.getItem(HOME)) || null; } catch { return null; } };
export const setHome = (year: number | null) => { try { if (year) localStorage.setItem(HOME, String(year)); else localStorage.removeItem(HOME); } catch { /* it asks again next time */ } };

export const loginTo = (to: string, make = false) => `/login?${make ? "mode=signup&" : ""}redirect=${encodeURIComponent(to)}`;
