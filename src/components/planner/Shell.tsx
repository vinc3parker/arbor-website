"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CHAPTERS, stepNumber, stepsOf, type Step } from "@/lib/planner/content";
import type { Book, ChapterId } from "@/lib/planner/book";
import { ScaledPage } from "./book/Pages";
import { LOGO } from "./ui";

// The frame around every step. Phones: a top bar with progress, the step,
// and a "Your book" button that opens the page. At 1100px and wider: the
// chapter bar, the rail of steps, the step, and the live book page beside it.

export function TopBar({ book, ch, note, onHome }: { book?: Book; ch?: ChapterId; note?: string; onHome?: () => void }) {
  const idx = ch ? CHAPTERS.findIndex((c) => c.id === ch) : -1;
  return (
    <header className="pl-top pl-noprint">
      <button type="button" onClick={onHome} className="pl-brand" style={{ all: "unset", cursor: "pointer", display: "flex", alignItems: "center", gap: 9 }} aria-label="Arbor Planner: your contents">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="" style={{ width: 20 }} />
        <span style={{ fontSize: 14, fontWeight: 500 }}>Arbor</span>
        <em className="serif" style={{ fontSize: 15, color: "#cdb898" }}>{book ? book.title : "Planner"}</em>
      </button>
      {ch && (
        <>
          <nav className="pl-chapters" aria-label="Chapters">
            {CHAPTERS.map((c, i) => (
              <span key={c.id} className="pl-chapter" data-state={book?.dry[c.id] ? "done" : i === idx ? "here" : undefined}>
                <i />
                <span><b>{c.num}</b> {c.short}</span>
              </span>
            ))}
          </nav>
          <div className="pl-progress">
            <span><span>Chapter {CHAPTERS[idx].num} · {CHAPTERS[idx].short}</span><span>{idx + 1} of 6</span></span>
            <i><u style={{ width: `${((idx + 1) / 6) * 100}%` }} /></i>
          </div>
        </>
      )}
      {note && <span className="pl-topnote">{note}</span>}
    </header>
  );
}

function Rail({ step, book, go }: { step: Step; book: Book; go: (id: string) => void }) {
  const c = CHAPTERS.find((x) => x.id === step.ch)!;
  const all = stepsOf(step.ch).filter((s) => !s.intro);
  const here = all.findIndex((s) => s.id === step.id);
  let n = 0;
  return (
    <aside className="pl-rail pl-noprint" aria-label={`Steps in Chapter ${c.num}`}>
      <div style={{ fontSize: 12, color: "var(--amber)", padding: "0 12px 6px" }}>Chapter {c.num}</div>
      <div className="pl-railtitle serif">{c.title}</div>
      {all.map((s, i) => {
        if (!s.sub) n++;
        return (
          <button key={s.id} type="button" className="pl-railstep" data-sub={s.sub ? "true" : undefined} data-state={i === here ? "here" : i < here || book.dry[step.ch] ? "done" : undefined} aria-current={i === here ? "step" : undefined} onClick={() => go(s.id)}>
            <span>{s.sub ? "" : i < here || book.dry[step.ch] ? "✓" : n}</span>
            {s.title}
          </button>
        );
      })}
      <div style={{ marginTop: "auto", padding: "16px 12px 0", fontSize: 12, lineHeight: 1.5, color: "var(--text-3)" }}>
        {book.dry[step.ch] ? "This chapter’s ink is dry. Cross out to change a line." : "Ink stays wet until you finish the chapter. Saved on this device as you write."}
      </div>
    </aside>
  );
}

export function BookColumn({ book, page, photos }: { book: Book; page: number; photos: Record<string, string> }) {
  return (
    <aside className="pl-bookcol pl-noprint" aria-label={`Your book, page ${page}`}>
      <div style={{ alignSelf: "stretch", display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-2)" }}>
        <span>Your book, as you write</span>
        <span>Page {page} of 32</span>
      </div>
      <ScaledPage b={book} n={page} scale={0.8} photos={photos} />
      <div style={{ fontSize: 12, color: "var(--text-3)" }}>{book.dry[CHAPTERS.find((c) => page >= c.pages[0] && page <= c.pages[1])?.id ?? "c1"] ? "Dry ink" : "Wet ink until the chapter’s done"}</div>
    </aside>
  );
}

/** The book on phones and tablets: a full-screen sheet with the page fitted to the width. */
export function BookDrawer({ book, page, photos, onClose }: { book: Book; page: number; photos: Record<string, string>; onClose: () => void }) {
  const [w, setW] = useState(360);
  useEffect(() => {
    const f = () => setW(Math.min(window.innerWidth - 24, 559));
    f();
    window.addEventListener("resize", f);
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("resize", f); window.removeEventListener("keydown", k); };
  }, [onClose]);
  return (
    <div className="pl-drawer pl-noprint" role="dialog" aria-modal="true" aria-label={`Your book, page ${page}`}>
      <div style={{ width: w, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
        <span>Page {page} of 32</span>
        <button type="button" className="pl-btn pl-btn--ghost pl-btn--small" onClick={onClose} autoFocus>Close</button>
      </div>
      <ScaledPage b={book} n={page} scale={w / 559} photos={photos} />
    </div>
  );
}

export function StepFrame({ step, book, photos, go, children, nav }: { step: Step; book: Book; photos: Record<string, string>; go: (id: string) => void; children: ReactNode; nav: ReactNode }) {
  const [open, setOpen] = useState(false);
  const num = step.intro ? null : stepNumber(step);
  return (
    <>
      <div className="pl-body">
        {step.intro ? <aside className="pl-rail pl-noprint" /> : <Rail step={step} book={book} go={go} />}
        <main className="pl-main" id="main">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            {num && <span style={{ fontSize: 12, color: "var(--text-3)" }}>Step {num.n} of {num.of} · {step.title}</span>}
            <button type="button" className="pl-btn pl-btn--ghost pl-btn--small pl-bookbtn" style={{ marginLeft: "auto" }} onClick={() => setOpen(true)}>Your book · p{step.page}</button>
          </div>
          {children}
          {nav}
        </main>
        <BookColumn book={book} page={step.page} photos={photos} />
      </div>
      {open && <BookDrawer book={book} page={step.page} photos={photos} onClose={() => setOpen(false)} />}
    </>
  );
}
