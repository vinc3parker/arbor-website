"use client";

import { useEffect, useMemo, useState } from "react";
import type { Book } from "@/lib/planner/book";
import { withoutHardParts, wroteHardParts } from "@/lib/planner/derive";
import { loginTo } from "@/lib/planner/account";
import { getBook, getPhoto, photoIds } from "@/lib/planner/store";
import { bookletSides } from "@/lib/planner/booklet";
import { PAGE_COUNT } from "./book/Pages";
import { Printed } from "./press";
import { useObjectUrls } from "./ui";

// The print view: /year/book?b=<id>[&as=booklet | &page=23 | &page=fridge]. As a PDF it's the 38 pages at their true A5
// size, in order. As a booklet they're two to a side of A4, in the order that comes right once the pile is folded,
// with two blank ones at the back to make up the last sheet.

type As = "pdf" | "booklet";
const TITLE: Record<As, string> = { pdf: "A PDF to keep", booklet: "A booklet to fold" };

export function BookReader() {
  const [book, setBook] = useState<Book | null | undefined>(undefined);
  const [only, setOnly] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [as, setAs] = useState<As>("pdf");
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
        if (u.searchParams.get("as") === "booklet") setAs("booklet");
        f();
        setBook(b);
        // It's the name the browser gives the file they save.
        if (b) document.title = b.title;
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
        <p>This book isn’t in this browser. If you saved it to your Arbor account, <a href={loginTo("/year/write")} className="pl-link pl-link--light">log in to open it</a></p>
      </div>
    );

  const shown = leaveOut ? withoutHardParts(book) : book;
  const page = (n: number) => <Printed key={n} book={shown} n={n} photos={photos} />;
  const folded = only === null && as === "booklet";
  const sides = bookletSides(PAGE_COUNT);
  const side = (n: number | null) => (n === null ? <div key="blank" className="pl-printpage" style={{ width: 559, height: 794, background: "#f6efe0" }} /> : page(n));
  return (
    <div className="pl" data-print={folded ? "booklet" : "pages"}>
      {/* The paper's size can't depend on anything but the sheet, so the booklet brings its own. */}
      {folded && <style>{"@page { size: 297mm 210mm; margin: 0; }"}</style>}
      <header className="pl-top pl-noprint">
        <a href={`/year/write?b=${book.id}`} className="pl-brand">Back to {book.title}</a>
        <button type="button" className="pl-btn pl-btn--main pl-btn--small" style={{ marginLeft: "auto", whiteSpace: "nowrap", flex: "none" }} onClick={() => window.print()}>
          {only !== null ? "Print this page" : folded ? "Print the booklet" : "Save the PDF"}
        </button>
      </header>
      <div className="pl-how pl-noprint">
        {only === null && (
          <div className="pl-as" role="group" aria-label="How you’d like it">
            {(["pdf", "booklet"] as const).map((x) => <button key={x} type="button" aria-pressed={as === x} onClick={() => setAs(x)}>{TITLE[x]}</button>)}
          </div>
        )}
        <p>{only !== null ? "It prints at A5, half a sheet of A4." : folded ? `${sides.length / 2} sheets of A4, with two blank pages at the back so it folds evenly. Print on both sides, flipped on the short edge, then fold the pile in half.` : <>In the print window, choose Save as PDF<span className="pl-phoneonly">, or share it to keep it</span>.</>}</p>
        {only === null && wroteHardParts(book) && (
          <label className="pl-leaveout">
            <input type="checkbox" checked={leaveOut} onChange={(e) => setLeaveOut(e.target.checked)} />
            Leave out the hard parts
          </label>
        )}
      </div>
      {only !== null ? <main className="pl-one"><div className="pl-readerpage" style={{ zoom } as React.CSSProperties}>{page(only)}</div></main>
        : folded ? (
          <main className="pl-sheets" data-as="booklet">
            {sides.map(([l, r], i) => (
              <figure key={i}>
                <div className="pl-readerpage pl-side">{side(l)}{side(r)}</div>
                <figcaption className="pl-noprint">Sheet {Math.floor(i / 2) + 1}, {i % 2 ? "back" : "front"}</figcaption>
              </figure>
            ))}
          </main>
        ) : <main className="pl-sheets" data-as="pdf">{Array.from({ length: PAGE_COUNT }, (_, i) => <div key={i} className="pl-readerpage">{page(i + 1)}</div>)}</main>}
    </div>
  );
}
