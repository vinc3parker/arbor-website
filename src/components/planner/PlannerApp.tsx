"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  bookYear, canSeal, chaptersWritten, dryChapter, longDate, newBook, seal, type Book, type ChapterId, type CoverId,
} from "@/lib/planner/book";
import { CHAPTER_BY_ID, COVERS } from "@/lib/planner/content";
import { LAST_PAGE, carryOn, pageFrom, withMark } from "@/lib/planner/places";
import { track } from "@/lib/planner/analytics";
import { count, partStep } from "@/lib/planner/count";
import { goalsOut, homeYear, isKept, loginTo, newer, NotKept, onlyMoved, setHome, settle } from "@/lib/planner/account";
import { deleteBook, getPhoto, openFile, photoIds, putBook, putPhoto, shelf as readShelf, shrink, type Shelf as Kept } from "@/lib/planner/store";
import { AccountSheet, Clash, Gate } from "./AccountSheet";
import type { LineId } from "@/lib/planner/lines";
import { Cover, tagSize } from "./Cover";
import { Lines } from "./Lines";
import { BookMove, placeOf, type Move } from "./BookMove";
import { Ending } from "./Ending";
import { OpenBook, isSpread, spreadAt } from "./OpenBook";
import { sideInSight } from "./book/across";
import { TopBar } from "./Shell";
import { backTo, calm, getFan, setFan, spotOf, type Spot } from "./handoff";
import { spareCopy } from "./SaveList";
import { Ctx, keepFile, useObjectUrls } from "./ui";

// Arbor Planner (docs/arbor-year.md): the book, kept in their Arbor account or on this device, and the screens around
// it. Screens: shelf, pick, contents, a page of the book ("p6") and ready, and a gate when the book can't be got to yet.
// `?b=<id>&at=<screen>` lets a reload carry on where they were, and `&save=1` carries on saving it after they log in.

type Screen = string;

function readUrl(): { b: string | null; at: string | null } {
  const u = new URL(window.location.href);
  return { b: u.searchParams.get("b"), at: u.searchParams.get("at") };
}

function writeUrl(b: string | null, at: string | null, push: boolean) {
  const u = new URL(window.location.href);
  if (b) u.searchParams.set("b", b); else u.searchParams.delete("b");
  if (at) u.searchParams.set("at", at); else u.searchParams.delete("at");
  const s = u.pathname + u.search;
  if (s === window.location.pathname + window.location.search) return;
  if (push) window.history.pushState(null, "", s); else window.history.replaceState(null, "", s);
}

/** The screen a link means. Any page can be looked at; an old link to a step opens its part of the book. */
function screenFor(b: Book, at: string | null): Screen {
  if (at === "ready") return b.sealedAt ? at : "contents";
  const n = pageFrom(at);
  return n ? `p${n}` : "contents";
}

/** Why this year's book can't be opened yet, if it's in an account we can't see into. */
function gateFor(s: Kept, b: string | null): "out" | "agree" | "lost" | null {
  if (thisYears(s.books) || s.books.some((x) => x.id === b)) return null;
  if (s.lost) return "lost";
  if (!s.look.in) return homeYear() === bookYear() ? "out" : null;
  return s.look.agree.length ? "agree" : null;
}

/** Room for both pages of the open book. */
const WIDE = "(min-width: 760px)";
const onWide = (f: () => void) => { const m = window.matchMedia(WIDE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };

/** Where to carry on in a book: at the page they were on, or at the contents if the next part isn't begun. */
function resumeAt(b: Book): Screen {
  if (b.sealedAt) return "ready";
  const n = carryOn(b);
  return n ? `p${n}` : "contents";
}

/** The parts that end with something drawing itself, and where. */
type Drawn = "c1" | "c2";
const DRAWN_ON: Record<Drawn, Screen> = { c1: "p3", c2: "p16" };

export function PlannerApp() {
  const [book, setBook] = useState<Book | null>(null);
  // Coming from the landing's fan, the choice is there from the first frame.
  const [screen, setScreen] = useState<Screen>(() => (getFan() ? "pick" : "loading"));
  const [shelf, setShelf] = useState<Book[]>([]);
  const [move, setMove] = useState<Move | null>(null);
  // The part they've just finished: its box is ticked in front of them when they're next at the contents.
  const [fresh, setFresh] = useState<ChapterId>();
  const finished = useRef<ChapterId>(undefined);
  // Part I ends with their year drawing itself on page 3, and Part II with its constellation coming out on page 16.
  const [drawing, setDrawing] = useState<Drawn>();
  const wide = useSyncExternalStore(onWide, () => window.matchMedia(WIDE).matches, () => true);
  const at = useRef<Screen>("loading");
  useEffect(() => { at.current = screen; }, [screen]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<Book | null>(null);
  const [saved, setSaved] = useState<"saved" | "saving" | "error" | "out">("saved");
  const [look, setLook] = useState<Kept["look"]>({ in: false });
  const [gate, setGate] = useState<"out" | "agree" | "lost" | null>(null);
  /** The sheet that saves it to their account is open. */
  const [keeping, setKeeping] = useState(false);
  const [justKept, setJustKept] = useState(false);
  const [clash, setClash] = useState<Kept["clash"]>(null);

  // ---------- load
  const see = useCallback(async () => {
    const s = await readShelf();
    setShelf(s.books);
    setLook(s.look);
    setClash(s.clash);
    return s;
  }, []);
  const load = useCallback(async (anew = false) => {
    const { b, at } = readUrl();
    const s = await see();
    const { books } = s;
    const shut = anew ? null : gateFor(s, b);
    setGate(shut);
    if (shut) { setScreen("gate"); return shut; }
    const url = new URL(window.location.href);
    if (url.searchParams.has("save")) {
      url.searchParams.delete("save");
      window.history.replaceState(null, "", url.pathname + url.search);
      if (books.some((x) => x.id === b && !isKept(x.id))) setKeeping(true);
    }
    const found = b ? books.find((x) => x.id === b) : null;
    if (found) {
      const stale = Date.now() - new Date(found.updatedAt).getTime() > 30 * 60 * 1000;
      const opened = stale ? { ...found, sittings: found.sittings + 1 } : found;
      setBook(opened);
      latest.current = opened;
      const s = at ? screenFor(opened, at) : resumeAt(opened);
      setScreen(s);
      writeUrl(opened.id, s, false);
      track({ name: "planner_start", params: { resumed: true } });
    } else {
      // One book is open for writing at a time: "Choose your book" goes
      // straight back to it. Otherwise straight to picking a cover, unless
      // they only have sealed books, which wait on the shelf.
      const open = thisYears(books);
      // One here and one in their account: they see both, and which is which.
      const two = books.filter((x) => x.year === open?.year).length > 1;
      if (open && !open.sealedAt && !two) {
        const stale = Date.now() - new Date(open.updatedAt).getTime() > 30 * 60 * 1000;
        const opened = stale ? { ...open, sittings: open.sittings + 1 } : open;
        setBook(opened);
        latest.current = opened;
        const s = resumeAt(opened);
        setScreen(s);
        writeUrl(opened.id, s, false);
        track({ name: "planner_start", params: { resumed: true } });
      } else {
        const s = open ? "shelf" : "pick";
        setScreen(s);
        writeUrl(null, s === "pick" ? "pick" : null, false);
      }
    }
    return null;
  }, [see]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- it sets nothing until the books have been read
  useEffect(() => { load(); }, [load]);

  // ---------- back and forward
  useEffect(() => {
    const f = async () => {
      const { b, at } = readUrl();
      if (!b) { const { books } = await see(); setBook(null); setScreen(at === "pick" && !thisYears(books) ? "pick" : "shelf"); return; }
      if (latest.current?.id === b && at) setScreen(screenFor(latest.current, at));
    };
    window.addEventListener("popstate", f);
    return () => window.removeEventListener("popstate", f);
  }, [see]);

  // ---------- save, a moment after they stop typing, and before they leave
  /** Show another copy of the book that's open: the account's, or the one that's just gone into it. */
  const swap = useCallback((b: Book) => {
    latest.current = b;
    setBook(b);
    setShelf((all) => all.map((x) => (x.id === b.id ? b : x)));
    setSaved("saved");
  }, []);

  const flush = useCallback((leaving = false) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    const b = latest.current;
    if (!b) return;
    putBook(b, leaving).then(() => { if (!saveTimer.current) setSaved("saved"); }).catch((e) => {
      const why = e instanceof NotKept ? e.why : "failed";
      if (why !== "changed" && why !== "gone") return setSaved(why === "out" ? "out" : "error");
      // Only the page it's open at is different, so there's nothing to ask them.
      if (why === "changed" && onlyMoved(b)) settle(b, false).then((there) => { if (there && latest.current?.id === there.id) swap(there); }, () => setSaved("error"));
      else setClash({ book: latest.current ?? b, how: why });
    });
  }, [swap]);

  const update = useCallback((fn: (b: Book) => Book, quietly = false) => {
    const prev = latest.current;
    if (!prev) return;
    const next = fn(prev);
    latest.current = next;
    setBook(next);
    if (!quietly) setSaved((s) => (s === "out" ? s : "saving"));
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, isKept(next.id) ? 1500 : 600);
  }, [flush]);

  useEffect(() => {
    const f = () => {
      if (document.visibilityState === "hidden") return flush(true);
      // They may have written in it on another device since.
      const b = latest.current;
      if (!b || !isKept(b.id) || saveTimer.current) return;
      newer(b.id).then((there) => { if (there && latest.current === b) swap(there.book); }, () => {});
    };
    const leave = () => flush(true);
    document.addEventListener("visibilitychange", f);
    window.addEventListener("pagehide", leave);
    return () => { document.removeEventListener("visibilitychange", f); window.removeEventListener("pagehide", leave); };
  }, [flush, swap]);

  // A save that didn't get there goes again, as soon as there's a connection and every so often until it does.
  useEffect(() => {
    if (saved !== "error") return;
    const again = () => flush();
    const t = setInterval(again, 10_000);
    window.addEventListener("online", again);
    return () => { clearInterval(t); window.removeEventListener("online", again); };
  }, [saved, flush]);

  const choose = async (mine: boolean) => {
    const { book: here } = clash!;
    const b = await settle(latest.current?.id === here.id ? latest.current : here, mine);
    setClash(null);
    if (!b) { latest.current = null; setBook(null); await see(); setScreen("shelf"); writeUrl(null, null, false); }
    else if (latest.current?.id === b.id) swap(b);
    else await see();
  };

  /** It's in their account now, so that's the copy that's open. */
  const kept = (b: Book) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    const was = latest.current?.id;
    setKeeping(false);
    setJustKept(true);
    if (was) { setShelf((all) => all.map((x) => (x.id === was ? b : x))); swap(b); writeUrl(b.id, at.current, false); }
    count("kept_account");
    see().catch(() => {});
  };

  // ---------- time spent writing: only while the page is in front
  useEffect(() => {
    if (!book || book.sealedAt) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") update((b) => ({ ...b, timeMs: b.timeMs + 15000 }), true);
    }, 15000);
    return () => clearInterval(t);
  }, [book?.id, book?.sealedAt, update]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- photos
  const ids = useMemo(() => (book ? photoIds(book) : []), [book]);
  const photos = useObjectUrls(ids, getPhoto);
  const addPhoto = useCallback(async (file: File) => putPhoto(await shrink(file), latest.current ?? undefined), []);

  // ---------- moving about
  const go = useCallback((to: Screen, push = true) => {
    const b = latest.current;
    const s = b ? screenFor(b, to) : to;
    const was = at.current;
    if (b && s !== was) {
      if (s === "contents") { setFresh(finished.current); finished.current = undefined; }
      const turns = isSpread(was) && isSpread(s) && spreadAt(s, wide) !== spreadAt(was, wide);
      const back = turns && spreadAt(s, wide) < spreadAt(was, wide);
      const [held, closed] = [s === "ready" && isSpread(was) && placeOf(".pl-held"), was === "ready" && s === "contents" && placeOf(".pl-finished")];
      // Leaving two pages they were close up on, it's the one in sight that turns.
      const side = sideInSight();
      const n = side && pageFrom(was);
      const left = n ? `p${n - (n % 2) + (side === ".pl-held" ? 1 : 0)}` : was;
      setMove(calm() ? null
        : turns ? { id: Date.now(), kind: "turn", first: back ? s : left, then: back ? left : s, back, from: (side && placeOf(side)) ?? undefined }
        : held ? { id: Date.now(), kind: "close", at: was, from: held }
        : closed ? { id: Date.now(), kind: "open", from: closed }
        : null);
    }
    setDrawing((d) => (d && s === DRAWN_ON[d] ? d : undefined));
    setScreen(s);
    if (b) writeUrl(b.id, s, push); else writeUrl(null, s === "pick" ? "pick" : null, push);
    if (pageFrom(s)) track({ name: "planner_step", params: { step: s } });
    window.scrollTo({ top: 0 });
  }, [wide]);

  const start = (cover: CoverId, name: string, line: LineId | null, from: Spot) => {
    // One book a year, made once: never a second, even from an old tab.
    const had = thisYears(shelf);
    if (had) { openBook(had); return; }
    const b = newBook(cover, name, undefined, line);
    // A new book here, so this browser stops offering to log in for this year's.
    if (!look.in) setHome(null);
    latest.current = b;
    setBook(b);
    putBook(b).catch(() => setSaved("error"));
    track({ name: "planner_start", params: { resumed: false } });
    count("started");
    if (!calm()) setMove({ id: 0, kind: "open", from: { ...from, height: from.width * 1.42 } });
    setScreen("contents");
    writeUrl(b.id, "contents", true);
    window.scrollTo({ top: 0 });
  };

  const finish = (ch: ChapterId) => {
    // Finished again, or changed after the book was sealed, isn't another part finished.
    if (!latest.current?.dry[ch]) count(partStep(ch));
    update((b) => dryChapter(withMark(b, CHAPTER_BY_ID[ch].pages[1]), ch));
    track({ name: "planner_chapter", params: { chapter: ch } });
    setTimeout(flush, 0);
    finished.current = ch;
    if (ch === "c1" || ch === "c2") { setDrawing(ch); go(DRAWN_ON[ch]); }
    else go(canSeal(latest.current!) ? `p${LAST_PAGE}` : "contents");
  };
  const sealIt = () => {
    if (!latest.current?.sealedAt) count("finished");
    update((b) => seal(b));
    track({ name: "planner_sealed" });
    setTimeout(flush, 0);
  };

  const openBook = (b: Book) => {
    latest.current = b;
    setBook(b);
    const s = resumeAt(b);
    setScreen(s);
    writeUrl(b.id, s, true);
  };

  const inAccount = !!book && isKept(book.id);
  const save = () => { flush(); setKeeping(true); };
  const ctx = book ? { book, update, photos, addPhoto, toAccount: inAccount ? null : save } : null;
  const sheets = clash ? <Clash title={clash.book.title} how={clash.how} onChoose={choose} />
    : keeping && book ? <AccountSheet book={book} back={`/year/write?b=${book.id}&at=${screen}&save=1`} onClose={() => setKeeping(false)} onKept={kept} /> : null;

  if (screen === "loading") return <div className="pl" style={{ display: "grid", placeItems: "center" }}><span className="pl-sub">Opening your book…</span></div>;
  // ctx holds callbacks that read refs when called, not during render.
  // eslint-disable-next-line react-hooks/refs
  if (!book || !ctx) {
    if (screen === "gate" && gate) return <div className="pl"><TopBar /><Gate why={gate} needs={look.in ? look.agree : []} year={bookYear()} onAgain={async () => { if (await load()) throw new Error("still shut"); }} onNew={() => load(true)} /></div>;
    if (screen === "shelf" || thisYears(shelf)) return <>{sheets}<Shelf books={shelf} loggedIn={look.in} onOpen={openBook} onNew={() => go("pick")} onChange={setShelf} /></>;
    return <Pick onStart={start} />;
  }

  const savedNote = saved === "out" ? <a href={loginTo(`/year/write?b=${book.id}&at=${screen}`)}>Log in to keep saving</a> : saved === "error" ? <b>{inAccount ? "Not saved yet" : "Couldn’t save"}</b> : saved === "saving" ? "Saving…" : "Saved";

  const moving = move && <BookMove key={move.id} book={book} move={move} photos={photos} wide={wide} onDone={() => setMove(null)} />;
  const toShelf = () => { flush(); setBook(null); latest.current = null; see().catch(() => {}); setScreen("shelf"); writeUrl(null, null, true); };
  if (isSpread(screen)) {
    return (
      <div className="pl" data-ring={drawing === "c1" ? (move ? "wait" : "draw") : undefined} data-sky={drawing === "c2" ? (move ? "wait" : "draw") : undefined}>
        <a href="#main" className="pl-sr">Skip to your book</a>
        <TopBar book={book} note={savedNote} onLeave={() => flush(true)} onShelf={toShelf} onAccount={inAccount ? undefined : save} />
        <Ctx.Provider value={ctx}><OpenBook screen={screen} book={book} photos={photos} wide={wide} go={go} moving={move?.kind === "close" ? undefined : move?.kind} fresh={fresh} drawn={move ? undefined : drawing} onDrawn={() => setDrawing(undefined)} onFinish={finish} onSeal={sealIt} /></Ctx.Provider>
        {moving}
        {sheets}
      </div>
    );
  }

  return (
    <div className="pl">
      <a href="#main" className="pl-sr">Skip to your book</a>
      <TopBar book={book} note={savedNote} onLeave={() => flush(true)} />
      <Ending key={justKept ? "kept" : "end"} book={book} photos={photos} inAccount={inAccount} justKept={justKept} onAccount={save} landing={!!move} onOpen={() => go("contents")} onShelf={toShelf} onLine={(line) => update((b) => ({ ...b, line }))} />
      {moving}
      {sheets}
    </div>
  );
}

// ---------------------------------------------------------------- screens

/**
 * Pick your book, then sign it. The three stand side by side and none is picked for them. Pick one and the others
 * drop away, it comes to the middle, and a label floats down on to it for their name. Then a band, if they'd like one, for what kind of year it is.
 */
function Pick({ onStart }: { onStart: (c: CoverId, name: string, line: LineId | null, from: Spot) => void }) {
  const [cover, setCover] = useState<CoverId | null>(null);
  const [name, setName] = useState("");
  const [banding, setBanding] = useState(false);
  const [line, setLine] = useState<LineId | null>(null);
  const [spreading] = useState(() => !!getFan());
  const row = useRef<HTMLDivElement>(null);
  const mine = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const begin = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  // Where each book was a moment ago: in the landing's fan, in the row, or in the middle.
  const was = useRef<Partial<Record<CoverId, Spot>> | null>(null);
  const year = bookYear();

  const choose = (id: CoverId) => {
    was.current = Object.fromEntries(COVERS.map((c, i) => [c.id, spotOf(row.current!.children[i].firstElementChild as HTMLElement)]));
    setCover(id);
  };
  const change = () => {
    was.current = { [cover!]: spotOf(mine.current!.firstElementChild as HTMLElement) };
    setCover(null);
    setBanding(false);
  };
  // The book moves up to make room for the lines.
  const signed = () => {
    was.current = { [cover!]: spotOf(mine.current!.firstElementChild as HTMLElement) };
    setBanding(true);
  };

  useLayoutEffect(() => {
    const fan = getFan();
    const from = was.current ?? (fan && Object.fromEntries(COVERS.map((c, i) => [c.id, fan[i]])));
    if (!from || calm()) { setFan(null); return; }
    const below = window.innerHeight;
    const settle = "cubic-bezier(0.3, 0.9, 0.25, 1)";
    const moves = [...document.querySelectorAll<HTMLElement>("[data-book]")].map((el, i) => {
      const spot = from[el.dataset.book as CoverId];
      const lean = (COVERS.findIndex((c) => c.id === el.dataset.book) - 1) || (i ? 1 : -1);
      if (el.dataset.falling) {
        const start = backTo(spot!, el);
        return el.animate([{ transform: start }, { transform: `translate(${lean * 40}px, ${below}px) ${start} rotate(${lean * 32}deg)` }], { duration: 760, delay: i * 90, easing: "cubic-bezier(0.5, 0, 0.85, 0.5)", fill: "both" });
      }
      // The ones that had dropped away come back up from below.
      const start = spot ? backTo(spot, el) : `translateY(${below}px) rotate(${lean * 24}deg)`;
      return el.animate([{ transform: start }, { transform: "none" }], { duration: 800, delay: cover ? 100 : 70 * (2 - i), easing: settle, fill: "backwards" });
    });
    Promise.all(moves.map((m) => m.finished)).then(() => setFan(null)).catch(() => {});
    return () => moves.forEach((m) => m.cancel());
  }, [cover, banding]);
  useEffect(() => { if (banding) { title.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); } }, [banding]);

  // Ready to write as the label lands. On a phone that would throw the keyboard over it, so they tap it themselves.
  useEffect(() => {
    if (!cover) return;
    const t = setTimeout(() => (window.matchMedia("(hover: hover)").matches ? field : begin).current?.focus({ preventScroll: true }), calm() ? 0 : 1300);
    return () => clearTimeout(t);
  }, [cover]);

  const picked = COVERS.find((c) => c.id === cover);
  return (
    <div className="pl">
      <TopBar />
      <main className="pl-choose" data-spreading={spreading || undefined} data-banding={banding || undefined} id="main">
        <h1 key={banding ? "band" : cover ? "sign" : "pick"} ref={title} tabIndex={-1} className="serif">{banding ? "What kind of year is it?" : cover ? "Make it yours" : "Pick your book"}</h1>
        {!picked ? (
          <div ref={row} className="pl-picks">
            {COVERS.map((c) => (
              <button key={c.id} type="button" className="pl-pick" data-book={c.id} aria-label={`${c.name}. ${c.desc}`} onClick={() => choose(c.id)}>
                <Cover cover={c.id} year={year} width="fluid" className="pl-pickcover" />
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="pl-stage">
              {!banding && COVERS.filter((c) => c.id !== cover).map((c) => (
                <div key={c.id} className="pl-fallen" data-book={c.id} data-falling="true"><Cover cover={c.id} year={year} width="fluid" className="pl-pickcover" /></div>
              ))}
              <div ref={mine} className="pl-mine" data-book={picked.id}>
                <Cover cover={picked.id} year={year} line={line} width="fluid" className="pl-pickcover" sign={
                  <input
                    ref={field} className="pl-signature" style={{ fontSize: tagSize(name || "Your name") }} value={name} maxLength={40}
                    aria-label="Your name, for the cover" placeholder="Your name" autoComplete="given-name" autoCapitalize="words" spellCheck={false} enterKeyHint="done"
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); begin.current?.focus(); } }}
                  />
                } />
              </div>
            </div>
            {banding && <Lines line={line} onPick={setLine} label="A line for the band round your book" />}
            <div className="pl-sign">
              {/* The second press of a double click never begins the book before they've seen the lines. */}
              <button ref={begin} type="button" className="pl-btn pl-btn--main" onClick={(e) => { if (!banding) signed(); else if (e.detail < 2) onStart(picked.id, name, line, spotOf(mine.current!)); }}>{banding ? `Begin My ${year}` : "Next"}</button>
              <button type="button" className="pl-btn pl-btn--ghost" onClick={change}>Change book</button>
              <p className="pl-hint">{banding ? "Or leave it plain. You can change it at the end." : "The cover is yours for the year once you begin."}</p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

/** This year's book, if they've made it: there's one for each year. */
function thisYears(books: Book[]): Book | undefined {
  const year = bookYear(new Date());
  return books.find((b) => b.year === year);
}

function Shelf({ books, loggedIn, onOpen, onNew, onChange }: { books: Book[]; loggedIn: boolean; onOpen: (b: Book) => void; onNew: () => void; onChange: (b: Book[]) => void }) {
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  /** The goals their apps have from the book they're about to delete. */
  const [passed, setPassed] = useState(0);
  const [busy, setBusy] = useState(false);
  const here = books.some((b) => !isKept(b.id));
  const ask = (b: Book) => {
    setErr("");
    setPassed(0);
    if (!isKept(b.id)) return setConfirm(b.id);
    goalsOut(b.id).then(({ slots }) => { setPassed(slots.length); setConfirm(b.id); }, () => setErr("We couldn’t reach your account. Try again in a moment."));
  };
  const drop = async (b: Book, goalsToo = false) => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteBook(b, goalsToo);
      onChange(books.filter((x) => x.id !== b.id));
      setConfirm(null);
    } catch { setErr(`${b.title} couldn’t be deleted. Try again in a moment.`); }
    setBusy(false);
  };
  const mine = thisYears(books);
  const year = bookYear(new Date());
  const keep = async (b: Book) => { if ((await keepFile(await spareCopy(b))) === "kept") track({ name: "planner_output", params: { output: "book_file" } }); };
  return (
    <div className="pl">
      <TopBar />
      <main className="pl-main" style={{ maxWidth: 880, margin: "0 auto" }} id="main">
        <h1 className="serif" style={{ margin: 0, fontWeight: 400, fontSize: 38 }}>Your shelf</h1>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 28 }}>
          {books.map((b) => (
            <div key={b.id} style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }}>
              <button type="button" onClick={() => onOpen(b)} style={{ all: "unset", cursor: "pointer" }} aria-label={`Open ${b.title}${b.name ? `, ${b.name}` : ""}`}>
                <Cover cover={b.cover} year={b.year} name={b.name} line={b.line} width={120} />
              </button>
              <span style={{ fontSize: 12.5, color: "var(--text-2)" }}>{b.sealedAt ? `Sealed ${longDate(b.sealedAt)}` : `${chaptersWritten(b)} of 7 parts`}{(loggedIn || isKept(b.id)) && <><br />{isKept(b.id) ? "In your Arbor account" : "Only in this browser"}</>}</span>
              {confirm === b.id ? (
                <span className="pl-shelfdrop" aria-busy={busy}>
                  <button type="button" className="pl-link pl-link--light" onClick={() => drop(b)}>{passed ? "Delete the book, leave my goals in my apps" : "Delete for good"}</button>
                  {passed > 0 && <button type="button" className="pl-link pl-link--light" onClick={() => drop(b, true)}>Delete the book and those goals</button>}
                  <button type="button" className="pl-link" style={{ color: "var(--text-3)" }} onClick={() => setConfirm(null)}>Keep it</button>
                </span>
              ) : (
                <span style={{ display: "flex", gap: 14 }}>
                  <button type="button" className="pl-link pl-link--light" style={{ minHeight: 44, fontWeight: 400, fontSize: 12 }} aria-label={`Download ${b.title}`} onClick={() => keep(b)}>Download</button>
                  <button type="button" className="pl-link" style={{ minHeight: 44, color: "var(--text-3)", fontWeight: 400, fontSize: 12 }} aria-label={`Delete ${b.title}`} onClick={() => ask(b)}>Delete</button>
                </span>
              )}
            </div>
          ))}
          {mine ? (
            <div aria-label={`My ${year + 1} opens next December`} style={{ width: 120, height: 170, border: "1px dashed rgba(240,226,200,.2)", borderRadius: 8, display: "grid", placeItems: "center", textAlign: "center", fontSize: 12.5, color: "var(--text-3)", padding: "0 10px", boxSizing: "border-box" }}>
              My {year + 1}<br />opens next<br />December
            </div>
          ) : (
            <button type="button" onClick={onNew} style={{ all: "unset", cursor: "pointer", width: 120, height: 170, border: "1px dashed rgba(240,226,200,.35)", borderRadius: 8, display: "grid", placeItems: "center", textAlign: "center", fontSize: 13, color: "var(--text-2)", padding: "0 10px", boxSizing: "border-box" }}>
              <>Start My<br />{year}</>
            </button>
          )}
        </div>
        {mine && <p className="pl-hint">There’s one book for each year. {mine.sealedAt ? `${mine.title} is sealed and kept here.` : `${mine.title} is still being written.`}</p>}
        <label className="pl-btn pl-btn--ghost pl-btn--small" style={{ alignSelf: "flex-start" }}>
          Open a saved book
          <input type="file" accept=".json,application/json" className="pl-sr" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const got = await openFile(f);
            e.target.value = "";
            if ("says" in got) return setErr(got.says);
            onChange([got.book, ...books.filter((x) => x.id !== got.book.id)]);
            setErr("");
          }} />
        </label>
        {err && <p className="pl-hint" role="alert">{err}</p>}
        {here ? <p className="pl-hint">Clearing your browser’s data clears any book that’s only here. Open it and press Save to Arbor to keep it in your account.</p>
          : books.length > 0 && <p className="pl-hint">Your books are in your Arbor account. Log in on any phone or computer to open them.</p>}
        {!loggedIn && <p className="pl-hint"><a href={loginTo("/year/write")} className="pl-link pl-link--light">Log in</a> to see the ones in your account.</p>}
      </main>
    </div>
  );
}
