"use client";

import { useEffect, useMemo, useState } from "react";
import type { Book } from "@/lib/planner/book";
import { withoutHardParts, wroteHardParts } from "@/lib/planner/derive";
import { getBook, getPhoto, photoIds } from "@/lib/planner/store";
import { BookPage, PAGE_COUNT } from "./book/Pages";
import { useObjectUrls } from "./ui";

// The reader and print view: /year/book?b=<id>[&page=23]. Every page at its
// true A5 size, so printing (or "Save as PDF") gives the real book.

export function BookReader() {
  const [book, setBook] = useState<Book | null | undefined>(undefined);
  const [only, setOnly] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [leaveOut, setLeaveOut] = useState(false);

  useEffect(() => {
    const u = new URL(window.location.href);
    const p = u.searchParams.get("page") === "fridge" ? 0 : Number(u.searchParams.get("page") ?? NaN);
    const id = u.searchParams.get("b");
    const f = () => setZoom(Math.min(1, (window.innerWidth - 24) / 559));
    (id ? getBook(id) : Promise.resolve(null))
      .catch(() => null)
      .then((b) => {
        if (p >= 0 && p <= PAGE_COUNT) setOnly(p);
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

  const pages = only !== null ? [only] : Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);
  const shown = leaveOut ? withoutHardParts(book) : book;
  return (
    <div className="pl">
      <header className="pl-top pl-noprint">
        <a href={`/year/write?b=${book.id}`} className="pl-brand">Back to {book.title}</a>
        <span className="pl-readernote">{only === 0 ? "For the fridge" : only ? `Page ${only}` : `${PAGE_COUNT} pages · A5`}</span>
        <button type="button" className="pl-btn pl-btn--main pl-btn--small" style={{ marginLeft: "auto", whiteSpace: "nowrap", flex: "none" }} onClick={() => window.print()}>
          {only !== null ? "Print this page" : "Print or save PDF"}
        </button>
      </header>
      <p className="pl-hint pl-noprint" style={{ textAlign: "center", margin: "14px auto 0", padding: "0 16px" }}>
        In the print window, choose A5 paper (or “Save as PDF”), no margins, and turn off headers and footers.
      </p>
      {only === null && wroteHardParts(book) && (
        <label className="pl-leaveout pl-noprint">
          <input type="checkbox" checked={leaveOut} onChange={(e) => setLeaveOut(e.target.checked)} />
          Leave out the hard parts, on pages 9 and 13
        </label>
      )}
      <main style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, padding: "20px 12px 48px" }}>
        {pages.map((n) => (
          <div key={n} className="pl-readerpage" style={{ zoom } as React.CSSProperties}>
            <BookPage b={shown} n={n} photos={photos} />
          </div>
        ))}
      </main>
    </div>
  );
}
