"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { longDate, timeLabel, type Book } from "@/lib/planner/book";
import { learnable } from "@/lib/planner/learn";
import { track } from "@/lib/planner/analytics";
import { exportBook } from "@/lib/planner/store";
import { Cover } from "./Cover";
import { Box } from "./OpenBook";
import { backTo, calm, spotOf, type Spot } from "./handoff";
import { shareCard } from "./shareCard";
import { LOGO, download } from "./ui";

/**
 * Saving to an Arbor account isn't built (docs/arbor-year.md §9.2), so only this computer shows it, as a preview that
 * sends nothing. Until it's real, the finished book offers the PDF and says nothing about an account.
 */
const SAVING = process.env.NODE_ENV === "development";

type Step = "done" | "learn" | "kept";

/** The finished book, closed and back in the middle, as it was when they signed it. Then what they'd like to do with it. */
export function Ending({ book, landing, onOpen, onShelf, onClear }: { book: Book; /** The book is still closing, on its way here. */ landing: boolean; onOpen: () => void; onShelf: () => void; onClear: () => void }) {
  const [step, setStep] = useState<Step>("done");
  const [printed, setPrinted] = useState(false);
  const [learned, setLearned] = useState(0);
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

  const pdf = () => { track({ name: "planner_output", params: { output: "pdf" } }); window.open(`/year/book?b=${book.id}`, "_blank"); setPrinted(true); };
  const heading = { done: "Your book is finished", learn: "Choose what your apps learn", kept: "It’s in your Arbor account" }[step];

  return (
    <main className="pl-choose pl-end" id="main" data-step={step} data-landing={landing || undefined}>
      <div className="pl-endwords">
        <h1 key={step} ref={title} tabIndex={-1} className="serif">{heading}</h1>
        <p key={`${step}-p`}>{
          step === "learn" ? "They only learn what’s ticked."
          : step === "kept" ? (learned ? `Your apps have learned ${learned === 1 ? "one thing" : `${learned} things`} from it.` : "Your apps haven’t learned anything from it.")
          : `${timeLabel(book.timeMs)}, over ${book.sittings === 1 ? "one sitting" : `${book.sittings} sittings`}. Sealed ${longDate(book.sealedAt!)}.`
        }</p>
      </div>
      <button ref={cover} type="button" className="pl-mine pl-finished" onClick={onOpen} aria-label={`Open ${book.title}`} disabled={step === "learn"}>
        <Cover cover={book.cover} year={book.year} name={book.name} width="fluid" className="pl-pickcover" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="pl-waxed" aria-hidden="true"><img src={LOGO} alt="" /></span>
      </button>
      {step === "learn" ? <Learn book={book} onBack={() => to("done")} onShare={(n) => { setLearned(n); to("kept"); }} /> : (
        <div key={step} className="pl-sign">
          {step === "done" && SAVING && <button type="button" className="pl-btn pl-btn--main" onClick={() => to("learn")}>Add it to my Arbor account</button>}
          <button type="button" className={`pl-btn ${step === "kept" ? "pl-btn--ghost" : "pl-btn--main"}`} onClick={pdf}>Save it as a PDF</button>
          {printed && step === "done" ? <Clear onClear={onClear} /> : <Extras book={book} onShelf={onShelf} />}
          {step === "kept" && <p className="pl-hint">This is a preview. Nothing was saved or sent.</p>}
        </div>
      )}
    </main>
  );
}

/** The other things a finished book can do. */
function Extras({ book, onShelf }: { book: Book; onShelf: () => void }) {
  const [msg, setMsg] = useState("");
  const share = async () => {
    try {
      const blob = await shareCard(book);
      const file = new File([blob], `arbor-${book.year}.png`, { type: "image/png" });
      track({ name: "planner_output", params: { output: "share" } });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: book.title });
      else download(blob, file.name);
    } catch { /* they closed the share sheet */ }
  };
  const file = async () => {
    download(await exportBook(book), `arbor-${book.year}-${book.id.slice(0, 8)}.arbor.json`);
    track({ name: "planner_output", params: { output: "book_file" } });
    setMsg("Downloaded. You can open it from your shelf, in any browser.");
  };
  return (
    <div className="pl-extrarow">
      <button type="button" className="pl-link pl-link--light" onClick={() => { track({ name: "planner_output", params: { output: "page19" } }); window.open(`/year/book?b=${book.id}&page=fridge`, "_blank"); }}>Print my week for the fridge</button>
      <button type="button" className="pl-link pl-link--light" onClick={share}>Share that I did it</button>
      <button type="button" className="pl-link pl-link--light" onClick={file}>Download the book file</button>
      <button type="button" className="pl-link pl-link--light" onClick={onShelf}>My shelf</button>
      {msg && <p className="pl-hint" role="status">{msg}</p>}
    </div>
  );
}

/** Once they have their PDF, a shared computer needn't keep the book. It says what goes, and asks twice. */
function Clear({ onClear }: { onClear: () => void }) {
  const [asked, setAsked] = useState(false);
  const [kept, setKept] = useState(false);
  if (kept) return <p className="pl-hint" role="status">It’s still here, on your shelf.</p>;
  return (
    <div className="pl-extrarow" role="group" aria-label="Your book in this browser">
      <p className="pl-hint">{asked ? "This deletes your book from this browser for good. You can read a PDF, but not write in it again." : "Once your PDF is saved, you can clear your book from this browser."}</p>
      <button type="button" className="pl-link pl-link--light" onClick={() => (asked ? onClear() : setAsked(true))}>{asked ? "Delete it for good" : "Clear it"}</button>
      <button type="button" className="pl-link pl-link--light" onClick={() => setKept(true)}>Keep it here</button>
    </div>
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
