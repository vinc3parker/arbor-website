import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";
import type { Book } from "@/lib/planner/book";
import { getPhoto, photoIds } from "@/lib/planner/store";
import { pdf, type PdfPage, type PdfWord } from "@/lib/planner/pdf";
import { PrintedBack, PrintedCover } from "./Cover";
import { BookPage, PAGE_COUNT } from "./book/Pages";
import { draw, toBlob } from "./picture";

// Makes the things they keep, out of sight: each page is laid out just off the screen as it's printed, and drawn.

/** A page as it's printed: the cover they chose is page 1, and its cloth goes round the back. */
export function Printed({ book, n, photos }: { book: Book; n: number; photos: Record<string, string> }) {
  if (n === 1) return <PrintedCover book={book} />;
  if (n === PAGE_COUNT) return <PrintedBack cover={book.cover} />;
  return <BookPage b={book} n={n} photos={photos} />;
}

export async function withPhotos<T>(book: Book, make: (photos: Record<string, string>) => Promise<T>): Promise<T> {
  const photos: Record<string, string> = {};
  for (const id of photoIds(book)) {
    const blob = await getPhoto(id).catch(() => null);
    if (blob) photos[id] = URL.createObjectURL(blob);
  }
  try { return await make(photos); } finally { Object.values(photos).forEach((u) => URL.revokeObjectURL(u)); }
}

/** The fonts its words are set in. A page can be the first to use one, and it would be drawn in another if nobody waited. */
async function fontsFor(el: HTMLElement): Promise<void> {
  const wanted = new Map<string, string>();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.textContent?.trim() || !node.parentElement) continue;
    const s = getComputedStyle(node.parentElement);
    const font = `${s.fontStyle} ${s.fontWeight} 16px ${s.fontFamily}`;
    wanted.set(font, (wanted.get(font) ?? "") + node.textContent);
  }
  await Promise.all([...wanted].map(([font, words]) => document.fonts.load(font, words).catch(() => [])));
}

/** Lay something out off the screen, hand it over, and clear it away. */
export async function offscreen<T>(what: ReactNode, then: (el: HTMLElement) => Promise<T>): Promise<T> {
  const box = document.createElement("div");
  box.className = "pl-unseen";
  box.setAttribute("aria-hidden", "true");
  box.inert = true;
  (document.querySelector(".pl") ?? document.body).append(box);
  const root = createRoot(box);
  try {
    flushSync(() => root.render(what));
    await new Promise((r) => setTimeout(r, 30));
    const el = box.firstElementChild as HTMLElement;
    await fontsFor(el);
    return await then(el);
  } finally {
    root.unmount();
    box.remove();
  }
}

/** Every word on a laid-out page, and where it is. */
function wordsOn(el: HTMLElement): PdfWord[] {
  const page = el.getBoundingClientRect();
  const out: PdfWord[] = [];
  const range = document.createRange();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    for (const m of (node.textContent ?? "").matchAll(/\S+/g)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (r.width > 1 && r.height > 1) out.push({ t: m[0], x: (r.x - page.x) / page.width, y: (r.y - page.y) / page.width, w: r.width / page.width, h: r.height / page.width });
    }
  }
  return out;
}

/** Pages of the book as a PDF, at their true A5 size. 0 is the sheet for the fridge. */
export function pressPages(book: Book, pages: number[], title: string, { onPage, signal }: { onPage?: (done: number) => void; signal?: AbortSignal } = {}): Promise<Blob> {
  return withPhotos(book, async (photos) => {
    const made: PdfPage[] = [];
    for (const n of pages) {
      signal?.throwIfAborted();
      made.push(await offscreen(<div className="pl-readerpage"><Printed book={book} n={n} photos={photos} /></div>, async (el) => {
        const words = wordsOn(el);
        const c = await draw(el, 2.2);
        const page = { width: c.width, height: c.height, words, jpeg: new Uint8Array(await (await toBlob(c, "image/jpeg", 0.84)).arrayBuffer()) };
        c.width = 0;
        return page;
      }));
      onPage?.(made.length);
    }
    return pdf(made, title);
  });
}

export const wholeBook = Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);

/** A picture of something, on its own. */
export const pressPicture = (book: Book, what: (photos: Record<string, string>) => ReactNode): Promise<Blob> =>
  withPhotos(book, (photos) => offscreen(what(photos), async (el) => toBlob(await draw(el, 3), "image/jpeg", 0.93)));
