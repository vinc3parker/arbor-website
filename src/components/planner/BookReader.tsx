"use client";

import { useEffect, useMemo, useState } from "react";
import type { Book } from "@/lib/planner/book";
import { getBook, getPhoto, photoIds } from "@/lib/planner/store";
import { BookPage, PAGE_COUNT } from "./book/Pages";
import { useObjectUrls } from "./ui";

// The reader and print view: /year/book?b=<id>[&page=19]. Every page at its
// true A5 size, so printing (or "Save as PDF") gives the real book.

export function BookReader() {
  const [book, setBook] = useState<Book | null | undefined>(undefined);
  const [only, setOnly] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const u = new URL(window.location.href);
    const p = Number(u.searchParams.get("page"));
    const id = u.searchParams.get("b");
    const f = () => setZoom(Math.min(1, (window.innerWidth - 24) / 559));
    (id ? getBook(id) : Promise.resolve(null))
      .catch(() => null)
      .then((b) => {
        if (p >= 1 && p <= PAGE_COUNT) setOnly(p);
        f();
        setBook(b);
      });
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);

  const ids = useMemo(() => (book ? photoIds(book) : []), [book]);
  const photos = useObjectUrls(ids, getPhoto);

  if (book === undefined) return <div className="pl" />;
  if (book === null)
    return (
      <div className="pl" style={{ display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
        <p>This book isn’t on this device. <a href="/year/write" className="pl-link pl-link--light">Go to your shelf</a></p>
      </div>
    );

  const pages = only ? [only] : Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);
  return (
    <div className="pl">
      <header className="pl-top pl-noprint">
        <a href={`/year/write?b=${book.id}`} className="pl-brand">← {book.title}</a>
        <span style={{ fontSize: 13, color: "var(--text-2)" }}>{only ? `Page ${only}` : `${PAGE_COUNT} pages · A5`}</span>
        <button type="button" className="pl-btn pl-btn--main pl-btn--small" style={{ marginLeft: "auto" }} onClick={() => window.print()}>
          {only ? "Print this page" : "Print, or save as PDF"}
        </button>
      </header>
      <p className="pl-hint pl-noprint" style={{ textAlign: "center", margin: "14px auto 0", padding: "0 16px" }}>
        In the print window, choose A5 paper (or “Save as PDF”), no margins, and turn off headers and footers.
      </p>
      <main style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, padding: "20px 12px 48px" }}>
        {pages.map((n) => (
          <div key={n} className="pl-readerpage" style={{ zoom } as React.CSSProperties}>
            <BookPage b={book} n={n} photos={photos} />
          </div>
        ))}
      </main>
    </div>
  );
}
