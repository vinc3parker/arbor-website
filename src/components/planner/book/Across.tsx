"use client";

import { useContext, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { BAND_H, INK } from "./Band";
import { PageCtx } from "./Spot";

const W = 559;
const H = 794;
/** How much of the two pages a phone shows at once: enough for everything round the middle. */
const SHOWS = 480;

// Where they'd dragged it to, as a share of the way across, so it's still there when the page turns or they come back to it.
let at = 0.5;

/**
 * Two facing pages on a phone, as they are in the book, dragged from side to side. `head` stays in sight on the band
 * and under it, while the pages move. `data-pan` tells the book that a drag here isn't for turning the page.
 */
export function Across({ head, children }: { head: ReactNode; children: ReactNode }) {
  const view = useContext(PageCtx);
  const el = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(343);
  const s = Math.min(1, Math.max(0.7, wide / SHOWS));

  useLayoutEffect(() => {
    const box = el.current!;
    const o = new ResizeObserver(() => setWide(box.clientWidth));
    o.observe(box);
    return () => o.disconnect();
  }, []);
  useLayoutEffect(() => { const box = el.current!; box.scrollLeft = at * box.scrollWidth - box.clientWidth / 2; }, [s, wide]);

  // A finger scrolls it already. A mouse has to be able to take hold of it too, and letting go isn't a press.
  const held = useRef<{ x: number; from: number; moved: boolean }>(null);
  const down = (e: PointerEvent) => { held.current = e.pointerType === "mouse" && e.button === 0 && !(e.target as Element).closest("input") ? { x: e.clientX, from: el.current!.scrollLeft, moved: false } : null; };
  const move = (e: PointerEvent) => {
    const h = held.current;
    if (!h || !(e.buttons & 1)) return;
    if (!h.moved && Math.abs(e.clientX - h.x) < 5) return;
    if (!h.moved) { h.moved = true; el.current!.setPointerCapture(e.pointerId); }
    el.current!.scrollLeft = h.from - (e.clientX - h.x);
  };

  return (
    <div
      ref={el} className="pl-across" data-pan
      onScroll={(e) => { const box = e.currentTarget; at = (box.scrollLeft + box.clientWidth / 2) / box.scrollWidth; }}
      onPointerDown={down} onPointerMove={move}
      onClickCapture={(e) => { if (held.current?.moved) { e.stopPropagation(); e.preventDefault(); } held.current = null; }}
    >
      <div style={{ position: "relative", width: W * 2 * s, height: H * s }}>
        <div style={{ position: "absolute", left: 0, top: 0, display: "flex", width: W * 2, height: H, transform: `scale(${s})`, transformOrigin: "0 0" }}>
          <PageCtx.Provider value={{ ...view, narrow: false, across: s }}>{children}</PageCtx.Provider>
        </div>
        {/* Over the fold, so it doesn't draw a line through the title. */}
        <div style={{ position: "absolute", left: W * s - 2, top: 0, width: 4, height: BAND_H * s - 1, background: INK }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: W * 2 * s, pointerEvents: "none" }}>
          <div className="pl-acrosshead" style={{ height: BAND_H * s }}>{head}</div>
        </div>
      </div>
    </div>
  );
}

/** Slide it until `box` is in sight, and `with` too if there's room for both. */
export function bringAcross(box: Element, beside?: Element | null) {
  const pan = box.closest("[data-pan]");
  if (!pan) return;
  const [p, a, b] = [pan, box, beside ?? box].map((x) => x.getBoundingClientRect());
  let [from, to] = [Math.min(a.left, b.left), Math.max(a.right, b.right)];
  if (to - from > p.width - 24) [from, to] = [a.left, a.right];
  const by = from < p.left + 12 ? from - p.left - 12 : to > p.right - 12 ? to - p.right + 12 : 0;
  if (by) pan.scrollBy({ left: by, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
}
