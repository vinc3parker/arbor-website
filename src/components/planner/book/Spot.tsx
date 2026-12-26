"use client";

import { createContext, useContext, type CSSProperties, type MouseEvent, type ReactNode } from "react";

/**
 * How a page is being shown. On its own (in print, in the reader, on the move) it's only paper. Open for writing, its
 * places can be tapped. On a phone it's as wide as the screen and as long as it needs to be, so it's big enough to read.
 */
export interface PageView {
  narrow?: boolean;
  /** On a phone, but as the book has it: both pages, close up, to drag between (across.ts). */
  across?: boolean;
  /** In the open book, still or turning. */
  live?: boolean;
  /** The place being written in, and the next empty one. */
  on?: string;
  next?: string;
  pick?: (k: string) => void;
  /** On the last page: seal the book, and then close it. */
  seal?: () => void;
  close?: () => void;
}
export const PageCtx = createContext<PageView>({});

/** A place on the page to write. Where one place is in a few pieces, `pen` is off for all but the first. `lit` is off for one that only leads to the same slip as another. */
export function Spot({ k, label, children, style, pen = true, lit = true }: { k: string; label: string; children?: ReactNode; style?: CSSProperties; pen?: boolean; lit?: boolean }) {
  const { on, next, pick } = useContext(PageCtx);
  if (!pick) return <div style={style}>{children}</div>;
  return (
    <div className="pl-spot" data-spot={lit ? k : undefined} data-on={(lit && on === k) || undefined} style={style}>
      {children}
      {pen && !on && next === k && (
        <svg className="pl-pen" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.6L16.6 4a1.6 1.6 0 0 1 2.3 0l1.1 1.1a1.6 1.6 0 0 1 0 2.3L8.6 18.8 4 20zM14.8 5.8l3.4 3.4" /></svg>
      )}
      <button type="button" aria-label={label} aria-expanded={on === k} onClick={() => pick(k)} />
    </div>
  );
}

/**
 * A line to leave for last. Until its time comes it's faint, with a slip of paper lying on it that says so and where to
 * start, and tapping it only points at the slip. In print there's no slip, so it can be written on by hand.
 */
export function LaterSpot({ k, label, waiting, head, start, children }: { k: string; label: string; waiting: boolean; head: string; start: string; children: ReactNode }) {
  const { live, pick } = useContext(PageCtx);
  if (!waiting) return <Spot k={k} label={label}>{children}</Spot>;
  if (!live) return <div>{children}</div>;
  const point = (e: MouseEvent<HTMLButtonElement>) => {
    const note = e.currentTarget.parentElement!.querySelector(".pl-notice")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    note.animate({ backgroundColor: ["#e9b878", "#f3e2c3"] }, { duration: 1100, easing: "ease-out" });
    if (!still) note.animate({ transform: ["none", "translateX(-5px)", "translateX(5px)", "translateX(-3px)", "none"] }, { duration: 360, easing: "ease-in-out" });
  };
  return (
    <div className="pl-later">
      <div style={{ opacity: 0.38 }}>{children}</div>
      <div className="pl-notice">
        <div style={{ fontSize: 21, lineHeight: 1.25, color: "#1f1a14" }}>{head}</div>
        <div style={{ fontSize: 15.5, lineHeight: 1.35, color: "#5b4a36", marginTop: 2 }}>{start}</div>
      </div>
      {pick && <button type="button" aria-disabled="true" aria-label={`${label}. ${head}. ${start}`} onClick={point} />}
    </div>
  );
}
