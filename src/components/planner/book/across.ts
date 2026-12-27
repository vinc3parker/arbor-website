"use client";

import { useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from "react";

// The open book on a phone, where it's drawn across two pages: the same book as on a wide screen, close up. One side fits
// the screen, and they drag to the other. `data-pan` is what slides, and its two ends are the two edges of the book.

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Slides the book to the page they're on, and lets a mouse take hold of it. A finger can already. */
export function useAcross(page: "left" | "right" | undefined) {
  const el = useRef<HTMLElement>(null);
  const was = useRef<typeof page>(undefined);
  useLayoutEffect(() => {
    if (page) el.current!.scrollTo({ left: page === "left" ? 0 : el.current!.scrollWidth, behavior: was.current && !calm() ? "smooth" : "instant" });
    else el.current!.scrollLeft = 0;
    was.current = page;
  }, [page]);

  // Letting go after a drag isn't a press.
  const held = useRef<{ x: number; from: number; moved: boolean }>(null);
  return {
    ref: el,
    ...(page && {
      "data-pan": true,
      onPointerDown: (e: PointerEvent) => { held.current = e.pointerType === "mouse" && e.button === 0 && !(e.target as Element).closest("input, .pl-slip, [data-piece][data-on], [data-boardtool]") ? { x: e.clientX, from: el.current!.scrollLeft, moved: false } : null; },
      onPointerMove: (e: PointerEvent) => {
        const h = held.current;
        if (!h || !(e.buttons & 1) || (!h.moved && Math.abs(e.clientX - h.x) < 5)) return;
        if (!h.moved) { h.moved = true; el.current!.setPointerCapture(e.pointerId); }
        el.current!.scrollLeft = h.from - (e.clientX - h.x);
      },
      onClickCapture: (e: MouseEvent) => { if (held.current?.moved) { e.stopPropagation(); e.preventDefault(); } held.current = null; },
    }),
  };
}

/** Whether it's already as far as it goes, each way. A drag moves the book, and only turns the page from its edge. */
export const endsOf = (at: EventTarget) => {
  const pan = (at as Element).closest("[data-pan]");
  return pan ? { back: pan.scrollLeft < 2, on: pan.scrollLeft > pan.scrollWidth - pan.clientWidth - 2 } : undefined;
};

/** Which of the two pages is most in sight, and what it is on the screen. */
export const sideInSight = (): ".pl-heldleft" | ".pl-held" | undefined => {
  const right = document.querySelector("[data-pan] .pl-held")?.getBoundingClientRect();
  return right && (right.left < window.innerWidth / 2 ? ".pl-held" : ".pl-heldleft");
};

/** Slide it until `box` is in sight, and `beside` too if there's room for both. */
export function bringAcross(box: Element, beside?: Element | null) {
  const pan = box.closest("[data-pan]");
  if (!pan) return;
  const [p, a, b] = [pan, box, beside ?? box].map((x) => x.getBoundingClientRect());
  let [from, to] = [Math.min(a.left, b.left), Math.max(a.right, b.right)];
  if (to - from > p.width - 24) [from, to] = [a.left, a.right];
  const by = from < p.left + 12 ? from - p.left - 12 : to > p.right - 12 ? to - p.right + 12 : 0;
  if (by) pan.scrollBy({ left: by, behavior: calm() ? "instant" : "smooth" });
}

/** How much bigger than it's drawn on the page something has to be, to be its own size on the screen. */
export const growOf = (el: HTMLElement) => Math.max(1, el.offsetWidth / el.getBoundingClientRect().width);

/** Keeps a box above a phone's keyboard, moving the screen up under it if it has to. */
export function overKeyboard(box: Element): () => void {
  const v = window.visualViewport;
  const lift = () => { const over = box.getBoundingClientRect().bottom + 12 - (v ? v.offsetTop + v.height : window.innerHeight); if (over > 0) window.scrollBy({ top: over }); };
  lift();
  v?.addEventListener("resize", lift);
  return () => v?.removeEventListener("resize", lift);
}

/** While something's being carried, holding it near the side of the screen slides the book on, so it can go over the fold. */
export function slideAtEdge(from: Element, moved: () => void): { at: (x: number) => void; stop: () => void } {
  const pan = from.closest("[data-pan]");
  const near = 44;
  let by = 0;
  let frame = 0;
  const step = () => {
    const was = pan!.scrollLeft;
    pan!.scrollLeft += by;
    if (pan!.scrollLeft !== was) moved();
    frame = by ? requestAnimationFrame(step) : 0;
  };
  return {
    at: (x) => {
      if (!pan) return;
      const r = pan.getBoundingClientRect();
      by = x < r.left + near ? -Math.ceil((r.left + near - x) / 5) : x > r.right - near ? Math.ceil((x - r.right + near) / 5) : 0;
      if (by && !frame) frame = requestAnimationFrame(step);
    },
    stop: () => { by = 0; cancelAnimationFrame(frame); },
  };
}
