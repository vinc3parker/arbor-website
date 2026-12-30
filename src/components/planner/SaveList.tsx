"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import type { Book } from "@/lib/planner/book";
import { track, type Output } from "@/lib/planner/analytics";
import { coverArt } from "@/lib/planner/covers";
import { icsFile } from "@/lib/planner/dates";
import { goals, withoutHardParts, wroteHardParts } from "@/lib/planner/derive";
import { exportBook } from "@/lib/planner/store";
import { TILE } from "./book/Board";
import { PAGE_COUNT } from "./book/Pages";
import { Cover } from "./Cover";
import { pressPages, wholeBook } from "./press";
import { hasBoard, lockScreen } from "./SharePicture";
import { keepFile, onApplePhone } from "./ui";

type Make = (say: (done: number) => void, signal: AbortSignal) => Promise<File>;

/** Something to keep. It's made when they ask for it, or a little before if it takes long enough to need it. */
function Keep({ name, note, art, verb = "Save", kept = "Saved", main, early, output, make, onKept }: {
  name: string; note: string; art: ReactNode; verb?: string; kept?: string; main?: boolean; early?: boolean; output: Output; make: Make; onKept?: () => void;
}) {
  const [state, setState] = useState<"" | "making" | "again" | "kept" | "failed">("");
  const [done, setDone] = useState(0);
  const file = useRef<Promise<File> | null>(null);
  const stop = useRef<AbortController | null>(null);
  const how = useRef(make);
  useEffect(() => { how.current = make; }, [make]);
  const start = () => (file.current ??= how.current(setDone, (stop.current = new AbortController()).signal));
  useEffect(() => {
    const t = early ? setTimeout(() => start().catch(() => { file.current = null; }), 500) : undefined;
    return () => { clearTimeout(t); stop.current?.abort(); file.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as it opens
  }, []);
  const press = async () => {
    if (state === "making") return;
    setState("making");
    try {
      const got = await keepFile(await start());
      setState(got === "kept" ? "kept" : got === "again" ? "again" : "");
      if (got === "kept") { track({ name: "planner_output", params: { output } }); onKept?.(); }
    } catch (e) {
      file.current = null;
      if ((e as Error).name !== "AbortError") setState("failed");
    }
  };
  return (
    <li>
      <span className="pl-keepart" aria-hidden="true">{art}</span>
      <div><b>{name}</b><small role={state === "failed" ? "alert" : undefined}>{state === "failed" ? "That didn’t work. Try it once more." : note}</small></div>
      <button type="button" className="pl-keepbtn" data-main={main || undefined} data-state={state || undefined} aria-label={`${state === "kept" ? `${kept}. ${verb} again` : verb}: ${name}`} aria-busy={state === "making"} onClick={press}>
        {state === "making" ? (done === PAGE_COUNT ? verb : done ? `${done} of ${PAGE_COUNT}` : "Making it")
          : state === "again" ? `${verb} now`
          : state === "kept" ? <><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.8 2.8L10 3.2" /></svg>{kept}</>
          : verb}
      </button>
    </li>
  );
}

const pdfFile = (blob: Blob, name: string) => new File([blob], `${name}.pdf`, { type: "application/pdf" });

/** Everything there is to keep from a finished book, in one place. */
export function SaveList({ book, inAccount, heading, onBack, onKept }: { book: Book; inAccount: boolean; heading: Ref<HTMLHeadingElement>; onBack: () => void; /** The book itself is somewhere else now, too. */ onKept: () => void }) {
  const [leaveOut, setLeaveOut] = useState(false);
  const phone = onApplePhone();
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") onBack(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onBack]);
  const cloth = coverArt(book.cover)?.ground ?? "#4a3a2e";
  return (
    <section className="pl-keeps" aria-labelledby="pl-keeps">
      <h1 id="pl-keeps" ref={heading} tabIndex={-1} className="serif">What would you like to keep?</h1>
      <ul>
        <Keep
          key={String(leaveOut)} main early={phone} output="pdf" name="The whole book" note={leaveOut ? "A PDF, without the hard parts" : `A PDF, ${PAGE_COUNT} pages`} onKept={onKept}
          art={<div style={{ zoom: 0.25 }}><Cover cover={book.cover} year={book.year} name={book.name} line={book.line} width={152} /></div>}
          make={async (onPage, signal) => pdfFile(await pressPages(leaveOut ? withoutHardParts(book) : book, wholeBook, book.title, { onPage, signal }), book.title)}
        />
        {wroteHardParts(book) && <li className="pl-keepmore"><label className="pl-leaveout"><input type="checkbox" checked={leaveOut} onChange={(e) => setLeaveOut(e.target.checked)} />Leave out the hard parts</label></li>}
        {hasBoard(book) && (
          <Keep output="lock_screen" name="Your board" note="A lock screen for your phone" make={() => lockScreen(book)}
            art={<i className="pl-artphone">{(["dark", "amber", "sage", "paper"] as const).map((c) => <u key={c} style={{ background: TILE[c][0] }} />)}</i>} />
        )}
        {goals(book).length > 0 && <Keep output="page19" name="Your week" note="One page for the fridge" make={async () => pdfFile(await pressPages(book, [0], `${book.title}, my week`), `${book.title}, my week`)}
          art={<i className="pl-artweek"><u /><u /><u /></i>} />}
        <Keep output="calendar" name="Your dates" note="Birthdays, first steps, and when to open it again" verb="Add" kept="Added" make={async () => new File([icsFile(book)], `${book.title}.ics`, { type: "text/calendar" })}
          art={<i className="pl-artday serif">21</i>} />
        <Keep output="book_file" name="A spare copy" note={inAccount ? "A file of your own that the planner can open" : "Opens in the planner again if this browser loses it"} make={() => spareCopy(book)} onKept={onKept}
          art={<i className="pl-artspare" style={{ background: cloth } as CSSProperties} />} />
      </ul>
      <div className="pl-slipfoot">
        <a className="pl-link pl-widestonly" href={`/year/book?b=${book.id}&as=booklet`} target="_blank" rel="noopener">Print it as a booklet</a>
        <button type="button" className="pl-btn" onClick={onBack}>Done</button>
      </div>
    </section>
  );
}

/** The book as a file the planner can open again, with its photos in it. */
export const spareCopy = async (book: Book) => new File([await exportBook(book)], `${book.title}.arbor.json`, { type: "application/json" });
