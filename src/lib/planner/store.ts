"use client";

import { isBook, normalise, type Book } from "./book";
import { openHeic } from "./heic";

// The book stays on this device (docs/arbor-year.md §9.1): IndexedDB, with
// photos stored separately as blobs. Nothing here talks to a server.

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

export async function listBooks(): Promise<Book[]> {
  const all = await run<unknown[]>(BOOKS, "readonly", (s) => s.getAll());
  return all.filter(isBook).map(normalise).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getBook(id: string): Promise<Book | null> {
  const b = await run<unknown>(BOOKS, "readonly", (s) => s.get(id));
  return isBook(b) ? normalise(b) : null;
}

export function putBook(book: Book): Promise<unknown> {
  return run(BOOKS, "readwrite", (s) => s.put(book));
}

export async function deleteBook(book: Book): Promise<void> {
  for (const id of photoIds(book)) await run(PHOTOS, "readwrite", (s) => s.delete(id));
  await run(BOOKS, "readwrite", (s) => s.delete(book.id));
}

export async function putPhoto(blob: Blob): Promise<string> {
  const id = "p-" + (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2));
  await run(PHOTOS, "readwrite", (s) => s.put(blob, id));
  return id;
}

export async function getPhoto(id: string): Promise<Blob | null> {
  const b = await run<unknown>(PHOTOS, "readonly", (s) => s.get(id));
  return b instanceof Blob ? b : null;
}

export function deletePhoto(id: string): Promise<unknown> {
  return run(PHOTOS, "readwrite", (s) => s.delete(id));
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
