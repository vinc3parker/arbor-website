"use client";

import Link from "next/link";
import type { Book } from "@/lib/planner/book";
import { CHAPTERS } from "@/lib/planner/content";
import { LENGTHS, written } from "@/lib/planner/places";
import { TestReset } from "./TestReset";
import { LOGO } from "./ui";

/** A pill for each part, filling as they write it. */
function Pills({ book }: { book: Book }) {
  const done = CHAPTERS.filter((c) => book.dry[c.id]).length;
  return (
    <div className="pl-pills" role="progressbar" aria-label="Your book" aria-valuemin={0} aria-valuemax={7} aria-valuenow={done} aria-valuetext={book.sealedAt ? "Sealed" : `${done} of 7 parts written`}>
      {CHAPTERS.map((c) => <span key={c.id} style={{ flexGrow: LENGTHS[c.id] }}><i style={{ width: `${Math.round(written(book, c.id) * 100)}%` }} /></span>)}
    </div>
  );
}

/** The bar over every screen: the way back to the website, whose book it is, and that it's kept. `onLeave` saves the last of what they wrote. */
export function TopBar({ book, note, onLeave }: { book?: Book; note?: string; onLeave?: () => void }) {
  return (
    <header className="pl-top pl-noprint">
      <Link href="/" onClick={onLeave} className="pl-brand" aria-label="Arbor home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="" />
        <span>Arbor</span>
        <em>{book ? book.title : "Planner"}</em>
      </Link>
      {book && <Pills book={book} />}
      {note && <span className="pl-topnote">{note}</span>}
      <TestReset />
    </header>
  );
}
