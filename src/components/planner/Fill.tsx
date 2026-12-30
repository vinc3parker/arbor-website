"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { canSeal, isDry, str, type Book, type ChapterId } from "@/lib/planner/book";
import { CHAPTER_BY_ID } from "@/lib/planner/content";
import { chapterOfPage, finishes, locked, withMark, type Place } from "@/lib/planner/places";
import { SlipBody } from "./Slips";
import { Ctx, useBook } from "./ui";
import { bringAcross } from "./book/across";

// Filling in the book itself. Tapping a place on a page brings a slip of paper with what it needs (Slips.tsx), and the words go
// on the page as they're typed.

export interface SlipActs {
  /** On to the next place, turning the page if that's where it is. */
  next?: { label: string; go: () => void };
  finish: (ch: ChapterId) => void;
  to: (k: string) => void;
  toWriting: () => void;
  toContents: () => void;
  /** The last page, once every part is written. */
  toSeal: () => void;
  close: () => void;
}

/** Where on the page a slip is about. A birthday's is the month it's in. */
const spotFor = (k: string) => document.querySelector<HTMLElement>(`[data-spot="${k.replace(/^born\./, "held.")}"]`);

/** The slip. Where there are two pages it lies on the one they aren't writing on; on a phone it comes up from the bottom. */
export function Slip({ place, wide, acts }: { place: Place; wide: boolean; acts: SlipActs }) {
  const el = useRef<HTMLDivElement>(null);
  const ctx = useBook();
  const { book, update } = ctx;
  const { k, page } = place;
  const first = locked(book, place);
  const ending = k.startsWith("finish.") ? (k.slice(7) as ChapterId) : undefined;

  const done = first ? undefined : finishes(book, place);
  // Choosing which constellation they were, they watch the sky opposite, so this lies on the words instead.
  const sky = k === "finish.c2" && !!book.dry.c2;

  // Writing takes the bookmark along with it.
  const writing = useMemo(() => ({ ...ctx, update: (fn: (b: Book) => Book) => update((b) => withMark(fn(b), page)) }), [ctx, update, page]);

  // Beside the line they tapped, wherever that is on the page, and following it if the slip grows.
  useLayoutEffect(() => {
    const slip = el.current!;
    const spot = spotFor(k);
    const held = slip.offsetParent as HTMLElement | null;
    if (!spot) return;
    const put = () => {
      if (!wide || !held) { slip.style.top = ""; return; }
      const y = spot.getBoundingClientRect().top - held.getBoundingClientRect().top;
      slip.style.top = `${Math.max(12, Math.min(y - 12, held.offsetHeight - slip.offsetHeight - 12))}px`;
    };
    put();
    const o = new ResizeObserver(put);
    o.observe(slip);
    return () => o.disconnect();
  }, [k, wide]);

  // On a phone: sit above the keyboard, with the line they're writing in view over the slip.
  useEffect(() => {
    if (wide) return;
    const slip = el.current!;
    const v = window.visualViewport;
    const lift = () => { if (v) slip.style.bottom = `${Math.max(0, window.innerHeight - v.height - v.offsetTop)}px`; };
    lift();
    v?.addEventListener("resize", lift);
    v?.addEventListener("scroll", lift);
    const spot = spotFor(k);
    if (spot) { bringAcross(spot); window.scrollTo({ top: window.scrollY + spot.getBoundingClientRect().top - 84, behavior: "instant" }); }
    return () => { v?.removeEventListener("resize", lift); v?.removeEventListener("scroll", lift); };
  }, [k, wide]);

  useLayoutEffect(() => {
    // The first line, or in a list or among the ages, the next empty one.
    const boxes = [...el.current!.querySelectorAll<HTMLInputElement>(".pl-ages input.pl-ink")];
    const ink = el.current!.querySelector<HTMLTextAreaElement>("[data-start] > textarea.pl-ink") ?? el.current!.querySelector<HTMLTextAreaElement>("textarea.pl-ink") ?? boxes.find((x) => !x.value) ?? boxes[0];
    if (ink) { ink.focus({ preventScroll: true }); ink.setSelectionRange(ink.value.length, ink.value.length); } else el.current!.focus({ preventScroll: true });
    el.current!.scrollTop = 0;
  }, [k]);

  const main = first ? { label: "Carry on writing", go: acts.toWriting }
    : done ? { label: `Finish Part ${CHAPTER_BY_ID[done].num}`, go: () => acts.finish(done) }
    : sky ? (str(book, "mark.c2") ? { label: "That was me", go: acts.close } : undefined)
    : ending && book.dry[ending] ? (canSeal(book) ? { label: "On to the last page", go: acts.toSeal } : { label: "Back to contents", go: acts.toContents })
    : acts.next;

  // Choosing moves on by itself, so there's no button until something's chosen, and a goal waits for its line about this year.
  const must = main === acts.next && !isDry(book, `${chapterOfPage(page)}.`) && place.empty(book) ? place.must : undefined;

  return (
    <div
      ref={el} className="pl-slip" data-night={sky || undefined} role="dialog" aria-label={place.name?.(book) || place.label} tabIndex={-1} data-side={wide ? (page % 2 && !sky ? "left" : "right") : "foot"}
      onKeyDown={(e) => { if (e.key === "Escape") acts.close(); else if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && main && !ending && !done && !must) { e.preventDefault(); main.go(); } }}
    >
      {first ? <p className="pl-slipnote">You can write this once “{CHAPTER_BY_ID[first].part.split(" · ")[1]}” is finished. Have a look around as much as you like.</p> : (
        <Ctx.Provider value={{ ...writing, turnTo: acts.to }}><SlipBody key={k} k={k} /></Ctx.Provider>
      )}
      <div className="pl-slipfoot">
        {sky && main ? <span /> : <button type="button" className={sky ? "pl-link pl-link--light" : "pl-link"} onClick={acts.close}>{sky || (ending && !book.dry[ending]) ? "Not yet" : "Done"}</button>}
        {main && must !== "choose" && <button type="button" className="pl-btn" disabled={!!must} onClick={main.go}>{main === acts.next && place.must === "choose" ? "Next: this year I will" : main.label}</button>}
      </div>
    </div>
  );
}
