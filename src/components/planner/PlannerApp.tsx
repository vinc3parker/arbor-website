"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  bookYear, CHAPTER_IDS, chaptersWritten, dryChapter, longDate, newBook, seal, timeLabel, type Book, type ChapterId, type CoverId,
} from "@/lib/planner/book";
import { CHAPTERS, CHAPTER_BY_ID, COVERS, STEPS, STEP_BY_ID, stepIndex, stepsOf } from "@/lib/planner/content";
import { track } from "@/lib/planner/analytics";
import { deleteBook, exportBook, getPhoto, importBook, listBooks, photoIds, putBook, putPhoto, shrink } from "@/lib/planner/store";
import { Cover } from "./Cover";
import { BookColumn, StepFrame, TopBar } from "./Shell";
import { YearRing } from "./YearRing";
import { ConstellationMark } from "./ConstellationMark";
import { BlocksStep, TabsStep } from "./steps/Blocks";
import { Board, CustomStep } from "./steps/Custom";
import { shareCard } from "./shareCard";
import { Arbor, Ctx, Ink, download, useObjectUrls, Why } from "./ui";

// Arbor Planner (docs/arbor-year.md): the screens around the steps, and the
// book kept on this device. Screens: shelf, pick, contents, a step, a
// chapter's end (done:cN), seal, ready. `?b=<id>&at=<screen>` lets a reload
// carry on where they were.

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

/** Where to carry on in a book. */
function resumeAt(b: Book): Screen {
  if (b.sealedAt) return "ready";
  if (b.at && (STEP_BY_ID[b.at] || b.at === "contents" || b.at === "seal" || b.at.startsWith("done:"))) return b.at;
  return "contents";
}

function nextChapter(b: Book): ChapterId | null {
  return CHAPTER_IDS.find((c) => !b.dry[c]) ?? null;
}

export function PlannerApp() {
  const [book, setBook] = useState<Book | null>(null);
  const [screen, setScreen] = useState<Screen>("loading");
  const [shelf, setShelf] = useState<Book[]>([]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<Book | null>(null);
  const [saved, setSaved] = useState<"saved" | "saving" | "error">("saved");

  // ---------- load
  useEffect(() => {
    (async () => {
      const { b, at } = readUrl();
      const books = await listBooks().catch(() => []);
      setShelf(books);
      const found = b ? books.find((x) => x.id === b) : null;
      if (found) {
        const stale = Date.now() - new Date(found.updatedAt).getTime() > 30 * 60 * 1000;
        const opened = stale ? { ...found, sittings: found.sittings + 1 } : found;
        setBook(opened);
        latest.current = opened;
        const s = at && (STEP_BY_ID[at] || ["contents", "seal", "ready"].includes(at) || at.startsWith("done:")) ? at : resumeAt(opened);
        setScreen(s);
        writeUrl(opened.id, s, false);
        track({ name: "planner_start", params: { resumed: true } });
      } else {
        // One book is open for writing at a time: "Choose your book" goes
        // straight back to it. Otherwise straight to picking a cover, unless
        // they only have sealed books, which wait on the shelf.
        const open = thisYears(books);
        if (open && !open.sealedAt) {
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
    })();
  }, []);

  // ---------- back and forward
  useEffect(() => {
    const f = async () => {
      const { b, at } = readUrl();
      if (!b) { const books = await listBooks().catch(() => []); setBook(null); setShelf(books); setScreen(at === "pick" && !thisYears(books) ? "pick" : "shelf"); return; }
      if (latest.current?.id === b && at) setScreen(at);
    };
    window.addEventListener("popstate", f);
    return () => window.removeEventListener("popstate", f);
  }, []);

  // ---------- save, a moment after they stop typing, and before they leave
  const flush = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    const b = latest.current;
    if (!b) return;
    putBook(b).then(() => setSaved("saved")).catch(() => setSaved("error"));
  }, []);

  const update = useCallback((fn: (b: Book) => Book) => {
    const prev = latest.current;
    if (!prev) return;
    const next = fn(prev);
    latest.current = next;
    setBook(next);
    setSaved("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, 600);
  }, [flush]);

  useEffect(() => {
    const f = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", f);
    window.addEventListener("pagehide", flush);
    return () => { document.removeEventListener("visibilitychange", f); window.removeEventListener("pagehide", flush); };
  }, [flush]);

  // ---------- time spent writing: only while the page is in front
  useEffect(() => {
    if (!book || book.sealedAt) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") update((b) => ({ ...b, timeMs: b.timeMs + 15000 }));
    }, 15000);
    return () => clearInterval(t);
  }, [book?.id, book?.sealedAt, update]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- photos
  const ids = useMemo(() => (book ? photoIds(book) : []), [book]);
  const photos = useObjectUrls(ids, getPhoto);
  const addPhoto = useCallback(async (file: File) => putPhoto(await shrink(file)), []);

  // ---------- moving about
  const go = useCallback((s: Screen, push = true) => {
    setScreen(s);
    const b = latest.current;
    if (b) {
      update((x) => ({ ...x, at: s }));
      writeUrl(b.id, s, push);
    } else writeUrl(null, s === "pick" ? "pick" : null, push);
    if (STEP_BY_ID[s]) track({ name: "planner_step", params: { step: s } });
    window.scrollTo({ top: 0 });
  }, [update]);

  const start = (cover: CoverId, name: string) => {
    // One book a year, made once: never a second, even from an old tab.
    const had = thisYears(shelf);
    if (had) { openBook(had); return; }
    const b = newBook(cover, name);
    latest.current = b;
    setBook(b);
    putBook(b).catch(() => setSaved("error"));
    track({ name: "planner_start", params: { resumed: false } });
    setScreen("contents");
    writeUrl(b.id, "contents", true);
  };

  const finishChapter = (ch: ChapterId) => {
    update((b) => dryChapter(b, ch));
    track({ name: "planner_chapter", params: { chapter: ch } });
    setTimeout(flush, 0);
    go(`done:${ch}`);
  };

  const openBook = (b: Book) => {
    latest.current = b;
    setBook(b);
    const s = resumeAt(b);
    setScreen(s);
    writeUrl(b.id, s, true);
  };

  const ctx = book ? { book, update, photos, addPhoto } : null;

  if (screen === "loading") return <div className="pl" style={{ display: "grid", placeItems: "center" }}><span className="pl-sub">Opening your book…</span></div>;
  // ctx holds callbacks that read refs when called, not during render.
  // eslint-disable-next-line react-hooks/refs
  if (!book || !ctx) {
    if (screen === "shelf" || thisYears(shelf)) return <Shelf books={shelf} onOpen={openBook} onNew={() => go("pick")} onChange={setShelf} />;
    return <Pick onStart={start} onBack={shelf.length ? () => go("shelf") : undefined} />;
  }

  const savedNote = saved === "error" ? "Couldn’t save on this device" : saved === "saving" ? "Saving…" : "Saved on this device";
  const home = () => go(book.sealedAt ? "ready" : "contents");

  let body: React.ReactNode;
  let ch: ChapterId | undefined;
  if (screen === "contents") body = <Contents book={book} go={go} toShelf={() => { flush(); setBook(null); latest.current = null; listBooks().then(setShelf); setScreen("shelf"); writeUrl(null, null, true); }} />;
  else if (screen.startsWith("done:")) { ch = screen.slice(5) as ChapterId; body = <ChapterDone book={book} ch={ch} go={go} photos={photos} />; }
  else if (screen === "seal") body = <Seal book={book} photos={photos} onSeal={() => { update((b) => seal(b)); track({ name: "planner_sealed" }); setTimeout(flush, 0); go("ready"); }} go={go} />;
  else if (screen === "ready") body = <Ready book={book} photos={photos} go={go} />;
  else {
    const step = STEP_BY_ID[screen] ?? STEPS[0];
    ch = step.ch;
    const i = stepIndex(step.id);
    const last = stepsOf(step.ch).at(-1)!.id === step.id;
    const next = () => (last ? finishChapter(step.ch) : go(STEPS[i + 1].id));
    const back = () => (step.intro ? go("contents") : go(STEPS[i - 1].id));
    body = (
      <StepFrame step={step} book={book} photos={photos} go={go} nav={<Nav label={book.dry[step.ch] && last ? "Back to contents" : step.next} onNext={book.dry[step.ch] && last ? () => go("contents") : next} onBack={back} />}>
        {step.intro ? <Intro step={step} /> : (
          // Keyed by step, so a tab or a half-made crossing-out never carries over to the next one.
          <Fragment key={step.id}>
            {step.arbor && <Arbor>{step.arbor}</Arbor>}
            {step.tabs ? <TabsStep step={step} /> : step.custom ? <CustomStep kind={step.custom} /> : <BlocksStep step={step} />}
            {step.hint && <p className="pl-hint">{step.hint}</p>}
            {step.why && <Why>{step.why}</Why>}
          </Fragment>
        )}
      </StepFrame>
    );
  }

  return (
    <Ctx.Provider value={ctx}>
      <div className="pl">
        <a href="#main" className="pl-sr">Skip to the writing</a>
        <TopBar book={book} ch={ch} note={savedNote} onHome={home} />
        {body}
      </div>
    </Ctx.Provider>
  );
}

// ---------------------------------------------------------------- screens

function Nav({ label, onNext, onBack }: { label: string; onNext: () => void; onBack?: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); onNext(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onNext]);
  return (
    <div className="pl-nav pl-noprint">
      {onBack && <button type="button" className="pl-btn pl-btn--ghost" onClick={onBack} aria-label="Back">←</button>}
      <button type="button" className="pl-btn pl-btn--main" onClick={onNext}>{label}</button>
      <span className="pl-kbd"><span>⌘</span><span>↵</span> to carry on</span>
    </div>
  );
}

function Intro({ step }: { step: (typeof STEPS)[number] }) {
  const c = CHAPTER_BY_ID[step.ch];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingTop: 12 }}>
      <span style={{ fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--amber)" }}>Chapter {c.num} · about {c.mins} minutes</span>
      <h1 className="serif" style={{ margin: 0, fontWeight: 400, fontSize: "clamp(34px, 6vw, 48px)", lineHeight: 1.1 }}>{c.title}</h1>
      {step.intro?.lead && <p className="serif" style={{ margin: 0, fontStyle: "italic", fontSize: 19, color: "var(--text-2)" }}>{step.intro.lead}</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <span style={{ fontSize: 12, color: "var(--text-3)" }}>You’ll leave with</span>
        {step.intro?.leave.map((l) => <span key={l} style={{ display: "flex", gap: 10, fontSize: 15 }}><span style={{ color: "var(--amber)" }}>·</span>{l}</span>)}
      </div>
      <span style={{ fontSize: 13, color: "var(--text-2)" }}>Writes pages {c.pages[0]} to {c.pages[1]} of your book.</span>
      {step.why && <Why>{step.why}</Why>}
    </div>
  );
}

function Pick({ onStart, onBack }: { onStart: (c: CoverId, name: string) => void; onBack?: () => void }) {
  const [cover, setCover] = useState<CoverId>("contour");
  const [name, setName] = useState("");
  const year = new Date().getMonth() === 0 ? new Date().getFullYear() : new Date().getFullYear() + 1;
  return (
    <div className="pl">
      <TopBar onHome={onBack} />
      <main className="pl-main" style={{ maxWidth: 880, margin: "0 auto" }} id="main">
        <Arbor>Pick your book. It’s yours for the year: the cover locks when you begin.</Arbor>
        <div role="radiogroup" aria-label="Cover" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(118px, 1fr))", gap: 18 }}>
          {COVERS.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={cover === c.id} onClick={() => setCover(c.id)} style={{ all: "unset", cursor: "pointer", display: "flex", flexDirection: "column", gap: 8, alignItems: "center", padding: 8, borderRadius: 10, outline: cover === c.id ? "2px solid var(--amber)" : "none" }}>
              <Cover cover={c.id} year={year} width={104} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>{c.name}</span>
              <span style={{ fontSize: 11.5, color: "var(--text-3)" }}>{c.desc}</span>
            </button>
          ))}
        </div>
        <div className="pl-paper" style={{ maxWidth: 420 }}>
          <span className="pl-flabel">Your name, for the cover and title page</span>
          <Ink label="Your name" value={name} onChange={(v) => setName(v.replace(/\n/g, "").slice(0, 40))} placeholder="A first name is enough" />
        </div>
        <div className="pl-nav">
          {onBack && <button type="button" className="pl-btn pl-btn--ghost" onClick={onBack}>Your shelf</button>}
          <button type="button" className="pl-btn pl-btn--main" onClick={() => onStart(cover, name)}>Begin My {year}</button>
        </div>
        <p className="pl-hint">Everything you write stays on this device.</p>
      </main>
    </div>
  );
}

function Contents({ book, go, toShelf }: { book: Book; go: (s: Screen) => void; toShelf: () => void }) {
  const nc = nextChapter(book);
  return (
    <div className="pl-body">
      <aside className="pl-rail pl-noprint" />
      <main className="pl-main" id="main">
        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <Cover cover={book.cover} year={book.year} name={book.name} width={92} />
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <h1 className="serif" style={{ margin: 0, fontWeight: 400, fontSize: 34 }}>{book.title}</h1>
            <span style={{ fontSize: 13, color: "var(--text-2)" }}>Begun {longDate(book.begunAt)} · {chaptersWritten(book)} of 6 chapters · {timeLabel(book.timeMs)}</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {CHAPTERS.map((c) => {
            const dry = !!book.dry[c.id];
            const here = c.id === nc;
            return (
              <button key={c.id} type="button" onClick={() => go(`${c.id}.start`)} style={{ all: "unset", cursor: "pointer", display: "flex", gap: 16, alignItems: "baseline", padding: "14px 12px", borderRadius: 10, background: here ? "rgba(240,226,200,.07)" : undefined, borderBottom: "1px solid var(--line)" }}>
                <span className="serif" style={{ width: 30, color: "var(--amber)", fontSize: 18 }}>{c.num}</span>
                <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                  <span className="serif" style={{ fontSize: 20 }}>{c.title}</span>
                  <span style={{ fontSize: 12, color: "var(--text-3)" }}>{dry ? `Written · ink dried ${longDate(book.dry[c.id]!)}` : `About ${c.mins} minutes · pages ${c.pages[0]}–${c.pages[1]}`}</span>
                </span>
                <span style={{ fontSize: 13, color: dry ? "var(--amber)" : here ? "var(--text)" : "var(--text-3)" }}>{dry ? "✓" : here ? "Begin →" : ""}</span>
              </button>
            );
          })}
        </div>
        <div className="pl-nav">
          {nc ? <button type="button" className="pl-btn pl-btn--main" onClick={() => go(book.at && STEP_BY_ID[book.at]?.ch === nc ? book.at : `${nc}.start`)}>{book.at && STEP_BY_ID[book.at]?.ch === nc ? "Carry on where you left off" : `Begin Chapter ${CHAPTER_BY_ID[nc].num}`}</button>
            : <button type="button" className="pl-btn pl-btn--main" onClick={() => go("seal")}>Seal your book</button>}
          <button type="button" className="pl-btn pl-btn--ghost" onClick={toShelf}>Your shelf</button>
        </div>
        <p className="pl-hint">Do it in one sitting, or a chapter at a time. Your book is saved on this device as you write: come back to this page to carry on.</p>
      </main>
      <BookColumn book={book} page={2} photos={{}} />
    </div>
  );
}

function ChapterDone({ book, ch, go, photos }: { book: Book; ch: ChapterId; go: (s: Screen) => void; photos: Record<string, string> }) {
  const c = CHAPTER_BY_ID[ch];
  const nc = nextChapter(book);
  return (
    <div className="pl-body">
      <aside className="pl-rail pl-noprint" />
      <main className="pl-main" id="main" style={{ alignItems: "flex-start" }}>
        <span style={{ fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--amber)" }}>Chapter {c.num} written</span>
        <h1 className="serif" style={{ margin: 0, fontWeight: 400, fontSize: 40, lineHeight: 1.1 }}>{ch === "c2" ? "The year you’ve been living" : c.title}</h1>
        {ch === "c1" && <YearRing b={book} size={220} />}
        {ch === "c2" && <ConstellationMark />}
        {ch === "c5" && <Board size="small" />}
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: "var(--text-2)", maxWidth: 520 }}>
          The ink on pages {c.pages[0]} to {c.pages[1]} is dry. You can still cross a line out and write beside it, the way you would on paper.
        </p>
        <div className="pl-nav">
          {nc ? <button type="button" className="pl-btn pl-btn--main" onClick={() => go(`${nc}.start`)}>Next: Chapter {CHAPTER_BY_ID[nc].num}</button>
            : <button type="button" className="pl-btn pl-btn--main" onClick={() => go("seal")}>Seal your book</button>}
          <button type="button" className="pl-btn pl-btn--ghost" onClick={() => go("contents")}>Stop here for now</button>
        </div>
      </main>
      <BookColumn book={book} page={c.pages[1]} photos={photos} />
    </div>
  );
}

function Seal({ book, onSeal, go, photos }: { book: Book; onSeal: () => void; go: (s: Screen) => void; photos: Record<string, string> }) {
  const [p, setP] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const done = useRef(false);
  const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; if (!done.current) setP(0); };
  const hold = () => {
    if (timer.current) return;
    const t0 = Date.now();
    timer.current = setInterval(() => {
      const v = Math.min(1, (Date.now() - t0) / 1200);
      setP(v);
      if (v >= 1 && !done.current) { done.current = true; stop(); onSeal(); }
    }, 30);
  };
  const missing = CHAPTERS.filter((c) => !book.dry[c.id]);
  return (
    <div className="pl-body">
      <aside className="pl-rail pl-noprint" />
      <main className="pl-main" id="main" style={{ alignItems: "center", textAlign: "center" }}>
        <h1 className="serif" style={{ margin: 0, fontWeight: 400, fontSize: 40 }}>Seal {book.title}</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: "var(--text-2)", maxWidth: 460 }}>
          Sealing finishes the book. Every page dries, the wax goes on page 31, and your outputs are ready. You can still read it and cross lines out.
        </p>
        {missing.length > 0 && <p className="pl-hint">Chapter {missing.map((c) => c.num).join(", ")} {missing.length === 1 ? "isn’t" : "aren’t"} finished. You can seal anyway: the empty lines stay ruled.</p>}
        <button
          type="button"
          aria-label="Press and hold to seal your book, or press Enter"
          onPointerDown={hold}
          onPointerUp={stop}
          onPointerLeave={stop}
          onClick={(e) => { if (e.detail === 0 && !done.current) { done.current = true; onSeal(); } }}
          style={{ all: "unset", cursor: "pointer", width: 180, height: 180, borderRadius: "50%", display: "grid", placeItems: "center", touchAction: "none", userSelect: "none", background: `conic-gradient(#4f6e55 ${p * 360}deg, rgba(240,226,200,.1) 0)`, boxShadow: "inset 0 0 0 10px #231915" }}
        >
          <span className="serif" style={{ fontSize: 18, lineHeight: 1.3 }}>Press<br />and hold</span>
        </button>
        <span style={{ fontSize: 12, color: "var(--text-3)" }}>or press Enter</span>
        <button type="button" className="pl-btn pl-btn--ghost pl-btn--small" onClick={() => go("contents")}>Not yet</button>
      </main>
      <BookColumn book={book} page={31} photos={photos} />
    </div>
  );
}

function Ready({ book, go, photos }: { book: Book; go: (s: Screen) => void; photos: Record<string, string> }) {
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
  const outputs: { label: string; sub: string; act: () => void }[] = [
    { label: "Read and print your book", sub: "32 pages at A5, or save as a PDF", act: () => { track({ name: "planner_output", params: { output: "pdf" } }); window.open(`/year/book?b=${book.id}`, "_blank"); } },
    { label: "Print page 19 for the fridge", sub: "This year is for, and your three", act: () => { track({ name: "planner_output", params: { output: "page19" } }); window.open(`/year/book?b=${book.id}&page=19`, "_blank"); } },
    { label: "Share a card", sub: "The cover and how long it took. None of your words", act: share },
    { label: "Download your book file", sub: "Keep a copy, or open it on another device", act: async () => { download(await exportBook(book), `arbor-${book.year}-${book.id.slice(0, 8)}.arbor.json`); track({ name: "planner_output", params: { output: "book_file" } }); setMsg("Book file downloaded. Open it from your shelf on any device."); } },
  ];
  return (
    <div className="pl-body">
      <aside className="pl-rail pl-noprint" />
      <main className="pl-main" id="main">
        <div style={{ display: "flex", gap: 22, alignItems: "center", flexWrap: "wrap" }}>
          <Cover cover={book.cover} year={book.year} name={book.name} width={120} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--amber)" }}>{book.sealedAt ? "Your book is ready" : "Not sealed yet"}</span>
            <h1 className="serif" style={{ margin: 0, fontWeight: 400, fontSize: 40 }}>{book.title}</h1>
            <span style={{ fontSize: 13, color: "var(--text-2)" }}>{timeLabel(book.timeMs)} · {book.sittings} {book.sittings === 1 ? "sitting" : "sittings"} · {chaptersWritten(book)} chapters · 32 pages{book.sealedAt ? ` · sealed ${longDate(book.sealedAt)}` : ""}</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {outputs.map((o) => (
            <button key={o.label} type="button" onClick={o.act} style={{ all: "unset", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, padding: "14px 16px", borderRadius: 12, border: "1px solid var(--line)", background: "rgba(240,226,200,.04)" }}>
              <span style={{ display: "flex", flexDirection: "column", gap: 2 }}><span style={{ fontSize: 15, fontWeight: 500 }}>{o.label}</span><span style={{ fontSize: 12.5, color: "var(--text-3)" }}>{o.sub}</span></span>
              <span style={{ color: "var(--amber)" }}>→</span>
            </button>
          ))}
        </div>
        {msg && <p className="pl-hint" role="status">{msg}</p>}
        <Why>Open it again at each season check-in. Your calendar has the dates.</Why>
        <div className="pl-nav">
          <button type="button" className="pl-btn pl-btn--ghost" onClick={() => go("contents")}>Contents</button>
          <a className="pl-btn pl-btn--ghost" href="/year/write" onClick={(e) => { e.preventDefault(); window.location.href = "/year/write"; }}>Your shelf</a>
        </div>
      </main>
      <BookColumn book={book} page={1} photos={photos} />
    </div>
  );
}

/** This year's book, if they've made it: there's one for each year. */
function thisYears(books: Book[]): Book | undefined {
  const year = bookYear(new Date());
  return books.find((b) => b.year === year);
}

function Shelf({ books, onOpen, onNew, onChange }: { books: Book[]; onOpen: (b: Book) => void; onNew: () => void; onChange: (b: Book[]) => void }) {
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const mine = thisYears(books);
  const year = bookYear(new Date());
  return (
    <div className="pl">
      <TopBar />
      <main className="pl-main" style={{ maxWidth: 880, margin: "0 auto" }} id="main">
        <h1 className="serif" style={{ margin: 0, fontWeight: 400, fontSize: 38 }}>Your shelf</h1>
        <p className="pl-hint">Books kept on this device.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 28 }}>
          {books.map((b) => (
            <div key={b.id} style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }}>
              <button type="button" onClick={() => onOpen(b)} style={{ all: "unset", cursor: "pointer" }} aria-label={`Open ${b.title}${b.name ? `, ${b.name}` : ""}`}>
                <Cover cover={b.cover} year={b.year} name={b.name} width={120} />
              </button>
              <span style={{ fontSize: 12.5, color: "var(--text-2)" }}>{b.sealedAt ? `Sealed ${longDate(b.sealedAt)}` : `${chaptersWritten(b)} of 6 chapters`}</span>
              {confirm === b.id ? (
                <span style={{ display: "flex", gap: 10, fontSize: 12 }}>
                  <button type="button" className="pl-link pl-link--light" onClick={async () => { await deleteBook(b); onChange(books.filter((x) => x.id !== b.id)); setConfirm(null); }}>Delete for good</button>
                  <button type="button" className="pl-link" style={{ color: "var(--text-3)" }} onClick={() => setConfirm(null)}>Keep it</button>
                </span>
              ) : (
                <button type="button" className="pl-link" style={{ color: "var(--text-3)", fontWeight: 400, fontSize: 12 }} onClick={() => setConfirm(b.id)}>Delete</button>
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
          Open a book file
          <input type="file" accept=".json,application/json" className="pl-sr" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const peek = JSON.parse(await f.text());
              const incoming = peek?.book;
              const same = books.find((x) => x.year === incoming?.year && x.id !== incoming?.id);
              if (same) { setErr(`You already have ${same.title}. There’s one book for each year.`); return; }
              const b = await importBook(f); onChange([b, ...books.filter((x) => x.id !== b.id)]); setErr(""); }
            catch { setErr("That file isn’t an Arbor book."); }
          }} />
        </label>
        {err && <p className="pl-hint" role="alert">{err}</p>}
        <p className="pl-hint">Clearing your browser’s data clears your shelf too. Download a book file from a finished book to keep a copy.</p>
      </main>
    </div>
  );
}
