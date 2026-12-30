"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { anyOut, APP_ROADMAP, comingOut, plannedFor } from "@/content/roadmap";
import { APP_BRANDS, type AppId } from "@/lib/brand";
import { goalsOut, passGoals } from "@/lib/planner/account";
import { longDate, type Book } from "@/lib/planner/book";
import type { LineId } from "@/lib/planner/lines";
import { goalLines, passOn } from "@/lib/planner/learn";
import { Cover } from "./Cover";
import { Box } from "./OpenBook";
import { backTo, calm, spotOf, type Spot } from "./handoff";
import { Hear, hearLink } from "./Hear";
import { SaveList } from "./SaveList";
import { ShareIt } from "./ShareIt";
import { LOGO } from "./ui";

type Step = "done" | "save" | "share" | "hear" | "learn" | "kept";

/**
 * The finished book, closed and back in the middle, as it was when they signed it. Then what they'd like to do with it:
 * save it to their account, so their goals are ready for the apps, or keep a copy, or share it.
 */
export function Ending({ book, photos, inAccount, justKept, landing, onOpen, onShelf, onLine, onAccount }: {
  book: Book; photos: Record<string, string>; inAccount: boolean; /** It's this moment gone into their account, so their goals come next. */ justKept: boolean;
  /** The book is still closing, on its way here. */ landing: boolean; onOpen: () => void; onShelf: () => void; onLine: (line: LineId | null) => void; onAccount: () => void;
}) {
  const goals = useMemo(() => goalLines(book), [book]);
  const [step, setStep] = useState<Step>(justKept && goals.length ? "learn" : "done");
  /** The goals their apps have. Null until the account has said. */
  const [out, setOut] = useState<string[] | null>(null);
  const [safe, setSafe] = useState(false);
  const [left, setLeft] = useState(false);
  const cover = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const was = useRef<Spot | null>(null);

  useEffect(() => {
    if (!inAccount) return;
    let here = true;
    goalsOut(book.id).then(async ({ slots, since }) => {
      // Reworded since they were passed on: the ones their apps have are brought up to date, and no others are added.
      const now = slots.length && since && book.updatedAt > since ? await passGoals(passOn(book, new Set(slots))) : slots;
      if (here) setOut((o) => o ?? now);
    }).catch(() => {});
    return () => { here = false; };
    // Once, as the ending opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inAccount, book.id]);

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

  const heading = { save: "", share: "", hear: "", done: "Your book is finished", learn: "Pass your goals on to your apps", kept: out?.length === 1 ? "Your goal is ready" : "Your goals are ready" }[step];
  const pass = async (ticked: ReadonlySet<string>) => {
    const slots = await passGoals(passOn(book, ticked));
    setOut(slots);
    to(slots.length ? "kept" : "done");
  };

  return (
    <main className="pl-choose pl-end" id="main" data-step={step} data-landing={landing || undefined} onClick={(e) => { if ((step === "save" || step === "hear") && e.target === e.currentTarget) to("done"); }}>
      {heading && <div className="pl-endwords">
        <h1 key={step} ref={title} tabIndex={-1} className="serif">{heading}</h1>
        <p key={`${step}-p`}>{
          step === "learn" ? "Only what’s ticked goes. The rest of your book stays yours."
          : step === "kept" ? "They’re in your Arbor account, for each app as it opens."
          : book.sealedAt && `Sealed ${longDate(book.sealedAt)}`
        }</p>
      </div>}
      <button ref={cover} type="button" className="pl-mine pl-finished" data-banded={book.line ? true : undefined} onClick={onOpen} aria-label={`Open ${book.title}`} disabled={step !== "done"}>
        <Cover cover={book.cover} year={book.year} name={book.name} line={book.line} width="fluid" className="pl-pickcover" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="pl-waxed" aria-hidden="true"><img src={LOGO} alt="" /></span>
      </button>
      {step === "save" ? <SaveList book={book} inAccount={inAccount} heading={title} onBack={() => to("done")} onKept={() => setSafe(true)} />
      : step === "share" ? <ShareIt book={book} photos={photos} onLine={onLine} heading={title} onBack={() => to("done")} />
      : step === "hear" ? <Hear heading={title} onBack={() => to("done")} onLeft={() => setLeft(true)} />
      : step === "learn" ? <Learn book={book} out={out} onBack={() => to("done")} onPass={pass} />
      : step === "kept" ? <Ready book={book} out={out ?? []} onUndo={() => pass(new Set())} onChange={() => to("learn")} onBack={() => to("done")} /> : (
        <div className="pl-sign">
          {!inAccount ? <button type="button" className="pl-btn pl-btn--main pl-first" onClick={onAccount}>Save it to my Arbor account</button>
          : goals.length > 0 && out && <button type="button" className="pl-btn pl-btn--main pl-first" onClick={() => to(out.length ? "kept" : "learn")}>{out.length ? "See my goals" : "Pass my goals on"}</button>}
          {goals.length > 0 && !out?.length && <Ahead apps={[...new Set(goals.map((g) => g.app!))]} saved={inAccount} />}
          <button type="button" className="pl-btn pl-btn--ghost" onClick={() => to("save")}>Save a copy</button>
          <button type="button" className="pl-btn pl-btn--ghost" onClick={() => to("share")}>Share it</button>
          {/* Safari empties a site that hasn't been used for seven days, and the last page asks them to come back in March. */}
          <p className="pl-hint">{inAccount ? "It’s in your Arbor account. Log in anywhere to open it." : safe ? "" : "It’s only in this browser until you save it."}</p>
          <button type="button" className="pl-link pl-link--light pl-toshelf" onClick={onShelf}>My shelf</button>
          {left ? <p className="pl-hint pl-hearask">You’re on the list. We’ll email you.</p> : <button type="button" className="pl-link pl-hearask" onClick={() => to("hear")}>{hearLink()}</button>}
        </div>
      )}
    </main>
  );
}

const Mark = ({ app, size }: { app: AppId; size: number }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={APP_BRANDS[app].icon} alt="" width={size} height={size} style={{ borderRadius: size * 0.24 }} />
);

/** When an app opens, as far as Arbor has said. */
const opens = (app: AppId): string => {
  const day = plannedFor(app, { year: false });
  return APP_ROADMAP[app].out ? "Out now" : day ? `Planned for ${day}` : "On its way";
};

/** What saving it is for: their own goals, in the apps, as each one opens. */
function Ahead({ apps, saved }: { apps: AppId[]; saved: boolean }) {
  const [first] = comingOut();
  const day = first && !anyOut() ? plannedFor(first, { year: false }) : null;
  return (
    <div className="pl-ahead">
      <span aria-hidden="true">{apps.map((a) => <Mark key={a} app={a} size={32} />)}</span>
      <p><b>Your goals can go into your Arbor apps</b> {saved ? "Pass them on" : "Save your book to your account, then pass them on"} to each app as it opens over the next few months.{day && ` ${APP_BRANDS[first].name} is first, planned for ${day}.`}</p>
    </div>
  );
}

const WRONG = "That didn’t reach your account. Try it once more.";

/** The list that comes out of the book: their goals, ticked by hand, with everything each one would pass on. */
function Learn({ book, out, onBack, onPass }: { book: Book; out: string[] | null; onBack: () => void; onPass: (ticked: ReadonlySet<string>) => Promise<void> }) {
  const goals = useMemo(() => goalLines(book), [book]);
  const [ticked, setTicked] = useState(() => new Set(out?.length ? out : goals.map((l) => l.id)));
  const [is, setIs] = useState<"" | "busy" | "failed">("");
  const put = (id: string, on: boolean) => setTicked((t) => { const n = new Set(t); if (on) n.add(id); else n.delete(id); return n; });
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") onBack(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onBack]);
  return (
    <form className="pl-learn" aria-busy={is === "busy"} onSubmit={(e) => {
      e.preventDefault();
      if (is === "busy") return;
      if (!ticked.size && !out?.length) return onBack();
      setIs("busy");
      onPass(ticked).catch(() => setIs("failed"));
    }}>
      <fieldset>
        <legend className="pl-sr">Your goals</legend>
        {goals.map((l) => (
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
      <p className="pl-slipnote">Nothing goes in your calendar. You can change these or take them back here whenever you like.</p>
      {is === "failed" && <p className="pl-accountwrong" role="alert">{WRONG}</p>}
      <div className="pl-slipfoot">
        <button type="button" className="pl-link" onClick={onBack}>{out?.length ? "Back" : "Not now"}</button>
        <button type="submit" className="pl-btn">{is === "busy" ? "Passing them on" : ticked.size ? "Pass these on" : out?.length ? "Take them back" : "Keep them in the book"}</button>
      </div>
    </form>
  );
}

/** Each goal beside the app it's for, and when that opens. */
function Ready({ book, out, onUndo, onChange, onBack }: { book: Book; out: string[]; onUndo: () => Promise<void>; onChange: () => void; onBack: () => void }) {
  const [is, setIs] = useState<"" | "busy" | "failed">("");
  const lines = goalLines(book).filter((l) => out.includes(l.id));
  const apps = [...new Set(lines.map((l) => l.app!))].sort((a, b) => (APP_ROADMAP[a].release ?? "9").localeCompare(APP_ROADMAP[b].release ?? "9"));
  return (
    <div className="pl-learn pl-waiting">
      <ul>{apps.map((app) => (
        <li key={app}>
          <Mark app={app} size={42} />
          <div><b className="serif">{APP_BRANDS[app].name}</b><p>{lines.filter((l) => l.app === app).map((l) => <em key={l.id} className="serif">{l.text}</em>)}</p></div>
          <span>{opens(app)}</span>
        </li>
      ))}</ul>
      {is === "failed" && <p className="pl-accountwrong" role="alert">{WRONG}</p>}
      <div className="pl-slipfoot">
        <button type="button" className="pl-link" onClick={onChange}>Change them</button>
        <button type="button" className="pl-link" aria-busy={is === "busy"} onClick={() => { if (is !== "busy") { setIs("busy"); onUndo().catch(() => setIs("failed")); } }}>Take them back</button>
        <button type="button" className="pl-btn" onClick={onBack}>Done</button>
      </div>
    </div>
  );
}
