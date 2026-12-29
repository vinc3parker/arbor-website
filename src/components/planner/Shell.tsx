"use client";

import Link from "next/link";
import type { ReactNode } from "react";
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

/**
 * The bar over every screen: the way back to the website, whose book it is, that it's kept, and the way to their shelf.
 * The shelf is where the book lives, so it's here and never on the book. `onLeave` saves the last of what they wrote.
 */
export function TopBar({ book, note, onLeave, onShelf, onAccount }: { book?: Book; note?: ReactNode; onLeave?: () => void; onShelf?: () => void; /** Save it to their Arbor account, while it's only in this browser. */ onAccount?: () => void }) {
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
      {onAccount && <button type="button" className="pl-shelfway pl-keepway" onClick={onAccount}>Save to Arbor</button>}
      {onShelf && (
        <button type="button" className="pl-shelfway" onClick={onShelf}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 16.5h15M4.5 16.5v-11h3v11M7.5 16.5v-13h3v13M12.3 6.4l2.8-.8 2.6 10.2" /></svg>
          <span>Your shelf</span>
        </button>
      )}
      <TestReset />
    </header>
  );
}
