"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { canSeal, longDate, type Book, type ChapterId } from "@/lib/planner/book";
import { track } from "@/lib/planner/analytics";
import { chosenConstellation } from "@/lib/planner/constellations";
import { CHAPTERS, CHAPTER_BY_ID, type Chapter } from "@/lib/planner/content";
import { FIRST_PAGE, LAST_PAGE, PLACES, carryOn, chapterOfPage, emptyOn, lastToWrite, markPage, pageFrom, placeAfter, placeAt, withMark } from "@/lib/planner/places";
import { BoardInside, BookBlock } from "./Cover";
import { endsOf, useAcross } from "./book/across";
import { BookPage } from "./book/Pages";
import { STARS_MS } from "./book/Sky";
import { PageCtx, type PageView } from "./book/Spot";
import { Slip } from "./Fill";
import { spareCopy } from "./SaveList";
import { keepFile, useBook } from "./ui";

const PAGE_W = 559;

/** Something on the board or the map is being moved or worked on, so its keys and drags aren't for turning the page. */
const onBoard = (at: EventTarget | null) => !!(at as Element | null)?.closest?.("[data-piece],[data-boardtool],[data-mapwrite]");
/** Close up on a phone, a piece only moves once it's been picked up, so a drag over any other is for the book. */
const isHeld = (at: EventTarget) => !!(at as Element).closest("[data-piece][data-on],[data-boardtool],[data-mapwrite]");

/** A page of the book, scaled to whatever it's put in. */
function FitPage({ children }: { children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = el.current!;
    const fit = () => box.style.setProperty("--s", String(box.clientWidth / PAGE_W));
    fit();
    const o = new ResizeObserver(fit);
    o.observe(box);
    return () => o.disconnect();
  }, []);
  return <div ref={el} className="pl-fit"><div>{children}</div></div>;
}

/** What the chapter is called in the book, where it's their own voice: "The year behind me". */
const inBook = (c: Chapter) => c.part.split(" · ")[1];

/** A printed box, ticked by hand once the thing beside it is done. */
export const Box = ({ done, fresh }: { done: boolean; fresh?: boolean }) => (
  <svg className="pl-box" viewBox="0 0 24 24" aria-hidden="true" data-fresh={fresh || undefined}>
    <rect x="2.5" y="4.5" width="17" height="17" rx="1.5" />
    {done && <path d="M6 12.6c1.9 1.5 3 3 4.1 5.2C12.7 11.9 16.4 6.6 22 2.6" pathLength={1} />}
  </svg>
);

/** The contents page, which is also how they get around: tap any part to turn to it. */
function ContentsPage({ book, go, fresh }: { book: Book; go?: (id: string) => void; fresh?: ChapterId }) {
  const next = CHAPTERS.findIndex((c) => !book.dry[c.id]);
  const begun = carryOn(book);
  return (
    <div className="pl-sheet pl-index">
      <h1 className="serif">Contents</h1>
      <div className="pl-rows">
        <ol>
          {CHAPTERS.map((c, i) => {
            const dry = book.dry[c.id];
            const mins = `about ${c.mins} minutes`;
            return (
              <li key={c.id} aria-current={i === next ? "step" : undefined}>
                <button type="button" onClick={() => go?.(`p${i === next && begun ? begun : c.pages[0]}`)}>
                  <Box done={!!dry} fresh={fresh === c.id} />
                  <span>
                    <b>{inBook(c)}</b>
                    <small>{dry ? `Written ${longDate(dry)}` : i !== next ? `A${mins.slice(1)}` : begun ? "Carry on where you left off" : `Start here, ${mins}`}</small>
                  </span>
                  <i aria-label={`page ${c.pages[0]}`}>{c.pages[0]}</i>
                </button>
              </li>
            );
          })}
          <li aria-current={canSeal(book) ? "step" : undefined}>
            <button type="button" onClick={() => go?.(book.sealedAt ? "ready" : `p${LAST_PAGE}`)}>
              <Box done={!!book.sealedAt} />
              <span>
                <b>{book.sealedAt ? "Sealed" : "Seal the book"}</b>
                <small>{book.sealedAt ? `${longDate(book.sealedAt)}. What to do with it` : next >= 0 ? "Once every part is written" : "Every part is written"}</small>
              </span>
              <i aria-label={`page ${LAST_PAGE}`}>{LAST_PAGE}</i>
            </button>
          </li>
        </ol>
      </div>
    </div>
  );
}

/** Inside the front cover: whose book it is. */
export const InsideCover = ({ book }: { book: Book }) => (
  <BoardInside cover={book.cover}>
    <div className="pl-plate">
      {book.name && <><span>This book belongs to</span><b>{book.name}</b></>}
      <span>Begun {longDate(book.begunAt)}</span>
    </div>
  </BoardInside>
);

// ---------- which pages are showing

/** The open book: at its contents, or at a page ("p6"). */
export const isSpread = (screen: string) => screen === "contents" || !!pageFrom(screen);

/** The map is drawn across pages 18 and 19, and the board across 24 and 25, so a phone has both of each too, close up, to drag between (book/across.ts). */
const isAcross = (n?: number) => !!n && [18, 19, 24, 25].includes(n);
/** The paths run across 32 and 33, back and forth. On a phone the first of them holds both. */
const PATHS = [32, 33];
const onPhone = (n: number) => (PATHS.includes(n) ? PATHS[0] : n);

/** An even page is on the left, as in any book. A phone has room for the one they're on. */
const pagesShown = (n: number, wide: boolean): number[] => (wide || isAcross(n) ? [n - (n % 2), n - (n % 2) + 1] : [onPhone(n)]);
/** The pages whose places are showing. */
const placesShown = (n: number, wide: boolean): number[] => (!wide && PATHS.includes(n) ? PATHS : pagesShown(n, wide));

/** How far through the book a screen is, so its pages turn the right way. The same number is the same two pages. */
export const spreadAt = (screen: string, wide: boolean) => { const n = pageFrom(screen); return n ? pagesShown(n, wide)[0] : 1; };

const after = (screen: string, wide: boolean) => { const n = pageFrom(screen); const x = n ? placesShown(n, wide).at(-1)! + 1 : FIRST_PAGE; return x > LAST_PAGE ? undefined : `p${x}`; };
const before = (screen: string, wide: boolean) => { const n = pageFrom(screen); if (!n) return undefined; const x = pagesShown(n, wide)[0] - 1; return x < FIRST_PAGE ? "contents" : `p${x}`; };

// ---------- what sticks out of the book

/** The divider at the front of the book. Behind the pages, so only its top shows. */
export const tabLabel = (screen: string) => (pageFrom(screen) ? "Contents" : "Your shelf");

/** A page's bottom corner, turned up ready to be lifted. */
const Curl = () => <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M48 0V48H0Z" /><path d="M48 0C41 9 25 13 13 13C13 25 9 41 0 48Z" /></svg>;

const Corner = ({ side, onClick }: { side: "back" | "on"; onClick: () => void }) => (
  <button type="button" className="pl-corner" data-side={side} onClick={onClick}><Curl /><span>{side === "on" ? "Next page" : "Previous page"}</span></button>
);

/**
 * The two pages. Without a left page it's the inside of the cover.
 *
 * Their ribbon is stuck in one page, the last they've filled in: its end shows at the top of that page, and everywhere else its top
 * sticks out of the book, on the side that page is. `top` leaves that out of a page that would show it twice in a turn.
 *
 * On the move, a phone only has the page that's in sight, so one of two pages it can drag between is on its own.
 */
export function spreadOf(screen: string, { book, photos, wide, go, fresh, view, moving, top }: { book: Book; photos: Record<string, string>; wide: boolean; go?: (id: string) => void; fresh?: ChapterId; view?: PageView; moving?: boolean; top?: { left?: boolean; right?: boolean } }): { left?: ReactNode; right: ReactNode } {
  const n = pageFrom(screen);
  const mark = wide ? markPage(book) : onPhone(markPage(book));
  const across = !wide && isAcross(n);
  const both = wide || (across && !moving);
  const leaf = (x: number, side: "left" | "right", inside: ReactNode) => {
    const here = mark === x;
    const shows = here || (top?.[side] !== false && (!both || (side === "left" ? mark < x : mark > x)));
    return (
      <div className="pl-leaf">
        {inside}
        {shows && (here || !go
          ? <span className="pl-mark" data-side={side} data-here={here || undefined} {...(here && go ? { role: "img", "aria-label": "Your bookmark" } : {})}><i /></span>
          : <button type="button" className="pl-mark" data-side={side} aria-label={`Go to your bookmark, page ${mark}`} onClick={() => go(`p${mark}`)}><i /></button>)}
        {moving && (across ? x % 2 === 1 : side === "right") && after(screen, wide) && <span className="pl-corner" data-side="on"><Curl /></span>}
        {moving && (across ? x % 2 === 0 : side === "left" || !wide) && before(screen, wide) && <span className="pl-corner" data-side="back"><Curl /></span>}
      </div>
    );
  };
  if (!n) return { right: leaf(1, "right", <ContentsPage book={book} go={go} fresh={fresh} />) };
  // The contents is where page 2 would be, so opposite page 3 is the title page.
  const fit = wide || across;
  const page = (x: number, side: "left" | "right") => leaf(x, side, <PageCtx.Provider value={{ ...view, live: true, narrow: !fit, across }}>{fit ? <FitPage><BookPage b={book} n={x === 2 ? 1 : x} photos={photos} /></FitPage> : <div className="pl-longpage"><BookPage b={book} n={x} photos={photos} /></div>}</PageCtx.Provider>);
  const [l, r] = pagesShown(n, wide);
  if (across && moving) return { right: page(n, n === l ? "left" : "right") };
  return both ? { left: page(l, "left"), right: page(r, "right") } : { right: page(l, "right") };
}

function toRing(behavior: ScrollBehavior) {
  const ring = document.querySelector(".pl-frontring");
  if (ring) window.scrollTo({ top: window.scrollY + ring.getBoundingClientRect().top - 84, behavior });
}

/** Part I or II is finished. What it ends with draws itself first, and then this says where next. */
function PartDone({ ch, wide, onStay, onNext }: { ch: "c1" | "c2"; wide: boolean; onStay: () => void; onNext: () => void }) {
  const wait = ch === "c1" ? 2900 : 2000;
  const [up, setUp] = useState(false);
  const main = useRef<HTMLButtonElement>(null);
  // The first thing there is to lose, so the first time they're offered a copy of it.
  const { book } = useBook();
  const [kept, setKept] = useState(false);
  const keep = async () => { if ((await keepFile(await spareCopy(book))) !== "kept") return; setKept(true); track({ name: "planner_output", params: { output: "book_file" } }); };
  useEffect(() => {
    if (!wide) toRing("instant");
    const t = setTimeout(() => setUp(true), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : wait);
    return () => clearTimeout(t);
  }, [wide, wait]);
  useEffect(() => {
    if (!up) return;
    main.current?.focus({ preventScroll: true });
    // The slip comes up over the page on a phone, so the ring moves clear of it.
    if (!wide) toRing(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");
  }, [up, wide]);
  if (!up) return null;
  return (
    <div className="pl-slip pl-partdone" role="dialog" aria-label={`Part ${CHAPTER_BY_ID[ch].num} is written`} data-part={ch} data-side={!wide ? "foot" : ch === "c1" ? "left" : "right"} onKeyDown={(e) => { if (e.key === "Escape") onStay(); }}>
      <div className="pl-slipfor">That’s Part {CHAPTER_BY_ID[ch].num}, written.</div>
      {ch === "c1" && <p className="pl-slipnote">It’s only in this browser, and some clear a site you haven’t opened for a week. A copy means you can carry on from here.</p>}
      <div className="pl-slipfoot">
        {ch === "c1" ? <button type="button" className="pl-link" onClick={keep}>{kept ? "Copy saved" : "Save a copy"}</button> : <button type="button" className="pl-link" onClick={onStay}>Stay here</button>}
        <button type="button" ref={main} className="pl-btn" onClick={onNext}>{ch === "c1" ? "Start Part II" : wide ? "Start Part III" : "Read about it"}</button>
      </div>
    </div>
  );
}

/** Their book, open on the table. BookMove opens it and turns its pages. */
export function OpenBook({ screen, book, photos, wide, go, toShelf, moving, fresh, drawn, onDrawn, onFinish, onSeal }: {
  screen: string; book: Book; photos: Record<string, string>; wide: boolean; go: (id: string) => void; toShelf: () => void; moving?: "open" | "turn"; fresh?: ChapterId; drawn?: "c1" | "c2"; onDrawn: () => void; onFinish: (ch: ChapterId) => void; onSeal: () => void;
}) {
  const { update } = useBook();
  const n = pageFrom(screen);
  // The place they're writing in. It can be on the next page while that page is still turning.
  const [on, setOn] = useState<string>();
  // The seal comes down on the page as they let go, and closing the book is next.
  const [stamped, setStamped] = useState(false);
  const shown = n ? placesShown(n, wide) : [];
  // The night sky can be tapped to finish Part II, which on a phone is on the page after it.
  const place = placeAt(on, shown.includes(16) ? [16, 17] : shown, book);
  const next = place && placeAfter(book, place);
  // Part II is finished: their stars come out, and then it asks which figure they were.
  const joined = !!chosenConstellation(book);
  const asks = drawn === "c2" && !joined && !place;
  useEffect(() => {
    if (!asks) return;
    const t = setTimeout(() => setOn("finish.c2"), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : STARS_MS);
    return () => clearTimeout(t);
  }, [asks]);
  const turn = (to?: string) => { if (to) { setOn(undefined); go(to); } };
  const close = () => {
    setOn(undefined);
    document.querySelector<HTMLElement>(`[data-spot="${on?.replace(/^born\./, "held.")}"] > button, .pl-card[data-spot="${on}"]`)?.focus({ preventScroll: true });
  };
  const { left, right } = spreadOf(screen, { book, photos, wide, go: turn, fresh, view: { on: place?.k, next: emptyOn(book, shown)?.k, pick: setOn, close: () => turn("ready"),
    seal: () => { setStamped(true); onSeal(); requestAnimationFrame(() => document.querySelector<HTMLElement>(".pl-onpage")?.focus({ preventScroll: true })); } } });
  // The seal is on the page, not on a slip.
  const toSeal = () => { setOn(undefined); if (!shown.includes(LAST_PAGE)) go(`p${LAST_PAGE}`); else document.querySelector<HTMLElement>(".pl-press")?.focus({ preventScroll: true }); };

  const across = !wide && isAcross(n);
  const pan = useAcross(!across ? undefined : n! % 2 ? "right" : "left");

  const keys = useRef<(e: KeyboardEvent) => void>(null);
  useEffect(() => {
    keys.current = (e) => {
      if (place || moving || e.metaKey || e.ctrlKey || e.altKey || onBoard(e.target)) return;
      if (e.key === "ArrowRight") turn(after(screen, wide));
      if (e.key === "ArrowLeft") turn(before(screen, wide));
    };
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => keys.current?.(e);
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  // A swipe turns the page too.
  const touch = useRef<{ x: number; y: number; ends?: { back: boolean; on: boolean } } | null>(null);
  const lift = (x: number, y: number) => {
    const from = touch.current;
    touch.current = null;
    if (!from || place || moving || Math.abs(x - from.x) < 60 || Math.abs(y - from.y) > Math.abs(x - from.x) / 2) return;
    // Close up on two pages, a drag moves over them, and only turns the page from the book's edge.
    if (from.ends && !(x < from.x ? from.ends.on : from.ends.back)) return;
    turn(x < from.x ? after(screen, wide) : before(screen, wide));
  };

  return (
    <main
      {...pan} className="pl-spread" id="main" data-moving={moving} data-writing={place ? true : undefined} data-stamped={stamped || undefined}
      onClick={(e) => { if ((place || drawn === "c1") && !(e.target as HTMLElement).closest(".pl-slip, .pl-spot, .pl-card")) { setOn(undefined); if (!place) onDrawn(); } }}
      onTouchStart={(e) => { touch.current = e.touches.length === 1 && !(e.target as HTMLElement).closest(".pl-slip") && !(across ? isHeld(e.target) : onBoard(e.target)) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, ends: endsOf(e.target) } : null; }}
      onTouchEnd={(e) => lift(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}
    >
      <div className="pl-held">
        <BookBlock cover={book.cover} />
        <div className="pl-heldcover">{left ? <BoardInside cover={book.cover} /> : <InsideCover book={book} />}</div>
        <button type="button" className="pl-tab" onClick={() => (n ? turn("contents") : toShelf())}>{tabLabel(screen)}</button>
        {left && <div className="pl-heldleft">{left}</div>}
        <div className="pl-heldright">{right}</div>
        {before(screen, wide) && <Corner side="back" onClick={() => turn(before(screen, wide))} />}
        {after(screen, wide) && <Corner side="on" onClick={() => turn(after(screen, wide))} />}
        {drawn && !place && (drawn === "c1" || joined) && <PartDone key={drawn} ch={drawn} wide={wide} onStay={onDrawn} onNext={() => turn(drawn === "c1" ? "p11" : wide ? "p18" : "p17")} />}
        {place && !moving && (
          <Slip place={place} wide={wide} acts={{
            // The board opens with their four on it. They see that before they start on the first.
            next: place?.k === "four" ? { label: "On to my board", go: () => { setOn(undefined); go("p24"); } } : next?.k === "three" ? { label: "On to my three", go: () => { setOn(next.k); if (!shown.includes(next.page)) go(`p${next.page}`); } } : next?.k === "seal" ? { label: "Seal the book", go: toSeal } : next && { label: next.k.startsWith("finish.") ? next.label.charAt(0).toUpperCase() + next.label.slice(1) : `Next: ${next.name?.(book) || next.label}`, go: () => { if (next.last) update((b) => withMark(b, lastToWrite(chapterOfPage(next.page)!))); setOn(next.k); if (!shown.includes(next.page)) go(`p${next.page}`); } },
            to: (k) => { const p = PLACES.find((x) => x.k === k)!; setOn(k); if (!shown.includes(p.page)) go(`p${p.page}`); },
            finish: (ch) => { onFinish(ch); if (ch === "c1" || ch === "c2") setOn(undefined); }, close,
            toWriting: () => turn(`p${carryOn(book) ?? CHAPTERS.find((c) => !book.dry[c.id])?.pages[0] ?? LAST_PAGE}`), toContents: () => turn("contents"), toSeal,
          }} />
        )}
      </div>
    </main>
  );
}
