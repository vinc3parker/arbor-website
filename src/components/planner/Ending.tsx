"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { longDate, type Book } from "@/lib/planner/book";
import type { LineId } from "@/lib/planner/lines";
import { learnable } from "@/lib/planner/learn";
import { Cover } from "./Cover";
import { Box } from "./OpenBook";
import { backTo, calm, spotOf, type Spot } from "./handoff";
import { Hear, hearLink } from "./Hear";
import { SaveList } from "./SaveList";
import { ShareIt } from "./ShareIt";
import { LOGO } from "./ui";

/**
 * Saving to an Arbor account isn't built (docs/arbor-year.md §9.2), so only this computer shows it, as a preview that
 * sends nothing, and only with ?account in the address. Until it's real, the finished book offers a file and says nothing
 * about an account.
 */
const saving = () => process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).has("account");

type Step = "done" | "save" | "share" | "hear" | "learn" | "kept";

/** The finished book, closed and back in the middle, as it was when they signed it. Then what they'd like to do with it: save it, or share it. */
export function Ending({ book, photos, landing, onOpen, onShelf, onLine }: { book: Book; photos: Record<string, string>; /** The book is still closing, on its way here. */ landing: boolean; onOpen: () => void; onShelf: () => void; onLine: (line: LineId | null) => void }) {
  const [step, setStep] = useState<Step>("done");
  const [learned, setLearned] = useState(0);
  const [safe, setSafe] = useState(false);
  const [left, setLeft] = useState(false);
  const cover = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const was = useRef<Spot | null>(null);

  const to = (s: Step) => { was.current = spotOf(cover.current!); setStep(s); };
  // The book slides aside for the list that comes out of it, and back again after.
  useLayoutEffect(() => {
    const from = was.current;
    was.current = null;
    if (!from) return;
    window.scrollTo({ top: 0 });
    title.current?.focus({ preventScroll: true });
    if (calm() || !from.width || !cover.current?.offsetWidth) return;
    const slide = cover.current.animate([{ transform: backTo(from, cover.current) }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(0.4, 0, 0.2, 1)" });
    return () => slide.cancel();
  }, [step]);

  const heading = { save: "", share: "", hear: "", done: "Your book is finished", learn: "Choose what your apps learn", kept: "It’s in your Arbor account" }[step];

  return (
    <main className="pl-choose pl-end" id="main" data-step={step} data-landing={landing || undefined} onClick={(e) => { if ((step === "save" || step === "hear") && e.target === e.currentTarget) to("done"); }}>
      {heading && <div className="pl-endwords">
        <h1 key={step} ref={title} tabIndex={-1} className="serif">{heading}</h1>
        <p key={`${step}-p`}>{
          step === "learn" ? "They only learn what’s ticked."
          : step === "kept" ? (learned ? `Your apps have learned ${learned === 1 ? "one thing" : `${learned} things`} from it.` : "Your apps haven’t learned anything from it.")
          : book.sealedAt && `Sealed ${longDate(book.sealedAt)}`
        }</p>
      </div>}
      <button ref={cover} type="button" className="pl-mine pl-finished" data-banded={book.line ? true : undefined} onClick={onOpen} aria-label={`Open ${book.title}`} disabled={step !== "done" && step !== "kept"}>
        <Cover cover={book.cover} year={book.year} name={book.name} line={book.line} width="fluid" className="pl-pickcover" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="pl-waxed" aria-hidden="true"><img src={LOGO} alt="" /></span>
      </button>
      {step === "save" ? <SaveList book={book} heading={title} onBack={() => to("done")} onKept={() => setSafe(true)} />
      : step === "share" ? <ShareIt book={book} photos={photos} onLine={onLine} heading={title} onBack={() => to("done")} />
      : step === "hear" ? <Hear heading={title} onBack={() => to("done")} onLeft={() => setLeft(true)} />
      : step === "learn" ? <Learn book={book} onBack={() => to("done")} onShare={(n) => { setLearned(n); to("kept"); }} /> : (
        <div key={step} className="pl-sign">
          {step === "done" && saving() && <button type="button" className="pl-btn pl-btn--main" onClick={() => to("learn")}>Add it to my Arbor account</button>}
          <button type="button" className={`pl-btn ${step === "kept" ? "pl-btn--ghost" : "pl-btn--main"}`} onClick={() => to("save")}>Save it</button>
          <button type="button" className="pl-btn pl-btn--ghost" onClick={() => to("share")}>Share it</button>
          {/* Safari empties a site that hasn't been used for seven days, and the last page asks them to come back in March. */}
          {step === "done" && !safe && <p className="pl-hint">It’s only in this browser until you save it.</p>}
          <button type="button" className="pl-link pl-link--light pl-toshelf" onClick={onShelf}>My shelf</button>
          {step === "done" && (left ? <p className="pl-hint pl-hearask">You’re on the list. We’ll email you.</p> : <button type="button" className="pl-link pl-hearask" onClick={() => to("hear")}>{hearLink()}</button>)}
          {step === "kept" && <p className="pl-hint">This is a preview. Nothing was saved or sent.</p>}
        </div>
      )}
    </main>
  );
}

/** The list that comes out of the book: their own lines, ticked by hand. */
function Learn({ book, onBack, onShare }: { book: Book; onBack: () => void; onShare: (n: number) => void }) {
  const groups = useMemo(() => learnable(book), [book]);
  const [ticked, setTicked] = useState(() => new Set(groups.filter((g) => g.plan).flatMap((g) => g.lines.map((l) => l.id))));
  const put = (ids: string[], on: boolean) => setTicked((t) => { const n = new Set(t); ids.forEach((id) => (on ? n.add(id) : n.delete(id))); return n; });
  const me = groups.findIndex((g) => !g.plan);
  const sheet = useRef<HTMLFormElement>(null);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") onBack(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onBack]);
  return (
    <form ref={sheet} className="pl-learn" onSubmit={(e) => { e.preventDefault(); onShare(ticked.size); }}>
      {groups.map((g, i) => {
        const ids = g.lines.map((l) => l.id);
        const all = ids.every((id) => ticked.has(id));
        return (
          <fieldset key={g.id} data-first={i === me || undefined}>
            {i === me && <p className="pl-slipnote">Tick any of these you’d like them to know too.</p>}
            <legend className="pl-sr">{g.title}</legend>
            <div className="pl-learnhead"><span aria-hidden="true">{g.title}</span>{ids.length > 1 && <button type="button" className="pl-link" aria-label={`${all ? "Untick" : "Tick"} all: ${g.title}`} onClick={() => put(ids, !all)}>{all ? "Untick all" : "Tick all"}</button>}</div>
            {g.lines.map((l) => (
              <label key={l.id}>
                <input type="checkbox" className="pl-sr" checked={ticked.has(l.id)} onChange={(e) => put([l.id], e.target.checked)} />
                <Box done={ticked.has(l.id)} fresh />
                <span>{l.text}</span>
              </label>
            ))}
          </fieldset>
        );
      })}
      <p className="pl-slipnote">You can see what they’ve learned, or take it back, in What Arbor knows. This is a preview: nothing is sent.</p>
      <div className="pl-slipfoot">
        <button type="button" className="pl-link" onClick={onBack}>Back</button>
        <button type="submit" className="pl-btn">{ticked.size ? "Share what’s ticked" : "Share nothing"}</button>
      </div>
    </form>
  );
}
