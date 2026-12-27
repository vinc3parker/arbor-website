"use client";

import { useLayoutEffect, useRef } from "react";
import type { Book } from "@/lib/planner/book";
import { Band, BoardInside, BookBlock, Cover } from "./Cover";
import { markPage } from "@/lib/planner/places";
import { sideInSight } from "./book/across";
import { InsideCover, spreadAt, spreadOf, tabLabel } from "./OpenBook";

/** Where something sits on the screen: its middle and its size. */
export interface Place { x: number; y: number; width: number; height: number }

export type Move = { id: number } & (
  /** The cover they've just signed opens on to the contents. */
  | { kind: "open"; from: Place }
  /** The finished book, open at `at`, closes and comes to the middle. */
  | { kind: "close"; at: string; from: Place }
  /** A page turns, from one spread to a later one. Backwards, it plays in reverse. `from` is the page as they left it, if it was drawn at another size. */
  | { kind: "turn"; first: string; then: string; back: boolean; from?: Place }
);

export function placeOf(selector: string): Place | null {
  const r = document.querySelector(selector)?.getBoundingClientRect();
  return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height } : null;
}

/** Open, the cover shows past the pages on its three free edges. */
const OVER = 1.022;

/** The book on the move, drawn over the page and swapped for the real thing when it lands. */
export function BookMove({ book, move, photos, wide, onDone }: { book: Book; move: Move; photos: Record<string, string>; wide: boolean; onDone: () => void }) {
  const whole = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const leftLeaf = useRef<HTMLDivElement>(null);
  const rightLeaf = useRef<HTMLDivElement>(null);
  const tab = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);

  const show = (screen: string, top?: { left?: boolean; right?: boolean }) => spreadOf(screen, { book, photos, wide, moving: true, top });
  // What lies on the right once the right-hand leaf has turned; the leaf, front and back; and a page already on the left.
  let under, front, back, left;
  if (move.kind === "open") front = show("contents").right;
  else if (move.kind === "close") ({ left, right: under } = show(move.at));
  else {
    // The leaf shows the top of the ribbon only while no page lying still does.
    const mark = markPage(book);
    const [from, to] = [spreadAt(move.first, wide), spreadAt(move.then, wide)];
    const [a, z] = [show(move.first, { right: wide && mark < to + 1 }), show(move.then, { left: mark > from })];
    [under, front, back, left] = [z.right, a.right, z.left, a.left];
  }

  useLayoutEffect(() => {
    const el = whole.current!;
    // Close up on two pages of a phone, it's the page in sight that it turns to.
    const held = move.kind === "close" ? move.from : placeOf(sideInSight() ?? ".pl-held");
    const end = move.kind === "close" && placeOf(".pl-finished");
    if (!held || end === null) { done.current(); return; }
    Object.assign(el.style, { left: `${held.x - held.width / 2}px`, top: `${held.y - held.height / 2}px`, width: `${held.width}px`, height: `${held.height}px`, fontSize: `${held.width / 13}px` });

    el.style.setProperty("--w", `${held.width}px`);

    const to = (p: Place, scale: number) => `translate(${p.x - held.x}px, ${p.y - held.y}px) scale(${scale})`;
    const still = "translate(0px, 0px) scale(1)";
    const turn = (z: number, deg: number, size = 1) => `translateZ(${z}px) rotateY(${deg}deg) scale(${size})`;
    const glide = "cubic-bezier(0.5, 0, 0.2, 1)";
    const swing = "cubic-bezier(0.45, 0, 0.25, 1)";
    const moves: Animation[] = [];
    // Never fade a leaf, the board or the whole book: opacity flattens their two sides into one, and the front shows
    // through mirrored. Fading the layer they're all in is fine.
    const play = (node: HTMLElement | null, frames: Keyframe[], o: KeyframeAnimationOptions) => { if (node) moves.push(node.animate(frames, { fill: "both", ...o })); };

    if (move.kind === "open") {
      // The band has to come off before the cover can open.
      const off = book.line ? 420 : 0;
      const o = { duration: 1500, delay: off };
      play(band.current, [{ transform: "translateZ(6px)", opacity: 1, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" }, { transform: "translateZ(6px) translateY(9em)", opacity: 0 }], { duration: off + 80 });
      play(el, [{ transform: to(move.from, move.from.width / held.width), easing: glide }, { transform: still, offset: 0.92 }, { transform: still }], o);
      play(board.current, [{ transform: turn(3, 0) }, { transform: turn(3, 0), offset: 0.06, easing: swing }, { transform: turn(1, -180, OVER), offset: 0.95 }, { transform: turn(1, -180, OVER) }], o);
      play(rightLeaf.current, [{ transform: turn(2, 0) }, { transform: turn(2, 0) }], o);
    } else if (move.kind === "close") {
      const o = { duration: 1700 };
      play(el, [{ transform: still }, { transform: still, offset: 0.12, easing: glide }, { transform: to(end as Place, (end as Place).width / held.width) }], o);
      play(board.current, [{ transform: turn(1, -180, OVER) }, { transform: turn(1, -180, OVER), offset: 0.04, easing: swing }, { transform: turn(3, 0), offset: 0.82 }, { transform: turn(3, 0) }], o);
      play(leftLeaf.current, [{ transform: turn(2, -180) }, { transform: turn(2, -180), offset: 0.04, easing: swing }, { transform: turn(2, 0), offset: 0.82 }, { transform: turn(2, 0) }], o);
    } else {
      const o: KeyframeAnimationOptions = { duration: 900, direction: move.back ? "reverse" : "normal" };
      // From one size of page to another, it comes closer or moves away while the page goes over. Their tops stay level.
      const p = move.from ?? (sideInSight() && { ...held, x: window.innerWidth / 2, width: window.innerWidth - 32 });
      if (p) {
        el.style.transformOrigin = "50% 0";
        play(el, [{ transform: `translateX(${p.x - held.x}px) scale(${p.width / held.width})`, easing: glide }, { transform: still }], { duration: 900 });
      }
      play(board.current, [{ transform: turn(1, -180, OVER) }, { transform: turn(1, -180, OVER) }], o);
      play(leftLeaf.current, [{ transform: turn(2, -180) }, { transform: turn(2, -180) }], o);
      play(rightLeaf.current, [{ transform: turn(3, 0), easing: swing }, { transform: turn(3, -180) }], o);
      // To or from the contents, the divider changes what it says while the page goes over.
      const [says, then] = tab.current!.querySelectorAll<HTMLElement>(".pl-tab > span");
      if (then) { play(says, [{ opacity: 1 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], o); play(then, [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], o); }
    }
    Promise.all(moves.map((m) => m.finished)).then(() => done.current()).catch(() => {});
    // A browser can hold an animation back. The book must never be left half turned.
    const late = setTimeout(() => done.current(), 2600);
    return () => { clearTimeout(late); moves.forEach((m) => m.cancel()); };
  }, [move, book.line]);

  return (
    <div className="pl-moving pl-noprint" data-kind={move.kind} aria-hidden="true" inert>
      <div ref={whole} className="pl-book3d">
        {/* A turn leaves the rest of the book on the table where it is, so its shadow is never there twice. */}
        {move.kind !== "turn" && <div><BookBlock cover={book.cover} /></div>}
        {under && <div>{under}</div>}
        <div ref={board} className="pl-turns">
          <div><Cover cover={book.cover} year={book.year} name={book.name} width="fluid" className="pl-front" bare /></div>
          <div>{left ? <BoardInside cover={book.cover} /> : <InsideCover book={book} />}</div>
        </div>
        {move.kind === "open" && book.line && <div ref={band}><Band line={book.line} /></div>}
        <div ref={tab} className="pl-behind">
          <span className="pl-tab">{(move.kind === "open" ? ["contents"] : move.kind === "close" ? [move.at] : tabLabel(move.first) === tabLabel(move.then) ? [move.first] : [move.first, move.then]).map((s) => <span key={s}>{tabLabel(s)}</span>)}</span>
        </div>
        {left && <div ref={leftLeaf} className="pl-turns"><div className="pl-leafback" /><div>{left}</div></div>}
        {front && <div ref={rightLeaf} className="pl-turns"><div>{front}</div><div>{back ?? <div className="pl-leafback" />}</div></div>}
      </div>
    </div>
  );
}
