"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { longDate, type Book } from "@/lib/planner/book";
import type { LineId } from "@/lib/planner/lines";
import { learnable, tickedLines, type LearnLine } from "@/lib/planner/learn";
import { APP_BRANDS, type AppId } from "@/lib/brand";
import { Cover } from "./Cover";
import { Box } from "./OpenBook";
import { backTo, calm, spotOf, type Spot } from "./handoff";
import { SaveList } from "./SaveList";
import { ShareIt } from "./ShareIt";
import { LOGO } from "./ui";

/**
 * Passing lines on to their apps waits for Arbor Core and the privacy policy (docs/arbor-year.md §11.3), so only this
 * computer shows it, as a preview that sends nothing, and only with ?account in the address. Until it's real, the finished
 * book offers a file and says nothing about an account or the apps.
 */
const saving = () => process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).has("account");

/** Where to get each app that's out. */
export type Getting = Partial<Record<AppId, string>>;

type Step = "done" | "save" | "share" | "learn" | "kept";

/** The finished book, closed and back in the middle, as it was when they signed it. Then what they'd like to do with it: save it, or share it. */
export function Ending({ book, photos, getting, landing, onOpen, onShelf, onLine }: { book: Book; photos: Record<string, string>; getting: Getting; /** The book is still closing, on its way here. */ landing: boolean; onOpen: () => void; onShelf: () => void; onLine: (line: LineId | null) => void }) {
  const [step, setStep] = useState<Step>("done");
  const [passed, setPassed] = useState<LearnLine[]>([]);
  const [safe, setSafe] = useState(false);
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

  const heading = { save: "", share: "", done: "Your book is finished", learn: "Choose what your apps learn", kept: passed.some((l) => l.app) ? "Your plans are waiting for you" : "Your apps will know you better" }[step];

  return (
    <main className="pl-choose pl-end" id="main" data-step={step} data-landing={landing || undefined} onClick={(e) => { if (step === "save" && e.target === e.currentTarget) to("done"); }}>
      {heading && <div className="pl-endwords">
        <h1 key={step} ref={title} tabIndex={-1} className="serif">{heading}</h1>
        <p key={`${step}-p`}>{
          step === "learn" ? "They only learn what’s ticked."
          : step === "kept" ? "Sign in to an app with this account, and it’ll ask before it starts on anything."
          : book.sealedAt && `Sealed ${longDate(book.sealedAt)}`
        }</p>
      </div>}
      <button ref={cover} type="button" className="pl-mine pl-finished" data-banded={book.line ? true : undefined} onClick={onOpen} aria-label={`Open ${book.title}`} disabled={step !== "done"}>
        <Cover cover={book.cover} year={book.year} name={book.name} line={book.line} width="fluid" className="pl-pickcover" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="pl-waxed" aria-hidden="true"><img src={LOGO} alt="" /></span>
      </button>
      {step === "save" ? <SaveList book={book} heading={title} onBack={() => to("done")} onKept={() => setSafe(true)} />
      : step === "share" ? <ShareIt book={book} photos={photos} onLine={onLine} heading={title} onBack={() => to("done")} />
      : step === "learn" ? <Learn book={book} onBack={() => to("done")} onPass={(ticked) => { setPassed(tickedLines(book, ticked)); to("kept"); }} />
      : step === "kept" ? <Waiting lines={passed} getting={getting} onUndo={() => { setPassed([]); to("done"); }} onBack={() => to("done")} /> : (
        <div key={step} className="pl-sign">
          {step === "done" && saving() && <button type="button" className="pl-btn pl-btn--main" onClick={() => to("learn")}>Use it in my apps</button>}
          <button type="button" className="pl-btn pl-btn--main" onClick={() => to("save")}>Save it</button>
          <button type="button" className="pl-btn pl-btn--ghost" onClick={() => to("share")}>Share it</button>
          {/* Safari empties a site that hasn't been used for seven days, and the last page asks them to come back in March. */}
          {step === "done" && !safe && <p className="pl-hint">It’s only in this browser until you save it.</p>}
          <button type="button" className="pl-link pl-link--light pl-toshelf" onClick={onShelf}>My shelf</button>
        </div>
      )}
    </main>
  );
}

const Mark = ({ app, size }: { app: AppId; size: number }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={APP_BRANDS[app].icon} alt="" width={size} height={size} style={{ borderRadius: size * 0.24 }} />
);

/** The list that comes out of the book: their own lines, ticked by hand, with everything each one would pass on. */
function Learn({ book, onBack, onPass }: { book: Book; onBack: () => void; onPass: (ticked: ReadonlySet<string>) => void }) {
  const groups = useMemo(() => learnable(book), [book]);
  const [ticked, setTicked] = useState(() => new Set(groups.filter((g) => g.plan).flatMap((g) => g.lines.map((l) => l.id))));
  const put = (id: string, on: boolean) => setTicked((t) => { const n = new Set(t); if (on) n.add(id); else n.delete(id); return n; });
  const me = groups.findIndex((g) => !g.plan);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") onBack(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onBack]);
  return (
    <form className="pl-learn" onSubmit={(e) => { e.preventDefault(); if (ticked.size) onPass(ticked); else onBack(); }}>
      {groups.map((g, i) => (
        <fieldset key={g.id} data-first={(i > 0 && i === me) || undefined}>
          {i === me && <p className="pl-slipnote">These are about you, so they’re left for you to tick. All your apps would know them.</p>}
          <legend className="pl-sr">{g.title}</legend>
          <div className="pl-learnhead" aria-hidden="true">{g.title}</div>
          {g.lines.map((l) => (
            <label key={l.id}>
              <input type="checkbox" className="pl-sr" checked={ticked.has(l.id)} onChange={(e) => put(l.id, e.target.checked)} />
              <Box done={ticked.has(l.id)} fresh />
              <span className="pl-learnline">
                {l.app && <span className="pl-learnapp"><span className="pl-sr">For </span>{APP_BRANDS[l.app].name}<Mark app={l.app} size={24} /></span>}
                {l.text}{l.more.map((x) => <small key={x}>{x}</small>)}
              </span>
            </label>
          ))}
        </fieldset>
      ))}
      <p className="pl-slipnote">{groups.length ? "Everything else stays in your book. You can change these or take them back whenever you like." : "There’s nothing in this book for them to learn."} This is a preview: nothing is sent.</p>
      <div className="pl-slipfoot">
        <button type="button" className="pl-link" onClick={onBack}>Back</button>
        <button type="submit" className="pl-btn">{ticked.size ? "Pass these on" : "Keep it all in the book"}</button>
      </div>
    </form>
  );
}

const KNOWS: Record<string, string> = { values: "what you value", lifts: "what lifts your days", wears: "what wears you down", come: "what people come to you for" };

/** What each app would pick up, in their words, and where to get the ones that are out. */
function Waiting({ lines, getting, onUndo, onBack }: { lines: LearnLine[]; getting: Getting; onUndo: () => void; onBack: () => void }) {
  const apps = [...new Set(lines.flatMap((l) => l.app ?? []))].sort((a, b) => Number(!!getting[b]) - Number(!!getting[a]));
  const knows = [...new Set(lines.filter((l) => !l.app).map((l) => KNOWS[l.id.split(".")[0]]))];
  return (
    <div className="pl-learn pl-waiting">
      {apps.length > 0 && <ul>{apps.map((app) => {
        const own = lines.filter((l) => l.app === app).map((l) => l.text);
        const more = own.length - 2;
        const { name } = APP_BRANDS[app];
        return (
          <li key={app}>
            <Mark app={app} size={42} />
            <div><b className="serif">{name}</b><p>{own.slice(0, 2).map((t) => <em key={t} className="serif">{t}</em>)}{more > 0 && `and ${more} more`}</p></div>
            {getting[app] ? <a className="pl-chip" href={getting[app]} target="_blank" rel="noreferrer">Try {name}</a> : <span>Not out yet</span>}
          </li>
        );
      })}</ul>}
      {knows.length > 0 && <p className="pl-slipnote">Every app would know {knows.length > 1 ? `${knows.slice(0, -1).join(", ")} and ${knows.at(-1)}` : knows[0]}.</p>}
      <p className="pl-slipnote">This is a preview. Nothing was sent.</p>
      <div className="pl-slipfoot">
        <button type="button" className="pl-link" onClick={onUndo}>Take them back</button>
        <button type="button" className="pl-btn" onClick={onBack}>Back to my book</button>
      </div>
    </div>
  );
}
