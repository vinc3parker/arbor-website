"use client";

import type { Book } from "@/lib/planner/book";
import { CHAPTERS } from "@/lib/planner/content";
import { LENGTHS, written } from "@/lib/planner/places";
import { TestReset } from "./TestReset";
import { LOGO } from "./ui";

/** A pill for each part, filling as they write it. */
function Pills({ book }: { book: Book }) {
  const done = CHAPTERS.filter((c) => book.dry[c.id]).length;
  return (
    <div className="pl-pills" role="progressbar" aria-label="Your book" aria-valuemin={0} aria-valuemax={6} aria-valuenow={done} aria-valuetext={book.sealedAt ? "Sealed" : `${done} of 6 parts written`}>
      {CHAPTERS.map((c) => <span key={c.id} style={{ flexGrow: LENGTHS[c.id] }}><i style={{ width: `${Math.round(written(book, c.id) * 100)}%` }} /></span>)}
    </div>
  );
}

/** The bar over every screen: whose it is, and that it's kept. */
export function TopBar({ book, note, onHome }: { book?: Book; note?: string; onHome?: () => void }) {
  return (
    <header className="pl-top pl-noprint">
      <button type="button" onClick={onHome} className="pl-brand" style={{ all: "unset", cursor: "pointer", display: "flex", alignItems: "center", gap: 9 }} aria-label="Arbor Planner: your contents">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="" style={{ width: 20 }} />
        <span style={{ fontSize: 14, fontWeight: 500 }}>Arbor</span>
        <em className="serif" style={{ fontSize: 15, color: "#cdb898" }}>{book ? book.title : "Planner"}</em>
      </button>
      {book && <Pills book={book} />}
      {note && <span className="pl-topnote">{note}</span>}
      <TestReset />
    </header>
  );
}
