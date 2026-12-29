"use client";

import * as account from "./account";
import { isBook, normalise, photoIds, type Book } from "./book";
import { openHeic } from "./heic";

// Where books are kept (docs/arbor-year.md §9). Until someone saves theirs to their Arbor account it's on this device:
// IndexedDB, with photos stored separately as blobs. Once it's in their account it's only there (account.ts), and
// everything below goes to the account instead.

export { photoIds };

const DB = "arbor-planner";
const BOOKS = "books";
const PHOTOS = "photos";

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(BOOKS)) db.createObjectStore(BOOKS, { keyPath: "id" });
      if (!db.objectStoreNames.contains(PHOTOS)) db.createObjectStore(PHOTOS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      opening = null;
      reject(req.error);
    };
  });
  return opening;
}

function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        req.onsuccess = () => resolve(req.result as T);
        req.onerror = () => reject(req.error);
      }),
  );
}

/** The books on this device, and not in an account. */
export async function hereBooks(): Promise<Book[]> {
  const all = await run<unknown[]>(BOOKS, "readonly", (s) => s.getAll());
  return all.filter(isBook).map(normalise);
}

export interface Shelf {
  books: Book[];
  look: account.Look;
  /** The account couldn't be reached, so there may be books that aren't shown. */
  lost: boolean;
  /** Changed here, and changed or deleted somewhere else: they choose which to keep. */
  clash: { book: Book; how: "changed" | "gone" } | null;
}

/** Every book they have: in their account, if they're logged in, and on this device. */
export async function shelf(): Promise<Shelf> {
  const [here, looked] = await Promise.all([hereBooks().catch(() => []), account.look().catch(() => null)]);
  const look = looked ?? { in: false as const };
  const kept = look.in ? look.books.filter((k) => isBook(k.book)) : [];
  // Until they've agreed to what the account needs, it doesn't say which books it has.
  const told = look.in && !look.agree.length;
  const wrote = told ? account.unsent(kept) : null;
  const books = [...kept.map((k) => normalise(wrote?.book.id === k.book.id ? wrote.book : k.book)), ...here.filter((b) => !kept.some((k) => k.book.id === b.id))];
  if (wrote?.clash === "gone") books.push(normalise(wrote.book));
  if (told) account.setHome(kept.length ? Math.max(...kept.map((k) => k.book.year)) : null);
  return { books: books.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), look, lost: !looked, clash: wrote?.clash ? { book: normalise(wrote.book), how: wrote.clash } : null };
}

export const listBooks = async (): Promise<Book[]> => (await shelf()).books;
export const getBook = async (id: string): Promise<Book | null> => (await listBooks()).find((b) => b.id === id) ?? null;

export function putBook(book: Book, leaving = false): Promise<unknown> {
  return account.isKept(book.id) ? account.save(book, leaving) : run(BOOKS, "readwrite", (s) => s.put(book));
}

async function clear(book: Book): Promise<void> {
  for (const id of photoIds(book)) await run(PHOTOS, "readwrite", (s) => s.delete(id));
  await run(BOOKS, "readwrite", (s) => s.delete(book.id));
}

export async function deleteBook(book: Book, goalsToo = false): Promise<void> {
  if (!account.isKept(book.id)) return clear(book);
  await account.remove(book.id, goalsToo);
  if (account.homeYear() === book.year) account.setHome(null);
}

/** Move a book from this device into their account. It's cleared from here once the account has all of it, and never before. */
export async function toAccount(book: Book, say: (done: number, of: number) => void): Promise<Book> {
  const kept = await account.moveIn(book, herePhoto, say);
  account.setHome(kept.year);
  // If clearing it fails, there's a copy too many, which is better than one too few.
  await clear(book).catch(() => {});
  return kept;
}

export async function putPhoto(blob: Blob, book?: Book): Promise<string> {
  if (book && account.isKept(book.id)) return account.addPhoto(blob, book.id);
  const id = `p-${account.uuid()}`;
  await run(PHOTOS, "readwrite", (s) => s.put(blob, id));
  return id;
}

async function herePhoto(id: string): Promise<Blob | null> {
  const b = await run<unknown>(PHOTOS, "readonly", (s) => s.get(id));
  return b instanceof Blob ? b : null;
}

export const getPhoto = async (id: string): Promise<Blob | null> => (await herePhoto(id).catch(() => null)) ?? account.photo(id);

export function deletePhoto(id: string): Promise<unknown> {
  return run(PHOTOS, "readwrite", (s) => s.delete(id));
}

/** The browser's own way first, then as a picture (Safari can show HEIC), then the HEIC converter. */
async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file);
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } catch {
      return await openHeic(file);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/** Shrink a photo before it's stored: phones make huge files, and the page is A5. Fails if this browser can't open it. */
export async function shrink(file: File, max = 1600): Promise<Blob> {
  const pic = await decode(file);
  const [w, h] = pic instanceof HTMLImageElement ? [pic.naturalWidth, pic.naturalHeight] : [pic.width, pic.height];
  if (!w || !h) throw new Error("not a picture");
  const scale = Math.min(1, max / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no canvas");
  g.fillStyle = "#fff"; // a see-through picture would come out black
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(pic, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("no picture"))), "image/jpeg", 0.85));
}

// ---------- the book file: a way to keep it without an account

export async function exportBook(book: Book): Promise<Blob> {
  const photos: Record<string, string> = {};
  for (const id of photoIds(book)) {
    const b = await getPhoto(id);
    if (b) photos[id] = await new Promise<string>((res) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.readAsDataURL(b);
    });
  }
  return new Blob([JSON.stringify({ kind: "arbor-planner-book", book, photos })], { type: "application/json" });
}

/** Open a book file, unless that would lose something they have here. `says` is why it wasn't. */
export async function openFile(file: File): Promise<{ book: Book } | { says: string }> {
  try {
    const { book } = JSON.parse(await file.text()) as { book?: unknown };
    if (isBook(book)) {
      const same = (await listBooks()).find((b) => b.year === book.year);
      if (same && same.id !== book.id) return { says: `You already have ${same.title} here. There’s one book for each year.` };
      if (same && account.isKept(same.id)) return { says: `${same.title} is already in your Arbor account, so it’s been left alone.` };
      if (same && same.updatedAt > book.updatedAt) return { says: `The ${same.title} that’s here is newer than that copy, so it’s been left alone.` };
    }
    return { book: await importBook(file) };
  } catch {
    return { says: "That file isn’t an Arbor book." };
  }
}

export async function importBook(file: File): Promise<Book> {
  const data = JSON.parse(await file.text()) as { kind?: string; book?: unknown; photos?: Record<string, string> };
  if (data.kind !== "arbor-planner-book" || !isBook(data.book)) throw new Error("not a book file");
  const book = normalise(data.book);
  for (const [id, url] of Object.entries(data.photos ?? {})) {
    if (!id.startsWith("p-") || !url.startsWith("data:image/")) continue;
    const blob = await (await fetch(url)).blob();
    await run(PHOTOS, "readwrite", (s) => s.put(blob, id));
  }
  await putBook(book);
  return book;
}
