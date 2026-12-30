import { Fragment, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { canSeal, current, isDry, list, longDate, rows, str, type Book, type ChapterId } from "@/lib/planner/book";
import { AREAS5, ASKS, CHAPTERS, DAYS, FELT, LITTLE_PARTS, LIVING_Q, NOW, VALUE_ROWS, SCENE, THEN, WEEKDAY, type SceneId, type ThenId } from "@/lib/planner/content";
import { firstTime, habitSays, noticedBefore, areaOf, cameBefore, knownBefore, MONTH_NAMES, MONTH_SHORT, capital, dateTitle, goals, ordinaryWeek, type InWeek, heldDays, heldIn, leaving, listedBefore, livedBefore, moreOf, months, pastYear,
  remembered, saidAsDone, startsIn, stopPath, stops, things, values, theyHappen, roomForThem } from "@/lib/planner/derive";
import { waits } from "@/lib/planner/places";
import { HUE, four, fourLike, tileSize } from "@/lib/planner/board";
import { BoardCanvas, TILE } from "./Board";
import { seasonMonths } from "@/lib/planner/dates";
import { countryOf, printed, type Printed } from "@/lib/planner/holidays";
import { BUBBLE, LEAVE, STOP, MONTH, TICKED, beside, bubbled, clip, cut, linesOf, monthWide, sized, spaceIn, type Space } from "@/lib/planner/room";
import { pictured } from "@/lib/planner/map";
import { YearRing } from "../YearRing";
import { Band } from "./Band";
import { MonthDays, NameRing, weeksIn } from "./Calendar";
import { PageCtx, Spot, LaterSpot } from "./Spot";
import { chosenConstellation } from "@/lib/planner/constellations";
import { LAST_PAGE } from "@/lib/planner/places";
import { NightSky } from "./Sky";
import { LifeMap } from "./LifeMap";
import { wet } from "@/lib/planner/map";

// The 38 pages of "My 2027" (docs/arbor-year.md §6.1), drawn from the book
// object. A page is 559 × 794: exactly A5 at 96dpi, so the same markup is the
// screen preview, the reader and the printed PDF. Empty answers print as
// ruled lines, so an unfinished page still looks like a notebook.

export const PAGE_COUNT = LAST_PAGE + 1;
const W = 559;
const H = 794;
const SERIF = "var(--font-newsreader), Newsreader, Georgia, serif";
const SANS = "var(--font-poppins), Poppins, system-ui, sans-serif";

const tag: CSSProperties = { fontFamily: SANS, fontSize: 12, color: "#7a6850" };

/** Ruled lines that stay under the writing, as they do on paper. Longer writing gets smaller to fit (lib/planner/room.ts): `w` is how wide the lines are. */
function Lines({ n = 1, w = 347, text = "", size = 17, line = 26, children }: { n?: number; w?: number; text?: string; size?: number; line?: number; children?: ReactNode }) {
  const { narrow } = useContext(PageCtx);
  const h = n * line;
  const space = { w, n, size, line };
  const [font, gap] = narrow ? [size, line] : sized(text, space);
  return (
    <div style={{ minHeight: h, maxHeight: narrow ? undefined : h, overflow: "hidden", backgroundImage: gap === line ? `linear-gradient(180deg,transparent ${line - 1.25}px,rgba(60,45,30,.26) ${line - 1.25}px)` : "none", backgroundSize: `100% ${line}px`, backgroundPosition: `0 ${-Math.round(line * 0.12)}px`, fontSize: font, lineHeight: `${gap}px`, fontStyle: "italic", overflowWrap: "anywhere", whiteSpace: "pre-line" }}>
      {children ?? (narrow ? text : clip(text, space))}
    </div>
  );
}

/** The top of a page they fill in: what it's for, and what to write, in as few words as it takes. */
function Head({ title, children, style }: { title: string; children?: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, ...style }}>
      <div style={{ fontSize: 25, lineHeight: 1.2 }}>{title}</div>
      {children && <div style={{ fontSize: 15.5, lineHeight: 1.35, color: "#5b4a36" }}>{children}</div>}
    </div>
  );
}
const ask: CSSProperties = { fontSize: 14.5, lineHeight: 1.3, color: "#6b5a43" };

/** `opens` is the part this page opens, and its title: a band across the top, in place of the running head. */
function Page({ b, n, part, opens, only, children, gap = 14, pad = "44px 56px 40px 60px", noHead, style }: { b: Book; n: number; part?: string; opens?: [ChapterId, string]; only?: "title" | "picture"; children: ReactNode; gap?: number; pad?: string; noHead?: boolean; style?: CSSProperties }) {
  const { narrow } = useContext(PageCtx);
  const [, right, bottom, left] = (narrow ? "26px 20px 20px 20px" : pad).split(" ");
  return (
    <div className="pl-printpage" style={{ width: narrow ? "100%" : W, height: narrow ? "auto" : H, minHeight: narrow ? "100%" : undefined, padding: opens ? `0 ${right} ${bottom} ${left}` : narrow ? "26px 20px 20px" : pad, background: "#f6efe0", color: "#1f1a14", fontFamily: SERIF, display: "flex", flexDirection: "column", gap, overflow: "hidden", position: "relative", ...style }}>
      {opens && <Band ch={opens[0]} title={opens[1]} narrow={narrow} only={only} style={{ margin: `0 -${right} ${gap < 10 ? 2 : 8}px -${left}`, padding: `0 ${right} 0 ${left}` }} />}
      {!noHead && part && (
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: SANS, fontSize: 12, color: "#5b4a36" }}>
          <span>{part}</span>
          <span>{b.name}</span>
        </div>
      )}
      {children}
      {/* On the outer edge, where a thumb finds it: left pages are even. They carry the book’s title too, once for the pair, unless the page says it already. */}
      <div style={{ marginTop: "auto", alignSelf: "stretch", padding: narrow ? "10px 26px 0" : 0, textAlign: n % 2 ? "right" : "left", fontFamily: SANS, fontSize: 12, color: "#5b4a36" }}>{n || ""}{n > 0 && n % 2 === 0 && n < 36 && <span style={{ marginLeft: 14 }}>{b.title}</span>}</div>
    </div>
  );
}

/** The foot of a part's last page: where they finish it, and its ink dries. */
function Written({ b, ch, line, top = "auto", children }: { b: Book; ch: ChapterId; line?: string; top?: number | "auto"; children?: ReactNode }) {
  const d = b.dry[ch];
  const c = CHAPTERS.find((x) => x.id === ch)!;
  return (
    <Spot k={`finish.${ch}`} label={d ? `Part ${c.num} is written` : `Finish Part ${c.num}`} style={{ display: "flex", gap: 14, alignItems: "center", borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 9, marginTop: top }}>
      {children ?? <svg viewBox="0 0 24 24" width={30} height={30} aria-hidden="true" fill="none"><rect x="2.5" y="4.5" width="17" height="17" rx="1.5" stroke="rgba(60,45,30,.55)" strokeWidth="1.2" />{d && <path d="M6 12.6c1.9 1.5 3 3 4.1 5.2C12.7 11.9 16.4 6.6 22 2.6" stroke="#8a4f1c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}</svg>}
      <div>
        <div style={{ fontSize: 17, lineHeight: 1.3 }}>{d ? `Part ${c.num}, written` : `Part ${c.num} is finished`}</div>
        <div style={ask}>{d ? line ?? `The ink dried on ${longDate(d)}.` : "Tick this, and the ink dries."}</div>
      </div>
    </Spot>
  );
}

function Opener({ b, n, ch, title, big, children }: { b: Book; n: number; ch: ChapterId; title: string; big: ReactNode; children?: ReactNode }) {
  return (
    <Page b={b} n={n} opens={[ch, title]} gap={16} pad="0 60px 40px 64px">
      {big}
      {children}
    </Page>
  );
}

const pastLabel = (b: Book) => String(pastYear(b));

// ---------------------------------------------------------------- the pages

function P1({ b }: { b: Book }) {
  return (
    <Page b={b} n={1} noHead pad="40px 56px 40px 60px" style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <div style={{ margin: "auto", display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
        <div style={{ fontSize: 17, color: "#7a6850" }}>Arbor Planner</div>
        <div style={{ fontSize: 30, fontStyle: "italic" }}>My</div>
        <div style={{ fontSize: 72, lineHeight: 1 }}>{b.year}</div>
        <div style={{ width: 52, height: 1, background: "#8a4f1c", margin: "16px 0" }} />
        <div style={{ fontSize: 20 }}>{b.name || " "}</div>
      </div>
    </Page>
  );
}

function P2({ b }: { b: Book }) {
  const what = [
    "My months · what I’ll remember · who mattered · what I’m proud of · how I’ve been living · the hard parts · what I learned",
    "Right now, I am · what I value · how I see myself · how others see me · what I’d want said about me",
    "Everything I hope for, across my whole life",
    `My life in ${b.year + 4} · my perfect normal day · a letter from my future self`,
    "The four things I value most · my board",
    `What it already holds · the three that happen · the habit I’m leaving in ${b.year - 1}`,
    "Back from December · an ordinary week · when it gets hard",
  ];
  return (
    <Page b={b} n={2} noHead gap={9} pad="56px 56px 40px 60px">
      <div style={{ fontSize: 32 }}>Contents</div>
      {CHAPTERS.map((c, i) => (
        <div key={c.id} style={{ display: "flex", gap: 14, alignItems: "baseline", borderBottom: "1px solid rgba(60,45,30,.15)", paddingBottom: 8 }}>
          <span style={{ width: 30, color: "#8a4f1c", fontSize: 17 }}>{c.num}</span>
          <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
            <span style={{ fontSize: 18 }}>{c.part.split(" · ")[1]}</span>
            <span style={{ fontSize: 13, fontStyle: "italic", color: "#5b4a36" }}>{what[i]}</span>
          </span>
          <span style={{ fontSize: 17 }}>{c.pages[0]}</span>
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15 }}><span>Sealed</span><span>{LAST_PAGE}</span></div>
      <div style={{ ...tag, marginTop: 8 }}>Begun {longDate(b.begunAt)}{b.sealedAt ? ` · sealed ${longDate(b.sealedAt)}` : ""}</div>
    </Page>
  );
}

function Photo({ url, h }: { url?: string; h: number }) {
  return <div style={{ height: h, width: h * 1.25, flex: "none", borderRadius: 2, background: url ? `#d8ccb4 url(${url}) center/cover` : "repeating-linear-gradient(45deg,rgba(60,45,30,.06) 0 6px,transparent 6px 12px)", border: "1px solid rgba(60,45,30,.15)" }} />;
}

const Dot = () => <span aria-hidden="true" style={{ display: "inline-block", width: 4, height: 4, borderRadius: "50%", background: "#a4672f", verticalAlign: "middle" }} />;

/** A list, one thing to a line. When there are more than the lines will hold, they run on with a dot between. */
function ThingLines({ all, space }: { all: string[]; space: Space }) {
  const { narrow } = useContext(PageCtx);
  const { w } = space;
  const ruled = narrow ? { n: 3 } : space;
  if (all.length < 2) return <Lines {...ruled} w={w} text={all[0]} />;
  // The smallest that still sits on the lines.
  const list = narrow || linesOf(all.join("\n"), w - 12, (space.line ?? 26) < 26 ? 13 : 14.5) <= (space.n ?? 1);
  if (!list) { const shown = clip(all.join(" · "), space).split(" · "); return <Lines {...ruled} w={w} text={shown.join(" · ")}>{shown.map((x, j) => <Fragment key={j}>{j > 0 && <>{" "}<Dot />{" "}</>}{x}</Fragment>)}</Lines>; }
  return <Lines {...ruled} w={w - 12} text={all.join("\n")}>{all.map((x, j) => <div key={j} style={{ paddingLeft: 12 }}><span style={{ display: "inline-block", width: 12, marginLeft: -12 }}><Dot /></span>{x}</div>)}</Lines>;
}

function MonthLines({ b, i, w, narrow }: { b: Book; i: number; w: number; narrow?: boolean }) {
  const m = months(b)[i];
  const path = `c1.months.${i}.text`;
  if (b.crossings[path]) return <Put b={b} path={path} {...(narrow && { n: 3, size: 17, line: 26 })} w={w} />;
  const all = [...(m.quiet ? ["A quiet month"] : []), ...things(m.text)];
  return <ThingLines all={all} space={{ ...MONTH, w }} />;
}

function Months({ b, n, from, photos }: { b: Book; n: number; from: number; photos: Record<string, string> }) {
  const { narrow } = useContext(PageCtx);
  const ms = months(b);
  return (
    <Page b={b} n={n} part="Part I · The year behind me" gap={8}>
      <Head title={from === 0 ? "My year, month by month" : "And the rest of it"}>{from === 0 ? "Can’t remember a month? Look back at its photos and calendar." : "The big days, and the ordinary ones worth keeping."}</Head>
      {ms.slice(from, from + 6).map((m, i) => (
        <Spot key={i} k={`month.${from + i}`} label={MONTH_NAMES[from + i]} style={{ display: "flex", gap: 12, borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 7, minHeight: 90 }}>
          <div style={{ width: 84, flex: "none", fontSize: 17, lineHeight: narrow ? "26px" : "21px" }}>{MONTH_NAMES[from + i]}{narrow && m.photo && <div style={{ padding: "4px 0 8px" }}><Photo url={photos[m.photo]} h={67} /></div>}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <MonthLines b={b} i={from + i} w={monthWide(m.photo)} narrow={narrow} />
          </div>
          {!narrow && m.photo && <Photo url={photos[m.photo]} h={76} />}
        </Spot>
      ))}
    </Page>
  );
}

function P6({ b }: { b: Book }) {
  const r = remembered(b);
  return (
    <Page b={b} n={6} part="Part I · The year behind me" gap={10}>
      <Head title="What I’ll remember">Three moments I’ll still have in ten years.</Head>
      {[0, 1, 2].map((i) => (
        <Spot key={i} k={`remember.${i}`} label={`${["First", "Second", "Third"][i]} moment`} style={{ display: "flex", gap: 12, borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 6 }}>
          <span style={{ width: 34, flex: "none", fontSize: 17, lineHeight: "26px", color: "#8a4f1c" }}>{r[i]?.month != null ? MONTH_SHORT[r[i].month!] : i + 1}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Put b={b} path={`c1.remember.${i}.text`} />
            <div style={{ ...ask, marginTop: 3 }}>It mattered because</div>
            <Put b={b} path={`c1.remember.${i}.why`} />
          </div>
        </Spot>
      ))}
      <Head title="Who mattered" style={{ marginTop: 8 }}>Who made the year better, and who made it harder.</Head>
      <div>
        <div style={{ ...ask, display: "flex", gap: 14, marginBottom: -7 }}><span style={{ flex: "0 0 30%" }}>Name</span><span>How</span></div>
        {[0, 1, 2, 3, 4].map((i) => (
          <Spot key={i} k={`people.${i}`} label={`${["First", "Second", "Third", "Fourth", "Fifth"][i]} person`} style={{ display: "flex", gap: 14, alignItems: "flex-end", minHeight: 31 }}>
            <div style={{ flex: "0 0 30%", minWidth: 0 }}><Put b={b} path={`c1.people.${i}.name`} /></div>
            <div style={{ flex: 1, minWidth: 0 }}><Put b={b} path={`c1.people.${i}.line`} /></div>
          </Spot>
        ))}
      </div>
    </Page>
  );
}

function P7({ b }: { b: Book }) {
  // Books from before 23 December have what each one took.
  return (
    <Page b={b} n={7} part="Part I · The year behind me" gap={14}>
      <Head title="What I’m proud of">Things I did in {pastLabel(b)}, not things that happened to me. Big or small.</Head>
      {[0, 1, 2].map((i) => (
        <Spot key={i} k={`proud.${i}`} label={`${["First", "Second", "Third"][i]} thing I’m proud of`} style={{ borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 7 }}>
          <div style={ask}>I’m proud that I</div>
          <Put b={b} path={`c1.proud.${i}.did`} />
          {current(b, `c1.proud.${i}.took`) && <><div style={{ ...ask, marginTop: 5 }}>It took</div><Put b={b} path={`c1.proud.${i}.took`} /></>}
        </Spot>
      ))}
      <Spot k="proudSays" label="What these show me about myself" style={{ borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 9 }}>
        <div style={{ fontSize: 19, marginBottom: 2 }}>What these show me about myself</div>
        <PutThings b={b} path="c1.proudSays" />
      </Spot>
    </Page>
  );
}

/** Their writing in its space, with anything crossed out before it, struck through. */
function Put({ b, path, ...over }: { b: Book; path: string } & Partial<Space>) {
  const { narrow } = useContext(PageCtx);
  const space = { ...spaceIn(b, path), ...over };
  const was = b.crossings[path]?.original;
  const now = current(b, path);
  if (!was) return <Lines {...space} text={now} />;
  const [old, line] = narrow ? [was, now] : beside(was, now, space);
  return <Lines {...space} text={`${old} ${line}`}>{old && <span style={{ textDecoration: "line-through", color: "#7a6850" }}>{old} </span>}{line}</Lines>;
}

/** A prompt, and the lines for its answer. */
function Ask({ q, children, style }: { q: ReactNode; children: ReactNode; style?: CSSProperties }) {
  return <div style={{ minWidth: 0, ...style }}><div style={ask}>{q}</div>{children}</div>;
}

/** Two side by side; one above the other on a phone. */
function Two({ children, gap = "8px 15px" }: { children: ReactNode; gap?: string }) {
  const { narrow } = useContext(PageCtx);
  return <div style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "minmax(0,1fr) minmax(0,1fr)", gap }}>{children}</div>;
}

/** Printed choices, with a ring drawn round theirs. */
function Ringed({ options, on, size = 14.5 }: { options: string[]; on: string | string[]; size?: number }) {
  return (
    <span style={{ display: "flex", flexWrap: "wrap", gap: "1px 3px", marginLeft: -8 }}>
      {options.map((o) => {
        const mine = Array.isArray(on) ? on.includes(o) : on === o;
        return <span key={o} style={{ padding: "0 7px", fontSize: size, lineHeight: size > 16 ? "32px" : "21px", border: `1.5px solid ${mine ? "#8a4f1c" : "transparent"}`, borderRadius: "52% 48% 55% 45% / 60% 52% 48% 40%", color: mine ? "#1f1a14" : "#6b5a43" }}>{o}</span>;
      })}
    </span>
  );
}

/** One word written large on a line of its own. It's written in as they choose it. */
function BigWord({ word }: { word: string }) {
  const [was] = useState(word);
  const { narrow } = useContext(PageCtx);
  return <Lines size={42} line={58} w={443}>{word && <span key={word} className={word !== was ? "pl-inked" : undefined} style={{ display: "inline-block", lineHeight: 1, fontSize: sized(word, { w: narrow ? 300 : 443, size: 42, line: 58 })[0] }}>{word}</span>}</Lines>;
}

/** What they value, set out to fill the page. A pen ring round each one they've chosen, numbered in the order they chose. */
function ValueWords({ b }: { b: Book }) {
  const { narrow } = useContext(PageCtx);
  const v = values(b);
  const own = v.filter((x) => !VALUE_ROWS.flat().includes(x));
  const word = (x: string) => {
    const n = v.indexOf(x);
    return (
      <span key={x} style={{ position: "relative", padding: "0 10px", fontSize: own.includes(x) ? sized(x, { w: narrow ? 290 : 160, size: narrow ? 18.5 : 20 })[0] : narrow ? 18.5 : 20, lineHeight: own.length > 2 && !narrow ? "28px" : "33px", whiteSpace: "nowrap", color: n >= 0 ? "#1f1a14" : "#6b5a43" }}>
        {n >= 0 && (
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", transform: n % 2 ? "scaleY(-1)" : undefined }}>
            <path d="M30 4C58-1 99 2 98 20C97 37 62 40 34 38C10 36 1 29 2 19C3 8 26 1 66 4" fill="none" stroke="#8a4f1c" strokeWidth="1.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        {x}
        {n >= 0 && <b style={{ position: "absolute", top: -6, left: -1, width: 15, textAlign: "center", fontSize: 13, lineHeight: "15px", fontWeight: 400, fontStyle: "italic", color: "#8a4f1c", background: "var(--page)", borderRadius: "50%" }}>{n + 1}</b>}
      </span>
    );
  };
  const row: CSSProperties = { display: "flex", margin: "0 -10px" };
  if (narrow) return <div style={{ ...row, flexWrap: "wrap", gap: "7px 2px", marginTop: 12 }}>{[...VALUE_ROWS.flat(), ...own].map(word)}</div>;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: own.length > 2 ? 6 : 8, marginTop: own.length > 2 ? 10 : 14 }}>
      {VALUE_ROWS.map((r) => <div key={r[0]} style={{ ...row, justifyContent: "space-between" }}>{r.map(word)}</div>)}
      {own.length > 0 && <div style={own.length > 2 ? { ...row, display: "grid", gridTemplateColumns: "1fr 1fr", justifyItems: "start", gap: "6px 0" } : { ...row, flexWrap: "wrap", gap: "6px 12px" }}>{own.map(word)}</div>}
    </div>
  );
}

const rule: CSSProperties = { borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 6 };
const ORDER = ["First", "Second", "Third", "Fourth", "Fifth"];

function P3({ b }: { b: Book }) {
  return (
    <Opener b={b} n={3} ch="c1" title="The year behind me" big={
      <LaterSpot k="name" label={`Name ${pastLabel(b)}`} waiting={waits(b, "name")} head="Leave this page for last" start={`${pastLabel(b)} is easier to name once I’ve looked back over it. Start on the next page.`}>
        <Ask q={`If ${pastLabel(b)} had a name, it would be`}><Put b={b} path="c1.name.title" /></Ask>
        <div style={{ height: 16 }} />
        <Ask q={`${pastLabel(b)}, in one sentence`}><Put b={b} path="c1.name.sentence" /></Ask>
      </LaterSpot>
    }>
      {b.dry.c1 && <div className="pl-frontring" style={{ margin: "auto 0" }}><YearRing b={b} /></div>}
    </Opener>
  );
}

/** A list in its space, or crossed out like any other line. */
function PutThings({ b, path }: { b: Book; path: string }) {
  return b.crossings[path] ? <Put b={b} path={path} /> : <ThingLines all={things(current(b, path))} space={spaceIn(b, path)} />;
}

function P8({ b }: { b: Book }) {
  if (listedBefore(b)) return <P8Listed b={b} />;
  const block: CSSProperties = { ...rule, paddingTop: 8, display: "flex", flexDirection: "column", gap: 6 };
  return (
    <Page b={b} n={8} part="Part I · The year behind me" gap={18}>
      <Spot k="living" label="How I’ve been living">
        <Head title="How I’ve been living">Ring how each one felt.</Head>
        <div style={{ marginTop: 5 }}>
          {AREAS5.map((a) => (
            <div key={a.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, minHeight: 32 }}>
              <span style={{ fontSize: 17 }}>{a.label}</span><Ringed options={FELT} on={str(b, `c1.living.${a.id}.felt`)} />
            </div>
          ))}
        </div>
      </Spot>
      <Spot k="lifted" label="What lifted my ordinary days" style={block}>
        <Head title="What lifted my ordinary days">The small things, and why.</Head>
        <PutThings b={b} path="c1.lifted.what" />
      </Spot>
      <Spot k="wore" label="What wore me down" style={block}>
        <Head title="What wore me down">The small things that kept coming back, and why.</Head>
        <PutThings b={b} path="c1.wore.what" />
      </Spot>
    </Page>
  );
}

function P8Listed({ b }: { b: Book }) {
  const { narrow } = useContext(PageCtx);
  const columns: CSSProperties = { display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr) minmax(0,1fr)" : "70px minmax(0,1fr) minmax(0,1fr)", columnGap: 12 };
  const hard = (k: string, q: string) => <Spot k={`hard.${k}`} label={q}><Ask q={q}><Put b={b} path={`c1.hard.${k}`} /></Ask></Spot>;
  return (
    <Page b={b} n={8} part="Part I · The year behind me" gap={9} pad="40px 56px 36px 60px">
      <Head title="The little things" />
      <div>
        <div style={{ ...columns, ...ask }}>{!narrow && <span />}<span>Made a day better</span><span>Wore me down</span></div>
        {LITTLE_PARTS.map(([part], i) => (
          <Spot key={part} k={`little.${i}`} label={part} style={{ ...columns, paddingTop: 2 }}>
            <span style={{ fontSize: 17, lineHeight: "26px", gridColumn: narrow ? "1 / -1" : undefined }}>{part}</span>
            <Put b={b} path={`c1.little.${part}.better`} />
            <Put b={b} path={`c1.little.${part}.worse`} />
          </Spot>
        ))}
      </div>
      <Head title="The hard part" style={{ marginTop: 6 }} />
      <Two>
        {hard("what", "What happened")}
        {hard("helped", "What helped")}
        {hard("differently", "What I’d do differently")}
        {hard("friend", "What I’d tell a friend")}
      </Two>
    </Page>
  );
}

/** The five parts of a life: this year's page, and the one for five years on. */
function Areas({ b, k, base, qs, side }: { b: Book; k: string; base: string; qs: Record<string, string[]>; side: (id: string) => ReactNode }) {
  return AREAS5.map((a, i) => (
    <Spot key={a.id} k={`${k}.${i}`} label={a.label} style={rule}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}><span style={{ fontSize: 18, lineHeight: "22px" }}>{a.label}</span>{side(a.id)}</div>
      {["a1", "a2"].map((x, j) => <Ask key={x} q={qs[a.id][j].replace("2031", String(b.year + 4))}><Put b={b} path={`${base}.${a.id}.${x}`} /></Ask>)}
    </Spot>
  ));
}

function P9({ b }: { b: Book }) {
  if (!listedBefore(b)) return (
    <Page b={b} n={9} part="Part I · The year behind me" gap={12}>
      <Head title="The hard parts">Whatever I want to get off my chest. It doesn’t have to be tidy.</Head>
      <Spot k="hardest.what" label="The hard parts" style={rule}><Put b={b} path="c1.hard.what" /></Spot>
      <Spot k="hardest.friend" label="What I’d say to a friend who’d had this year" style={rule}><Ask q="What I’d say to a friend who’d had this year"><Put b={b} path="c1.hard.friend" /></Ask></Spot>
    </Page>
  );
  return (
    <Page b={b} n={9} part="Part I · The year behind me" gap={4} pad="38px 56px 32px 60px">
      <Head title="How I’ve been living">Ring how each one felt.</Head>
      <Areas b={b} k="living" base="c1.living" qs={LIVING_Q} side={(id) => <Ringed options={FELT} on={str(b, `c1.living.${id}.felt`)} />} />
    </Page>
  );
}

function P10({ b }: { b: Book }) {
  return (
    <Page b={b} n={10} part="Part I · The year behind me" gap={14}>
      <Head title={`What ${pastLabel(b)} taught me`}>Two things worth taking into {b.year}.</Head>
      {[1, 2].map((i) => (
        <Spot key={i} k={`taught.${i}`} label={`${ORDER[i - 1]} thing it taught me`} style={{ display: "flex", gap: 12 }}>
          <span style={{ width: 16, flex: "none", fontSize: 20, lineHeight: "32px", color: "#8a4f1c" }}>{i}</span>
          <div style={{ flex: 1, minWidth: 0 }}><Put b={b} path={`c1.taught.${i}`} /></div>
        </Spot>
      ))}
      <div style={{ margin: "auto 0" }}><YearRing b={b} /></div>
      <Written b={b} ch="c1" />
    </Page>
  );
}

function P11({ b }: { b: Book }) {
  return (
    <Opener b={b} n={11} ch="c2" title="Who I am now" big={
      <LaterSpot k="portrait" label="Right now, I am" waiting={waits(b, "portrait")} head="Leave this one for last" start={values(b).length ? "The next two pages come first." : "Start with what I value, below."}>
        <Ask q="Right now, I am"><Put b={b} path="c2.portrait" /></Ask>
      </LaterSpot>
    }>
      <Spot k="values" label="What I value" style={{ marginTop: 6 }}>
        <div style={{ fontSize: 21, lineHeight: 1.2 }}>What I value</div>
        <div style={{ ...ask, marginTop: 2 }}>Ring three to five that my year backs up, the most important first.</div>
        <ValueWords b={b} />
      </Spot>
    </Opener>
  );
}

function P12({ b }: { b: Book }) {
  const v = values(b);
  if (!livedBefore(b)) return (
    <Page b={b} n={12} part="Part II · Who I am now" gap={10}>
      <Head title="The one I want more of">Write in one of the words I ringed.</Head>
      <Spot k="more" label="The one I want more of" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <BigWord word={moreOf(b)} />
        <Ask q="I lived it most when"><Put b={b} path="c2.moreWhen" /></Ask>
        <Ask q="What kept me from more of it"><Put b={b} path="c2.moreKept" /></Ask>
        <Ask q={`In ${b.year}, more of it looks like`}><Put b={b} path="c2.moreLooks" /></Ask>
      </Spot>
    </Page>
  );
  const shown = v.length ? v : ["", "", ""];
  const n = shown.length > 4 ? 2 : shown.length > 3 ? 3 : 4;
  return (
    <Page b={b} n={12} part="Part II · Who I am now" gap={11}>
      <Head title="Lived, and not lived">For each thing I value. No one lives all of theirs all year.</Head>
      {shown.map((x, i) => (
        <Spot key={i} k={`lived.${i}`} label={x || `${ORDER[i]} value`} style={rule}>
          <div style={{ fontSize: 19, lineHeight: "24px", minHeight: 24 }}>{x}</div>
          <Two>
            <Ask q="I lived it when">{x ? <Put b={b} path={`c2.lived.${x}.yes`} n={n} /> : <Lines n={n} />}</Ask>
            <Ask q="I didn’t when">{x ? <Put b={b} path={`c2.lived.${x}.no`} n={n} /> : <Lines n={n} />}</Ask>
          </Two>
        </Spot>
      ))}
    </Page>
  );
}

/** One prompt with its lines, that opens on its own. */
function Line1({ b, k, path, q, things }: { b: Book; k: string; path: string; q: string; things?: boolean }) {
  return <Spot k={k} label={q}><Ask q={q}>{things ? <PutThings b={b} path={path} /> : <Put b={b} path={path} />}</Ask></Spot>;
}

/** Something they judge themselves for beside something they handled well, each followed inward, and what they notice between them. */
function P13({ b }: { b: Book }) {
  const line = (k: string, q: string) => <Line1 b={b} k={`self.${k}`} path={`c2.self.${k}`} q={q} />;
  const side: CSSProperties = { display: "flex", flexDirection: "column", gap: 9, minWidth: 0 };
  const top: CSSProperties = { fontSize: 16.5, lineHeight: 1.2 }; // the longer of the two has to stay on one line
  return (
    <Page b={b} n={13} part="Part II · Who I am now" gap={12}>
      <Head title="How I see myself" />
      <Two gap="22px 15px">
        <div style={side}>
          <div style={top}>Something I judge myself for</div>
          {line("judge", "What I did, or kept doing")}
          {line("judgeHead", "What was going on in my head")}
          {line("judgeFriend", "What a friend would say about it")}
        </div>
        <div style={side}>
          <div style={top}>Something I handled well</div>
          {line("well", "What I did, or kept doing")}
          {line("wellHead", "What was going on in my head")}
          {line("wellSays", "What that says about me")}
        </div>
      </Two>
      {noticedBefore(b) ? line("notice", "Side by side, I notice") : (
        <Spot k="self.notice" label="Side by side, I notice">
          <div style={ask}>Side by side, I notice</div>
          {([["when", "When"], ["do", "I tend to"]] as const).map(([k, q]) => (
            <div key={k} style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <span style={{ flex: "none", width: 63, fontSize: 16.5, lineHeight: "26px" }}>{q}</span>
              <div style={{ flex: 1, minWidth: 0 }}><Put b={b} path={`c2.tend.${k}`} /></div>
            </div>
          ))}
        </Spot>
      )}
    </Page>
  );
}

function P14({ b }: { b: Book }) {
  // Books from before 23 December asked what people come to them for in four ways.
  if (cameBefore(b)) {
    const come = (k: string, q: string) => <Line1 b={b} k={`come.${k}`} path={`c2.comeTo.${k}`} q={q} />;
    return (
      <Page b={b} n={14} part="Part II · Who I am now" gap={14}>
        <Head title="What people come to me for" />
        {come("message", "People message me when")}
        {come("friends", "Friends ask me to help with")}
        {come("work", "At work, I’m the one for")}
        {come("easy", "It comes easily to me, and others find it hard")}
      </Page>
    );
  }
  const line = (k: string, q: string, things?: boolean) => <Line1 b={b} k={`others.${k}`} path={`c2.others.${k}`} q={q} things={things} />;
  return (
    <Page b={b} n={14} part="Part II · Who I am now" gap={19}>
      <Head title="How others see me" />
      {line("come", "What people come to me for", true)}
      <Spot k="others.who" label="Someone who knows me well">
        <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
          <span style={{ fontSize: 16.5, whiteSpace: "nowrap" }}>Someone who knows me well</span>
          <div style={{ flex: 1, minWidth: 0 }}><Put b={b} path="c2.others.who" /></div>
        </div>
      </Spot>
      {line("thank", "They’d thank me for")}
      {line("tease", "They’d tease me about")}
      {line("hidden", "They don’t know that")}
      {line("said", "I asked them, and they said")}
    </Page>
  );
}

function P15({ b }: { b: Book }) {
  if (!knownBefore(b)) {
    const line = (k: string, q: string) => <Line1 b={b} k={`room.${k}`} path={`c2.room.${k}`} q={q} />;
    return (
      <Page b={b} n={15} part="Part II · Who I am now" gap={19}>
        <Head title="When I’ve left the room">What I’d want to be said about me.</Head>
        {line("close", "Someone close to me would say")}
        {line("work", "Someone I work with would say")}
        {line("when", "When I last gave them a reason to")}
        <Line1 b={b} k="known.how" path="c2.known.how" q="One thing I’d do differently" />
      </Page>
    );
  }
  // Books from before 24 December asked what they want to be known for.
  const now = (k: string) => str(b, `c2.known.${k}Now`) && <div style={{ display: "flex", flexWrap: "wrap", gap: "0 14px", marginTop: 5 }}><span style={{ ...ask, lineHeight: "22px" }}>Would they say so now?</span><Ringed options={NOW} on={str(b, `c2.known.${k}Now`)} /></div>;
  return (
    <Page b={b} n={15} part="Part II · Who I am now" gap={24}>
      <Head title="What I want to be known for" />
      <div><Line1 b={b} k="known.close" path="c2.known.close" q="By the people close to me" />{now("close")}</div>
      <div><Line1 b={b} k="known.work" path="c2.known.work" q="In my work" />{now("work")}</div>
      <Line1 b={b} k="known.how" path="c2.known.how" q="For that to be true, what I’d have to do differently" />
    </Page>
  );
}

/** The one thing to do on the page opposite the stars. */
function ToDo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ flex: 1, display: "grid", alignContent: "center", minHeight: 260 }}>
      <Spot k="finish.c2" label={label} pen={false} style={{ justifySelf: "center" }}>
        <div className="pl-notice pl-tofinish">{children}<span>{label}</span></div>
      </Spot>
    </div>
  );
}

/** Who they've been this year: the figure they chose, and what they said about themselves in this part. */
function P17({ b }: { b: Book }) {
  const { live } = useContext(PageCtx);
  const c = chosenConstellation(b);
  const more = moreOf(b);
  const first = (...paths: string[]) => paths.map((p) => current(b, p).trim()).find(Boolean);
  const said = ([
    ["Right now, I am", first("c2.portrait")],
    ["Something I handled well", first("c2.self.well")],
    ["What that says about me", first("c2.self.wellSays")],
    ["What people come to me for", things(first("c2.others.come", "c2.comeTo.message", "c2.comeTo.friends") ?? "").join(", ")],
    ["What I’d want said when I’ve left the room", first("c2.room.close", "c2.known.close")],
  ] as [string, string | undefined][]).filter(([, t]) => t);
  return (
    <Page b={b} n={17} part="Part II · Who I am now" gap={17}>
      <Head title="Who I’ve been this year">{b.dry.c2 || live ? undefined : "When this part is finished, what I value comes out as stars."}</Head>
      {live && !b.dry.c2 ? (
        <ToDo label="Finish Part II, and your stars come out"><svg viewBox="0 0 24 24" width={34} height={34} aria-hidden="true" fill="none"><rect x="2.5" y="2.5" width="19" height="19" rx="1.5" stroke="#8a4f1c" strokeWidth="1.5" /></svg></ToDo>
      ) : live && !c ? (
        <ToDo label="Join up my stars"><svg viewBox="0 0 40 24" width={52} height={31} aria-hidden="true" fill="#8a4f1c"><path d="M5 18L17 7L34 14" fill="none" stroke="#8a4f1c" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="0.1 3.4" /><circle cx="5" cy="18" r="3" /><circle cx="17" cy="7" r="4" /><circle cx="34" cy="14" r="3" /></svg></ToDo>
      ) : b.dry.c2 && (
        <>
          {c && <div style={{ fontSize: 23, lineHeight: 1.4, textWrap: "balance" }}>This year you {c.line}.</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {said.map(([q, t]) => (
              <div key={q}>
                <div style={ask}>{q}</div>
                <div style={{ fontSize: 17, lineHeight: "24px", fontStyle: "italic", overflowWrap: "anywhere" }}>{cut(t!, 443, 17, 2)}</div>
              </div>
            ))}
            {more && <div><div style={ask}>The star I want to see brighter</div><div style={{ fontSize: 17, lineHeight: "24px", fontStyle: "italic" }}>{more}</div></div>}
          </div>
          <Written b={b} ch="c2" line={live ? "Not quite you? Choose another, or share it." : undefined} />
        </>
      )}
      {!live && !b.dry.c2 && <Written b={b} ch="c2" top={0} />}
    </Page>
  );
}

const drawn: CSSProperties = { position: "absolute", left: 0, top: 0, pointerEvents: "none" };

/** A part of the life they're picturing, with the hopes from the map that have happened by then beside its name. */
function Then({ b, id }: { b: Book; id: ThenId }) {
  const { narrow } = useContext(PageCtx);
  const got = id === "list" ? [] : pictured(b, id);
  const size = narrow ? 15.5 : bubbled(got.map((g) => g.name), 345);
  return (
    <div style={{ display: "flex", flexWrap: narrow ? "wrap" : undefined, alignItems: "center", gap: `5px ${BUBBLE.gap}px`, minHeight: 28 }}>
      <span style={{ flex: "none", marginRight: 6, fontSize: 21, lineHeight: "28px", color: "#8a4f1c" }}>{THEN.find((t) => t.id === id)!.name}</span>
      {got.map((g) => <span key={g.title} style={{ boxSizing: "border-box", minWidth: 0, maxWidth: "100%", padding: `0 ${BUBBLE.pad}px`, border: "1.4px solid #8a4f1c", borderRadius: 999, fontSize: size, lineHeight: "22px", fontStyle: "italic", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.name}</span>)}
    </div>
  );
}

const sceneLine = (b: Book, id: SceneId) => <Line1 b={b} k={`scene.${id}`} path={`c4.scene.${id}`} q={SCENE.find((s) => s.id === id)!.label} />;
/** A part's name and the first thing asked about it, which open together. */
const thenAsks = (b: Book, id: ThenId & SceneId) => {
  const q = SCENE.find((s) => s.id === id)!.label;
  return <Spot k={`scene.${id}`} label={q}><Then b={b} id={id} /><Ask q={q}><Put b={b} path={`c4.scene.${id}`} /></Ask></Spot>;
};

/** Part IV opens on the life they're picturing, if the years go the way they hope. Each part of it is asked about twice, the second time closer in, and the page opposite makes a day of it. */
function ScenePage({ b }: { b: Book }) {
  return (
    <Page b={b} n={20} opens={["c4", "Five years from now"]} gap={0} pad="0 60px 40px 64px">
      <Head title={`My life in ${b.year + 4}`} style={{ margin: "12px 0 14px" }}>If the next five years go the way I hope.</Head>
      <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
        {thenAsks(b, "purpose")}
        {sceneLine(b, "hour")}
        <div style={{ marginTop: 10 }}>
          <Spot k="scene.people" label="People" pen={false}><Then b={b} id="people" /></Spot>
          <Ages b={b} />
        </div>
        {sceneLine(b, "people")}
        {sceneLine(b, "last")}
        <Line1 b={b} k="later" path="c4.later" q="What I don’t want to leave until later with them" />
      </div>
    </Page>
  );
}

/** One of the few they've chosen: its number, its name on a line with the part of life it's from, and what they write under it. */
/** How old they and the people closest to them will be, in a row. The page adds the five years. */
function Ages({ b }: { b: Book }) {
  const { narrow } = useContext(PageCtx);
  const people = rows<{ name: string; age: string }>(b, "c4.date.people");
  const all = [{ name: "Me", age: str(b, "c4.date.myAge") }, ...[0, 1, 2, 3].map((i) => ({ name: people[i]?.name?.trim() ?? "", age: people[i]?.name ? people[i].age : "" }))];
  const line = "1px solid rgba(60,45,30,.3)";
  return (
    <Spot k="date" label="How old we’ll all be" style={{ marginTop: 6 }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${narrow ? 3 : 5}, minmax(0, 1fr))`, gap: narrow ? "10px 16px" : "0 14px" }}>
        {all.map((p, i) => (
          <div key={i} style={{ minWidth: 0 }}>
            <div style={{ height: 34, borderBottom: line, fontSize: 29, lineHeight: "33px" }}>{Number(p.age) ? Number(p.age) + 5 : ""}</div>
            <div style={{ height: p.name ? undefined : 21, maxHeight: 35, paddingTop: 3, borderBottom: p.name ? undefined : line, fontFamily: SANS, fontSize: 12, lineHeight: "16px", color: "#5b4a36", overflow: "hidden", overflowWrap: "anywhere" }}>{p.name}</div>
          </div>
        ))}
      </div>
    </Spot>
  );
}

/** Part III is the map of their life, across pages 18 and 19 (LifeMap.tsx), on a phone too. Nothing on it has a date. */
function MapPage({ b, n }: { b: Book; n: 18 | 19 }) {
  const { live } = useContext(PageCtx);
  const left = n === 18;
  return (
    <Page b={b} n={n} opens={["c3", "What I want from life"]} only={left ? "title" : "picture"} gap={0} pad="0 56px 40px 60px">
      {left && <div style={{ width: 330, marginTop: 8, fontSize: 17, lineHeight: 1.35, color: "#5b4a36", textWrap: "balance" }}>{live && wet(b) ? "Press one to add something I hope for, then branch off that if I want to." : "What I hope for, in each part of my life."}</div>}
      <LifeMap b={b} n={n} />
      {!left && <div style={{ position: "absolute", left: 60, right: 56, top: 700 }}><Written b={b} ch="c3" /></div>}
    </Page>
  );
}

/** What they've ticked off by then, three lines of it. */
function Ticked({ b }: { b: Book }) {
  const { narrow } = useContext(PageCtx);
  const got = pictured(b, "list");
  return [0, 1, 2].map((i) => (
    <div key={i} style={{ display: "flex", gap: 10 }}>
      <svg viewBox="0 0 24 24" width={19} height={19} aria-hidden="true" fill="none" style={{ flex: "none", marginTop: 3 }}><rect x="2.5" y="4.5" width="17" height="17" rx="1.5" stroke="rgba(60,45,30,.55)" strokeWidth="1.4" />{got[i] && <path d="M6 12.6c1.9 1.5 3 3 4.1 5.2C12.7 11.9 16.4 6.6 22 2.6" stroke="#8a4f1c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}</svg>
      <div style={{ flex: 1, minWidth: 0 }}><Lines w={narrow ? 280 : TICKED.w} text={got[i]?.title} /></div>
    </div>
  ));
}

/** The rest of that life, and then one day of it. The part of the day that could start this year is ringed. */
function P21({ b }: { b: Book }) {
  const { narrow } = useContext(PageCtx);
  const start = str(b, "c4.start");
  const [was] = useState(start);
  return (
    <Page b={b} n={21} part="Part IV · Five years from now" gap={10}>
      {thenAsks(b, "body")}
      <Spot k="list" label="What I’ve ticked off my bucket list"><Then b={b} id="list" /><Ticked b={b} /></Spot>
      <div style={{ marginTop: 8, borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 10, display: "flex", flexDirection: "column", gap: narrow ? 12 : 6 }}>
        <Head title="My perfect normal day">A Tuesday, with nothing special on.</Head>
        {WEEKDAY.map((w) => (
          <Spot key={w.id} k={`weekday.${w.id}`} label={w.label} style={{ display: "flex", gap: 10 }}>
            <span style={{ width: 66, flex: "none", fontSize: 16.5, lineHeight: "26px" }}><span style={{ position: "relative", display: "inline-block" }}>{w.label}{start === w.id && <NameRing fresh={was !== start} by={7} style={{ top: -1 }} />}</span></span>
            <div style={{ flex: 1, minWidth: 0 }}><Put b={b} path={`c4.weekday.${w.id}.text`} /></div>
          </Spot>
        ))}
        <Spot k="start" label="The part that could start this year" style={{ padding: narrow ? "10px 0" : "3px 0" }}><div style={ask}>A ring round the part that could start this year.</div></Spot>
      </div>
    </Page>
  );
}

/** A letter back from there, begun for them a piece at a time so it reads as one, and under it the line the whole part comes down to. */
function P22({ b }: { b: Book }) {
  const piece = (k: string, path: string, start: string) => (
    <Spot k={k} label={start}><div style={{ fontSize: 18, lineHeight: "26px" }}>{start}</div><Put b={b} path={path} /></Spot>
  );
  return (
    <Page b={b} n={22} part="Part IV · Five years from now" gap={8}>
      <Head title="A letter from my future self" style={{ marginBottom: 6 }}>Written in December {b.year + 4}, to me now.</Head>
      {piece("letter", "c4.letter.body", `Dear ${b.name || "me"}, here’s what happened.`)}
      {piece("letter.worry", "c4.letter.worry", "You never needed to worry about")}
      {piece("letter.advice", "c4.letter.advice", "My advice, from here:")}
      <div style={{ alignSelf: "flex-end", fontSize: 18, lineHeight: 1.2, fontStyle: "italic" }}>Love, me</div>
      <Spot k="sentence" label="In five years, I want to be" style={{ margin: "8px 0 10px", textWrap: "balance" }}><Ask q="So in five years, I want to be"><Put b={b} path="c4.sentence" /></Ask></Spot>
      <Written b={b} ch="c4" />
    </Page>
  );
}

/** One of their three, as it heads its line on the fridge sheet. A long one is written smaller, never cut off. */
function GoalLine({ b, i, w = 420, size = 19 }: { b: Book; i: number; w?: number; size?: number }) {
  const { narrow } = useContext(PageCtx);
  const title = capital(goals(b)[i]?.title);
  const space = { w, size, line: 28 };
  return (
    <div style={{ display: "flex", gap: 10, flex: 1, minWidth: 0 }}>
      <span style={{ width: 12, flex: "none", fontSize: size, lineHeight: "28px", color: "#8a4f1c" }}>{i + 1}</span>
      <div style={{ flex: 1, minWidth: 0 }}><Lines {...space} text={title}><span style={{ fontStyle: "normal" }}>{narrow ? title : clip(title, space)}</span></Lines></div>
    </div>
  );
}

// Working back, across pages 32 and 33. Each of their three starts from the goal, and goes along to one small step: every
// stop is simpler than the one before it, so its dot is smaller and it's given less room.
const PATH_Y = [202, 384, 566];
/** Where a stop starts across its page. Two to a page. */
const STOP_X = [60, 298];
/** How far across the two pages a stop's dot is. */
const across = (at: number) => (at > 1 ? W : 0) + STOP_X[at % 2] + 8;
const DOT = [7.5, 5.5, 4.4, 3.4];

/** A month, and what's already in it. */
function HeldMonth({ b, i, days, tall }: { b: Book; i: number; days: Printed[]; tall: number }) {
  const { narrow } = useContext(PageCtx);
  const mine = heldIn(b, i);
  const said = [...mine.map((d) => `${heldDays(d)}${d.label ? `, ${dateTitle(d)}` : ""}`), ...days.map((p) => `${p.day}, ${p.name}`)].join(". ");
  return (
    <Spot k={`held.${i}`} label={said ? `${MONTH_NAMES[i]}. ${said}` : MONTH_NAMES[i]} style={{ display: "flex", flexDirection: "column", flex: narrow ? "none" : `${tall} 1 44px`, minHeight: 0, padding: narrow ? "8px 0 14px" : "3px 0 4px" }}>
      <div style={{ fontSize: 19, lineHeight: "23px" }}>{MONTH_NAMES[i]}</div>
      <MonthDays year={b.year} month={i} printed={days} own={mine} narrow={narrow} />
    </Spot>
  );
}

/** Part VI opens on the year itself, three months to a page: what's in it before any goals are. */
function CalendarPage({ b, n }: { b: Book; n: number }) {
  const { narrow } = useContext(PageCtx);
  const where = countryOf(b);
  const days = printed(b);
  const from = (n - 26) * 3;
  const opens = n === 26 || (n === 27 && !narrow);
  // A month is as tall as its weeks, or the weeks of the one beside it if that has more, so the two pages stay level.
  const tall = (j: number) => Math.max(weeksIn(b.year, from + j), weeksIn(b.year, from + j + (n % 2 ? -3 : 3)));
  return (
    <Page b={b} n={n} opens={opens ? ["c6", "This year"] : undefined} only={!opens || narrow ? undefined : n === 26 ? "title" : "picture"} part={opens ? undefined : "Part VI · This year"} gap={0} pad={opens ? "0 56px 40px 60px" : undefined}>
      {n === 26 ? (
        <Spot k="born" label="Add the birthdays you want to remember" style={{ display: "flex", flexWrap: narrow ? "wrap" : undefined, justifyContent: "space-between", alignItems: "baseline", gap: "0 14px", padding: narrow ? "14px 0 6px" : "9px 0 3px" }}>
          <div style={{ fontSize: 23.5, lineHeight: "32px", whiteSpace: "nowrap" }}>What {b.year} already holds</div>
          {where && <div style={{ ...tag, color: "#8a4f1c", fontSize: 11, lineHeight: "18px", whiteSpace: "nowrap" }}>Holidays for {where.id === "US" ? "the " : ""}{where.name}</div>}
        </Spot>
      ) : !narrow && <div style={{ height: n === 27 ? 44 : 14, flex: "none" }} />}
      {[0, 1, 2].map((j) => <HeldMonth key={j} b={b} i={from + j} days={days[from + j] ?? []} tall={tall(j)} />)}
    </Page>
  );
}

/** A question on a page, and something small of theirs at the far end of its line. */
const Asked = ({ q, children }: { q: string; children?: ReactNode }) => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0 10px", lineHeight: "20px" }}>
    <span style={{ ...ask, lineHeight: "20px" }}>{q}</span>
    {children && <span style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: "auto", fontFamily: SANS, fontSize: 12, color: "#4d3f30" }}>{children}</span>}
  </div>
);

/** Their words with a highlighter run through them. It's drawn as they choose, and not each time the page is turned to. While they're `writing`, only once. */
function Lit({ children, writing }: { children: string; writing?: boolean }) {
  const [was] = useState(children);
  return <span key={writing ? undefined : children} className="pl-lit" data-fresh={(writing ? !was && !!children : children !== was) || undefined}>{children}</span>;
}

/** What they'll do this year, written large: on one line if it goes, or on two before it goes small. */
const HEADLINE = { w: 389, sizes: [[27, 1.26], [24, 1.26], [23, 1.22], [19, 1.2]] } as const;
const headlined = (text: string) => HEADLINE.sizes.find(([size], i) => linesOf(text, HEADLINE.w, size) <= (i < 2 ? 1 : 2)) ?? HEADLINE.sizes[3];

/** One of the three: what they'll do about it this year, the hope that's on the way to, what they've got to help them and when it starts. The next one to choose is lit, not every empty one. */
function OneOfThree({ b, i }: { b: Book; i: number }) {
  const { narrow } = useContext(PageCtx);
  const g = goals(b)[i];
  const next = goals(b).length;
  const m = g ? startsIn(b, i) : -1;
  // The one of their four it's for, in its colour on the board. One that's for none of them has its part of life.
  const value = g?.four != null ? four(b)[g.four] : "";
  const dec = stopPath(i, "dec");
  const said = capital(current(b, dec).trim());
  // An older book can be finished without a line for December. Its hope is all there is to say.
  const alone = !!g && !said && isDry(b, dec);
  const line = alone ? capital(g.title) : said;
  const was = b.crossings[dec]?.original;
  const [size, tall] = narrow ? [25, 1.26] : headlined(line);
  const title = (
    <div style={{ display: "flex", gap: 14, minHeight: 42 }}>
      <span aria-hidden="true" style={{ flex: "none", width: 22, fontSize: 34, lineHeight: "40px", color: "#8a4f1c" }}>{i + 1}</span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end", paddingBottom: 4, borderBottom: line ? undefined : "1.5px solid #8a4f1c", fontSize: size, lineHeight: tall, textWrap: "balance", overflowWrap: "anywhere" }}>
        {was && <span style={{ fontSize: 14.5, lineHeight: "20px", fontStyle: "italic", textDecoration: "line-through", color: "#7a6850" }}>{narrow ? was : cut(was, HEADLINE.w, 14.5, 1)}</span>}
        <span style={{ minWidth: 0 }}><Lit writing>{line}</Lit></span>
      </div>
    </div>
  );
  const towards = (
    <div style={{ display: "flex", alignItems: "baseline", gap: 6, lineHeight: "20px" }}>
      {!alone && <span style={{ ...ask, flex: "none", lineHeight: "20px" }}>Towards</span>}
      <span style={{ flex: 1, minWidth: 0, fontSize: 15.5, fontStyle: "italic", overflowWrap: "anywhere", borderBottom: g ? undefined : "1.25px solid rgba(60,45,30,.26)" }}>{g && !alone ? narrow ? g.title : cut(g.title, 220, 15.5, 2) : "\u00a0"}</span>
      {g && <span style={{ flex: "none", maxWidth: "45%", display: "flex", alignItems: "center", gap: 6, marginLeft: 6, fontFamily: SANS, fontSize: 12, color: "#4d3f30" }}>{value ? <><span aria-hidden="true" style={{ flex: "none", width: 10, height: 10, borderRadius: 2, background: TILE[HUE[g.four!]][0], boxShadow: "0 0 0 1px rgba(60,45,30,.2)" }} />{value}</> : areaOf(g)}</span>}
    </div>
  );
  const got = (
    <>
      <Asked q="What I’ve already got to help me">{m >= 0 && (narrow ? `From ${MONTH_SHORT[m]}` : `Starts in ${MONTH_NAMES[m]}`)}</Asked>
      <Put b={b} path={`c6.plan.${i}.why`} />
    </>
  );
  const under: CSSProperties = { marginLeft: 36, padding: "5px 0" };
  const pick = (n: number) => (n ? `pick.${n}` : "three");
  if (!g) return <Spot k={pick(next)} lit={i === next} pen={i === next} label={`Choose my ${ORDER[next].toLowerCase()}`}>{title}<div style={under}>{towards}</div><div style={{ ...under, paddingBottom: 0 }}>{got}</div></Spot>;
  return (
    <div>
      <Spot k={`dec.${i}`} label={`${g.title}: this year I will`}>{title}</Spot>
      <Spot k={pick(i)} label={`${g.title}: change it`} style={under}>{towards}</Spot>
      <Spot k={`mine.${i}`} label={`${g.title}: what I’ve already got, and when it starts`} style={{ ...under, paddingBottom: 0 }}>{got}</Spot>
    </div>
  );
}

/** The three things that happen this year, whatever else does. */
function ThreePage({ b }: { b: Book }) {
  return (
    <Page b={b} n={30} part="Part VI · This year" gap={0}>
      <Head title={theyHappen(b)} style={{ marginTop: 8 }}>This year I will, whatever else it brings.</Head>
      {/* Long lines take the room between them, so all three always fit. */}
      {[0, 1, 2].map((i) => <Fragment key={i}><div style={{ flex: `0 1 ${i ? 34 : 14}px`, minHeight: i ? 12 : 8 }} /><OneOfThree b={b} i={i} /></Fragment>)}
    </Page>
  );
}

/** The goal at the head of its path, as large as it goes in the room there is. */
const GOAL_W = 186;
const GOAL_SIZES = [[21, 27, 3], [18, 23, 4], [16, 20, 5]] as const;
function PathGoal({ b, i }: { b: Book; i: number }) {
  const { narrow } = useContext(PageCtx);
  const said = current(b, stopPath(i, "dec")).trim();
  // An older book can be finished without this line. Its hope is all there is to say.
  const line = capital(said || (goals(b)[i]?.title ?? ""));
  const [size, tall] = narrow ? [23, 29] : GOAL_SIZES.find(([font, , rows]) => linesOf(line, GOAL_W, font) <= rows) ?? GOAL_SIZES[2];
  return (
    <>
      <div style={{ ...ask, lineHeight: "20px" }}>{line && (!said || saidAsDone(said)) ? `By December ${b.year}` : "This year I will"}</div>
      <div style={{ display: "flex", gap: 14, marginTop: 3 }}>
        <span aria-hidden="true" style={{ flex: "none", width: 15, fontSize: 30, lineHeight: "30px", color: "#8a4f1c" }}>{i + 1}</span>
        <div style={{ flex: 1, minWidth: 0, paddingLeft: 9, minHeight: 28, borderBottom: line ? undefined : "1.25px solid rgba(60,45,30,.26)", fontSize: size, lineHeight: `${tall}px`, textWrap: "balance", overflowWrap: "anywhere" }}>{line && <Lit>{line}</Lit>}</div>
      </div>
    </>
  );
}

/** One stop on a path. Each step has a line less than the one before, unless what they wrote needs it. */
function PathStop({ b, i, at, style }: { b: Book; i: number; at: number; style?: CSSProperties }) {
  const [spring, autumn] = seasonMonths(b.year);
  const s = stops(b, i)[at];
  const m = startsIn(b, i);
  const path = stopPath(i, s);
  const q = { dec: "This year I will", way: "To get there, I’ll", week: "So most weeks, I’ll", first: m < 0 ? "One step closer" : `One step closer, in ${MONTH_NAMES[m]}`, s1: `By ${autumn}`, s0: `By ${spring}` }[s];
  const words = `${b.crossings[path]?.original ?? ""} ${current(b, path)}`.trim();
  const n = Math.min(STOP.n!, Math.max(4 - at, linesOf(words, STOP.w, STOP.size!)));
  return (
    <Spot k={`${s}.${i}`} label={`${goals(b)[i]?.title ?? `My ${ORDER[i].toLowerCase()}`}: ${q}`} style={style}>
      {s === "dec" ? <PathGoal b={b} i={i} /> : <><div style={{ ...ask, lineHeight: "20px" }}>{q}</div><Put b={b} path={path} {...STOP} n={n} /></>}
    </Spot>
  );
}

/** Part VII opens on the paths. A phone has them one after another on page 32, each with its goal at the top. */
function PathsPage({ b, n }: { b: Book; n: 32 | 33 }) {
  const { narrow } = useContext(PageCtx);
  const left = n === 32;
  const from = left ? 0 : W;
  const fill = (at: number) => (at ? "#f6efe0" : "#8a4f1c");
  return (
    <Page b={b} n={n} opens={["c7", "Working back"]} only={left ? "title" : "picture"} gap={0}>
      {left && <Head title="From the goal to the first step" style={{ marginTop: 12, textWrap: "balance" }}>Three steps, each simpler than the one before.</Head>}
      {narrow ? [0, 1, 2].map((i) => (
        <div key={i} style={{ marginTop: i ? 30 : 24 }}>
          {DOT.map((r, at) => (
            <div key={at} style={{ position: "relative", paddingLeft: 26, paddingBottom: at < 3 ? 14 : 0 }}>
              {at < 3 && <span aria-hidden="true" style={{ position: "absolute", left: 6.75, top: 10, bottom: -10, borderLeft: "1.5px solid #8a4f1c" }} />}
              <span aria-hidden="true" style={{ position: "absolute", boxSizing: "border-box", left: 7.5 - r, top: 10 - r, width: r * 2, height: r * 2, borderRadius: "50%", border: "1.5px solid #8a4f1c", background: fill(at) }} />
              <PathStop b={b} i={i} at={at} />
            </div>
          ))}
        </div>
      )) : (
        <>
          <svg viewBox={`${from} 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" fill="none" strokeLinecap="round" style={{ ...drawn, stroke: "#8a4f1c", strokeWidth: 1.5 }}>
            {PATH_Y.map((y) => <g key={y}><path d={`M${across(0)} ${y}H${across(3)}`} />{DOT.map((r, at) => <circle key={at} cx={across(at)} cy={y} r={r} fill={fill(at)} />)}</g>)}
          </svg>
          {PATH_Y.map((y, i) => (left ? [0, 1] : [2, 3]).map((at) => <PathStop key={`${i}.${at}`} b={b} i={i} at={at} style={{ position: "absolute", left: STOP_X[at % 2], top: y + 14, width: at ? STOP.w : 225 }} />))}
        </>
      )}
    </Page>
  );
}

/** How big the writing in the week can be, biggest first, and how far apart its lines are. */
const WEEK_SIZES = [[18, 27], [17, 24], [15.5, 21], [14, 18], [13, 16], [11.5, 14]] as const;

/** Their week, written down the page a day at a time. The days share out `even`, and it all fits in `most`. One too full to read at `small` has each thing once, with its days. */
function Week({ b, even, most, small = 11.5, label = [66, 18] }: { b: Book; even: number; most: number; small?: number; label?: [number, number] }) {
  const { narrow } = useContext(PageCtx);
  const { days, daily, any } = ordinaryWeek(b);
  const [labelled, labelSize] = label;
  const wide = 443 - labelled - 18;
  const blank = (x: InWeek) => !x.says;
  const rows = [
    ...days.map((on, i) => ({ day: DAYS[i], on })),
    ...(daily.length ? [{ day: "Daily", on: daily }] : []),
    // What's still to go on a day waits under the week. Once the ink's dry, an empty line has nothing left to ask.
    ...(any.some((x) => !blank(x) || !isDry(b, x.path)) ? [{ day: "Any day", on: any.filter((x) => !blank(x) || !isDry(b, x.path)) }] : []),
  ];
  const was = b.crossings["c7.tues"]?.original;
  const note = (x: InWeek) => (x.from ? x.from.length * 6.6 + 10 : 0);
  const tall = (on: InWeek[], [font, line]: readonly [number, number], least: number) => Math.max(least, 9 + on.reduce((h, x) => h + line * linesOf(x.k === "tues" && was && x.from ? `${was} ${x.says}` : x.says, wide - note(x), font), 0));
  const least = Math.min(36, even / 9);
  const size = narrow ? WEEK_SIZES[0] : WEEK_SIZES.find((x) => x[0] >= small && rows.reduce((h, r) => h + tall(r.on, x, least), 0) <= most);
  if (!size) {
    const once = [...days.flat(), ...daily, ...any].filter((x, i, all) => !blank(x) && all.findIndex((y) => y.k === x.k) === i);
    const when = (x: InWeek) => DAYS.filter((_, i) => daily.some((y) => y.k === x.k) || days[i].some((y) => y.k === x.k)).join(", ") || "Any day";
    return once.map((x) => (
      <Spot key={x.k} k={x.k} label={`${x.name}: ${when(x)}`} style={{ flex: "none", display: "flex", padding: "7px 0", borderBottom: "1px solid rgba(60,45,30,.26)" }}>
        <span style={{ flex: "none", width: 18, fontSize: 15.5, lineHeight: "23px", color: "#8a4f1c" }}>{x.no}</span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 17, lineHeight: "23px", fontStyle: "italic", overflowWrap: "anywhere" }}>{x.says}</div>
          <div style={{ fontFamily: SANS, fontSize: 12, lineHeight: "18px", color: "#8a4f1c" }}>{when(x)}{x.from && `, ${x.from}`}</div>
        </div>
      </Spot>
    ));
  }
  const under = rows.slice(7).reduce((h, r) => h + tall(r.on, size, least), 0);
  const need = rows.slice(0, 7).reduce((h, r) => h + tall(r.on, size, least), 0);
  const penned = new Set<string>();
  const row = ({ day, on }: { day: string; on: InWeek[] }, last: boolean) => (
    <div key={day} style={{ flex: narrow ? "none" : "1 0 0", minHeight: narrow ? 46 : tall(on, size, least), display: "flex", boxSizing: "border-box", padding: "4px 0", borderBottom: last ? undefined : "1px solid rgba(60,45,30,.26)" }}>
      <span style={{ flex: "none", width: labelled, fontSize: day === "Any day" ? labelSize - 1.5 : labelSize, lineHeight: `${size[1]}px`, whiteSpace: "nowrap" }}>{day}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {on.map((x) => {
          const pen = !penned.has(x.k);
          penned.add(x.k);
          return (
            <Spot key={x.k} k={x.k} pen={pen} label={`${x.name}: ${day === "Any day" ? "choose its days" : day}`} style={{ display: "flex", flexWrap: narrow ? "wrap" : undefined, alignItems: "baseline", minHeight: size[1] }}>
              <span style={{ flex: "none", width: 18, fontSize: size[0] * 0.87, lineHeight: `${size[1]}px`, color: "#8a4f1c" }}>{x.no}</span>
              <span style={{ flex: 1, minWidth: 0, minHeight: size[1] - 3, fontSize: size[0], lineHeight: `${size[1]}px`, fontStyle: "italic", overflowWrap: "anywhere", textWrap: "pretty", borderBottom: blank(x) ? "1.25px solid rgba(60,45,30,.26)" : undefined }}>
                {x.k === "tues" && was && x.from && <span style={{ textDecoration: "line-through", color: "#7a6850" }}>{was} </span>}{x.says}
              </span>
              {x.from && <span style={{ flex: "none", width: narrow ? "100%" : undefined, paddingLeft: narrow ? 18 : 10, fontFamily: SANS, fontSize: 12, lineHeight: `${Math.min(18, size[1])}px`, color: "#8a4f1c" }}>{x.from}</span>}
            </Spot>
          );
        })}
      </div>
    </div>
  );
  return (
    <>
      <div style={{ flex: "none", height: narrow ? undefined : Math.max(need, Math.min(even, most - under)), display: "flex", flexDirection: "column" }}>{rows.slice(0, 7).map((r, i) => row(r, i === 6 && rows.length === 7))}</div>
      {rows.slice(7).map((r, i) => <div key={r.day} style={{ flex: "none", display: "flex" }}><div style={{ flex: 1, minWidth: 0 }}>{row(r, i === rows.length - 8)}</div></div>)}
    </>
  );
}

/** Their words with no lines under them, where the page isn't asking them to write there. A blank one has a line. */
function Plain({ b, path }: { b: Book; path: string }) {
  const { narrow } = useContext(PageCtx);
  const space = spaceIn(b, path);
  const was = b.crossings[path]?.original;
  const now = current(b, path);
  const [old, said] = was && !narrow ? beside(was, now, space) : [was ?? "", narrow ? now : clip(now, space)];
  const [size, line] = narrow ? [18, 25] : sized(`${old} ${said}`.trim(), space);
  return <div style={{ minHeight: line, fontSize: size, lineHeight: `${line}px`, fontStyle: "italic", overflowWrap: "anywhere", textWrap: "balance", borderBottom: said ? undefined : "1.25px solid rgba(60,45,30,.26)" }}>{old && <span style={{ textDecoration: "line-through", color: "#7a6850" }}>{old} </span>}{said}</div>;
}

/** One thing to leave behind, crossed out as they choose it: what it gave them, and what will do that instead. What sets a habit off isn't crossed out, because that will still happen. */
function LeftBehind({ b, i }: { b: Book; i: number }) {
  const { narrow } = useContext(PageCtx);
  const { t = "", when } = leaving(b)[i] ?? {};
  const [was] = useState(t);
  const cue = when && { text: `When ${when}, I`, w: 443, size: 20 };
  return (
    <Spot k={`leave.${i}`} label={(when ? habitSays({ when, does: t }) : t) || "Something to leave behind"} style={{ marginTop: i ? 30 : 18 }}>
      {cue && <div style={{ fontSize: narrow ? 20 : sized(cue.text, cue)[0], lineHeight: "26px", overflowWrap: "anywhere" }}>When <i>{narrow ? when : clip(when, { ...cue, w: 370 })}</i>, I</div>}
      <div style={{ display: "flex", alignItems: "flex-end", minHeight: cue ? 40 : 46, paddingBottom: 5, borderBottom: "1.5px solid #8a4f1c", fontSize: narrow ? 24 : [28, 24, 21, 18.5].find((size) => linesOf(t, LEAVE.w, size) <= 1) ?? sized(t, LEAVE)[0], lineHeight: 1.25, fontStyle: "italic", color: "#4d3f30" }}>
        {t && <span style={{ position: "relative", display: "inline-block", overflowWrap: "anywhere", textDecoration: narrow ? "line-through #8a4f1c" : undefined }}>
          {narrow ? t : clip(t, LEAVE)}
          {!narrow && <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true" key={t} className={was === t ? undefined : "pl-inked"} style={{ position: "absolute", left: -4, top: 0, width: "calc(100% + 8px)", height: "100%", overflow: "visible" }}><path d="M0 14C18 11 34 15.5 52 12.5C70 10 84 14 100 11.5" fill="none" stroke="#8a4f1c" strokeWidth={1.7} strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>}
        </span>}
      </div>
      {([["gave", "Why I kept doing it"], ["instead", "So instead, I’ll"]] as const).map(([k, q]) => <div key={k} style={{ marginTop: 18 }}><div style={{ ...ask, fontSize: 16 }}>{q}</div><Put b={b} path={`c6.leave.${i}.${k}`} /></div>)}
    </Spot>
  );
}

/** A day torn off the calendar, or a blank one to write in by hand. */
function Leaf({ day }: { day: string }) {
  return (
    <div style={{ flex: "none", alignSelf: "flex-start", width: 58, borderRadius: 7, overflow: "hidden", background: "#fffaf0", border: "1px solid rgba(60,45,30,.24)", textAlign: "center" }}>
      <div style={{ background: "#8a4f1c", color: "#fffaf0", fontSize: 13, lineHeight: "19px", height: 19 }}>{day && MONTH_SHORT[Number(day.slice(5, 7)) - 1]}</div>
      <div style={{ fontSize: 27, lineHeight: "38px", height: 38 }}>{day && Number(day.slice(8))}</div>
    </div>
  );
}

/** How they'll help themselves do the other thing, and the day they'll do that. How it went stays open when the rest has dried. */
function HelpMyself({ b }: { b: Book }) {
  return (
    <>
      <Spot k="begin" label="How I’ll help myself do this" style={{ marginTop: 22 }}>
        <div style={{ fontSize: 21, lineHeight: 1.2 }}>How I’ll help myself do this</div>
        <div style={{ display: "flex", gap: 18, marginTop: 9 }}>
          <Leaf day={firstTime(b).day} />
          <div style={{ flex: 1, minWidth: 0 }}><Put b={b} path="c6.first.what" /></div>
        </div>
      </Spot>
      <Spot k="went" label="How it went" pen={false} style={{ margin: "14px 0 18px" }}><Asked q="How it went">{!current(b, "c6.first.how") && "Come back and fill this in"}</Asked><Put b={b} path="c6.first.how" /></Spot>
    </>
  );
}

/** Part VI ends here: the habit that makes room for their three, and how they'll help themselves do something else instead. */
function LeavePage({ b }: { b: Book }) {
  return (
    <Page b={b} n={31} part="Part VI · This year" gap={0}>
      <Head title={`The ${leaving(b)[1]?.t ? "habits" : "habit"} I’m leaving in ${b.year - 1}`} style={{ marginTop: 8, textWrap: "balance" }}>To make room for {roomForThem(b)}.</Head>
      <LeftBehind b={b} i={0} />
      {leaving(b)[1]?.t ? <LeftBehind b={b} i={1} /> : <HelpMyself b={b} />}
      <Written b={b} ch="c6" />
    </Page>
  );
}

function WeekPage({ b }: { b: Book }) {
  const { narrow } = useContext(PageCtx);
  const instead = leaving(b).filter((l) => l.t && l.instead?.trim()).map((l) => {
    const so = l.instead!.trim().replace(/^I(?:[’']ll| will)\s+/i, "").replace(/[.]$/, "");
    return { when: l.when, t: (l.when || l.t).replace(/[.]$/, ""), so: /^(I\b|[A-Z]{2})/.test(so) ? so : so.charAt(0).toLowerCase() + so.slice(1) };
  });
  const says = (l: (typeof instead)[number]) => `${l.when ? "When" : "Instead of"} ${l.t}, I’ll ${l.so}`;
  const [font, line] = narrow ? [17, 25] : ([[17, 25], [15.5, 21], [14, 18]] as const).find(([f, h]) => instead.reduce((x, l) => x + h * linesOf(says(l), 443, f), 0) <= 80) ?? [13, 16];
  const under = instead.reduce((x, l) => x + 6 + line * linesOf(says(l), 443, font), 0);
  return (
    <Page b={b} n={34} part="Part VII · Working back" gap={0}>
      <Head title={`An ordinary week in ${b.year}`} style={{ margin: "8px 0 14px" }}>What I’ll do, and the days I’ll do it.</Head>
      <Week b={b} even={462} most={572 - under} />
      {instead.length > 0 && (
        <div style={{ borderTop: "1px solid rgba(60,45,30,.26)", paddingTop: 2 }}>
          {instead.map((l, i) => <div key={i} style={{ marginTop: 6, fontSize: font, lineHeight: `${line}px`, overflowWrap: "anywhere" }}>{l.when ? "When" : "Instead of"} <i>{l.t}</i>, I’ll <i>{l.so}</i></div>)}
        </div>
      )}
    </Page>
  );
}

/** The least they'll do for each, on the fridge sheet. */
function Least({ b }: { b: Book }) {
  return [0, 1, 2].map((i) => (
    <div key={i} style={{ display: "flex", gap: 8 }}>
      <span style={{ flex: "none", width: 14, fontSize: 18, lineHeight: "28px", color: "#8a4f1c" }}>{i + 1}</span>
      <div style={{ flex: 1, minWidth: 0 }}><Put b={b} path={`c7.plan.${i}.least`} w={415} n={1} line={28} /></div>
    </div>
  ));
}

/** What one of them takes most weeks, and an arrow to the least they'll do on a bad one. */
const LEAST_COLS: CSSProperties = { display: "grid", gridTemplateColumns: "22px minmax(0, 146fr) 64px minmax(0, 205fr)", alignItems: "center" };
function Minimum({ b, i }: { b: Book; i: number }) {
  const { narrow } = useContext(PageCtx);
  const g = goals(b)[i];
  const week = current(b, stopPath(i, "week")).trim();
  const [size, line] = narrow || linesOf(week, 144, 15.5) < 3 ? [15.5, 21] : [14, 18];
  return (
    <Spot k={`least.${i}`} label={`${g?.title ?? `My ${ORDER[i].toLowerCase()}`}: the minimum I’ll do`} style={{ ...LEAST_COLS, minHeight: 56, marginTop: i ? 10 : 6 }}>
      <span style={{ fontSize: 18, color: "#8a4f1c" }}>{i + 1}</span>
      <div style={{ minHeight: line, fontSize: size, lineHeight: `${line}px`, fontStyle: "italic", color: "#5b4a36", overflowWrap: "anywhere", textWrap: "balance", borderBottom: week ? undefined : "1.25px solid rgba(60,45,30,.26)" }}>{narrow ? week : cut(week, 144, size, 3)}</div>
      <svg viewBox="0 0 48 24" width={48} height={24} aria-hidden="true" fill="none" stroke="#8a4f1c" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" style={{ justifySelf: "center" }}><path d="M2 13.5C13 10.5 28 10.6 44.5 12.2M36.5 5.2C39 8.4 41.6 10.6 45 12.2C41.4 13.6 38.4 16 36 19.4" /></svg>
      <Plain b={b} path={`c7.plan.${i}.least`} />
    </Spot>
  );
}

function BadWeek({ b }: { b: Book }) {
  const { narrow } = useContext(PageCtx);
  const q: CSSProperties = { fontSize: 18, lineHeight: "25px" };
  const has = (path: string) => !!current(b, path).trim();
  const asks = list<string>(b, "c7.corner.asks");
  // What gives a bad week away only makes sense with someone there to see it. An older book can have it without.
  const someone = has("c7.corner.name") || asks.length > 0;
  const said = current(b, "c7.said").trim();
  const was = b.crossings["c7.said"]?.original;
  const [size, tall] = narrow ? [24, 1.3] : ([[27, 1.3, 1], [24, 1.3, 1], [22, 1.27, 2], [18, 1.25, 2]] as const).find(([f, , n]) => linesOf(said, 425, f) <= n) ?? [16, 1.25];
  return (
    <Page b={b} n={35} part="Part VII · Working back" gap={0}>
      <Head title="On a bad week" style={{ margin: "8px 0 0" }}>One will come. It doesn’t undo the good ones.</Head>
      <div style={{ ...LEAST_COLS, marginTop: 16, alignItems: "baseline", lineHeight: "22px" }}><span /><span style={ask}>Most weeks</span><span /><span style={{ fontSize: 18 }}>The minimum I’ll do</span></div>
      {[0, 1, 2].map((i) => <Minimum key={i} b={b} i={i} />)}
      <Spot k="who" label="Someone to hold me accountable" style={{ marginTop: 14, borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 8, display: "flex", flexWrap: narrow ? "wrap" : undefined, columnGap: 12, alignItems: "baseline" }}>
        <span style={{ flex: "none", fontSize: 18, lineHeight: "32px" }}>Someone to hold me accountable</span>
        <div style={{ flex: "1 1 120px", minWidth: 0 }}><Put b={b} path="c7.corner.name" /></div>
      </Spot>
      {(someone || has("c7.sign")) && (
        <Spot k="sign" label={someone ? "How they’ll know it’s a bad week" : "How I’ll know it’s a bad week"} style={{ marginTop: 10 }}>
          <div style={{ ...ask, lineHeight: "19px" }}>{someone ? "They’ll" : "I’ll"} know it’s a bad week when</div>
          <Put b={b} path="c7.sign" />
          {someone && <div style={{ marginTop: 6, display: "flex", flexWrap: narrow ? "wrap" : undefined, alignItems: "center", columnGap: 12 }}><span style={{ ...ask, flex: "none", lineHeight: "24px" }}>Then they’ll</span><Ringed options={ASKS.map((a) => a[0].toLowerCase() + a.slice(1))} on={asks.map((a) => a[0].toLowerCase() + a.slice(1))} size={15} /></div>}
        </Spot>
      )}
      <Spot k="said" label="And I’ll remember" style={{ marginTop: narrow ? 24 : 18 }}>
        <div style={q}>And I’ll remember</div>
        <div style={{ minHeight: 40, padding: "4px 0 0 7px", fontSize: size, lineHeight: tall, textWrap: "balance", overflowWrap: "anywhere", borderBottom: said ? undefined : "1.25px solid rgba(60,45,30,.26)" }}>
          {was && <div style={{ fontSize: 14.5, lineHeight: "20px", fontStyle: "italic", textDecoration: "line-through", color: "#7a6850" }}>{narrow ? was : cut(was, 425, 14.5, 1)}</div>}
          {said && <Lit>{said}</Lit>}
        </div>
      </Spot>
      <Written b={b} ch="c7" />
    </Page>
  );
}

/** The sheet for the fridge: their three, where each goes in a week, and the least they'll do on a bad one. It's printed on its own, not bound in. */
function Fridge({ b }: { b: Book }) {
  return (
    <Page b={b} n={0} noHead gap={14} pad="52px 56px 40px 60px">
      <div style={{ fontSize: 25, lineHeight: "32px" }}>{theyHappen(b)}</div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={i ? { ...rule, paddingTop: 10 } : undefined}>
          <div style={{ display: "flex" }}><GoalLine b={b} i={i} size={21} /></div>
        </div>
      ))}
      <div style={{ marginTop: 6 }}><Week b={b} even={280} most={345} small={14} label={[60, 16]} /></div>
      <div style={{ marginTop: 4 }}><div style={{ fontSize: 17, lineHeight: "24px", color: "#7a6850" }}>On a bad week, the minimum</div><Least b={b} /></div>
    </Page>
  );
}

/** What goes on a board, in three lines: the reason to choose one picture over another. */
const GOES_ON: [string, string][] = [
  ["Moments, not things.", "Everyone round the table, not the house."],
  ["Ordinary days as well as big ones.", "A quiet morning counts too."],
  ["Words I’ll need to hear.", "For when a picture won’t do."],
];

/** Part V opens on what a vision board is, then the four things it's made of, as cards in the places they have over the page. */
function FourPage({ b }: { b: Book }) {
  const { pick, narrow } = useContext(PageCtx);
  const like = pick && !isDry(b, "c5.four") ? fourLike(b) : [];
  return (
    <Opener b={b} n={23} ch="c5" title="My board" big={null}>
      <div>
        <div style={{ fontSize: 25, lineHeight: "32px" }}>The life I want, in pictures</div>
        <p style={{ margin: "6px 0 12px", fontSize: 17, lineHeight: "25px", textWrap: "balance" }}>A vision board is somewhere I can see the life I’m working towards. I’ll come back to it all year, most of all on flat days.</p>
        <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {GOES_ON.map(([what, so]) => <li key={what} style={{ ...rule, padding: "7px 0 8px", fontSize: 15.5, lineHeight: "21px", color: "#5b4a36" }}><span style={{ fontSize: 17, color: "#1f1a14" }}>{what}</span> {so}</li>)}
        </ul>
      </div>
      <Spot k="four" label="What are the four things I value most in a good life?" style={{ padding: "8px 0 10px" }}>
        <div style={{ fontSize: 22, lineHeight: "28px", textWrap: "balance" }}>What are the four things I value most in a good life?</div>
        <div style={{ position: "relative", display: "grid", gridTemplate: `repeat(2, ${narrow ? 88 : 104}px) / 1fr 1fr`, gridAutoFlow: "column", gap: narrow ? "5px 12px" : "6px 16px", marginTop: 10 }}>
          {/* The fold between the two pages of the board. */}
          <span aria-hidden="true" style={{ position: "absolute", left: "50%", top: -4, bottom: -4, borderLeft: "1px solid rgba(60,45,30,.28)" }} />
          {four(b).map((t, i) => {
            const [bg, fg] = TILE[HUE[i]];
            return (
              <div key={i} style={{ minWidth: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: narrow ? "0 6px" : "0 12px", borderRadius: 2, background: bg, color: fg, textAlign: "center", textWrap: "balance", overflowWrap: "anywhere", ...(t ? { fontSize: tileSize(t, narrow ? 128 : 196, 92, narrow ? 20 : 26), lineHeight: 1.15 } : { fontStyle: "italic", fontSize: narrow ? 13.5 : 15, lineHeight: narrow ? "17px" : "20px" }) }}>
                {t || (like[i] && <span className="pl-noprint">{like[i]}</span>)}
              </div>
            );
          })}
        </div>
      </Spot>
    </Opener>
  );
}

/** The board, across pages 24 and 25: an open canvas (book/Board.tsx). Under it, the line Part IV ended on, and where the part is finished. */
function BoardPage({ b, n, photos }: { b: Book; n: 24 | 25; photos: Record<string, string> }) {
  const line = current(b, "c4.sentence");
  return (
    <Page b={b} n={n} part={n === 24 ? "Part V · My board" : undefined} gap={10}>
      <BoardCanvas b={b} page={n === 24 ? 0 : 1} photos={photos} foot={line && <div style={{ fontSize: 15.5, lineHeight: 1.35, fontStyle: "italic", color: "#5b4a36", overflowWrap: "anywhere" }}>In five years, I want to be {line}</div>} />
      {n === 25 && <div style={{ position: "absolute", left: 60, right: 56, bottom: 68, height: 52, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}><Written b={b} ch="c5" top={0} /></div>}
    </Page>
  );
}

function Notes({ b }: { b: Book }) {
  return (
    <Page b={b} n={36} part={b.title} gap={10}>
      <Head title="Notes" />
      <Spot k="note.30" label="Notes"><Put b={b} path="notes.30" /></Spot>
    </Page>
  );
}

/** The seal: pressed and held where it goes on the page. It fills round as it's held, and letting go early takes it back. */
function Press({ onSeal }: { onSeal?: () => void }) {
  const [held, setHeld] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; setHeld(0); };
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  const hold = () => {
    if (timer.current || !onSeal) return;
    const t0 = Date.now();
    timer.current = setInterval(() => { const v = Math.min(1, (Date.now() - t0) / 1200); setHeld(v); if (v >= 1) { stop(); onSeal(); } }, 30);
  };
  return (
    <button type="button" className="pl-press" aria-label="Press and hold to seal your book, or press Enter" style={{ "--held": `${held * 360}deg` } as CSSProperties} onPointerDown={hold} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (e.detail === 0) onSeal?.(); }}>
      <span>Press and hold</span>
    </button>
  );
}

/** The last page: their three, and the seal under them, so that sealing it is meaning them. In the open book it's sealed and closed from here. */
function SealPage({ b }: { b: Book }) {
  const { narrow, live, seal, close } = useContext(PageCtx);
  const three = goals(b);
  const round: CSSProperties = { marginTop: narrow ? 30 : 44, flex: "none", width: 210, height: 210, borderRadius: "50%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" };
  const under: CSSProperties = { fontSize: 18, lineHeight: 1.5, marginTop: narrow ? 26 : 34, maxWidth: 370, textWrap: "balance" };
  const again = <div style={under}>Open it again in March, September and December, and see how your three are going.</div>;
  return (
    <Page b={b} n={LAST_PAGE} noHead gap={0} pad="92px 60px 40px" style={{ alignItems: "center", textAlign: "center" }}>
      {three.length ? (
        <>
          <div style={{ fontSize: 19, lineHeight: 1.3, color: "#5b4a36" }}>In {b.year}, {three.length > 1 ? "these happen" : "this happens"}</div>
          <ol style={{ listStyle: "none", margin: "12px 0 0", padding: 0, display: "grid", gap: 9, maxWidth: "100%" }}>
            {three.map((g) => {
              const name = capital(g.title);
              const [one] = sized(name, { w: 415, size: 28, line: 38 });
              const size = narrow ? 25 : one < 22 ? 21 : one; // a long one goes onto a second line before it goes small
              return <li key={g.title} style={{ fontSize: size, lineHeight: size < 22 ? "27px" : "38px", textWrap: "balance", overflowWrap: "anywhere", paddingLeft: 9 }}><Lit>{name}</Lit></li>;
            })}
          </ol>
        </>
      ) : <div style={{ fontSize: 30, lineHeight: 1.2, textWrap: "balance" }}>{b.sealedAt ? "This book is finished" : `The last page of ${b.title}`}</div>}
      {b.sealedAt ? (
        <>
          <div className="pl-sealed" style={{ ...round, background: "radial-gradient(circle at 35% 30%,#4f6e55,#2f4a35 55%,#1d3024)", color: "#efe2c4", boxShadow: "inset 0 0 0 5px rgba(239,226,196,.25)" }}>
            <div style={{ fontSize: 15 }}>Sealed</div><div style={{ fontSize: 34, lineHeight: 1.15 }}>{b.year}</div><div style={{ fontSize: 14, fontStyle: "italic" }}>{longDate(b.sealedAt)}</div>
          </div>
          {again}
          {live && <button type="button" className="pl-btn pl-onpage" onClick={close}>Close the book</button>}
        </>
      ) : live && canSeal(b) ? (
        <>
          <div style={{ marginTop: round.marginTop }}><Press onSeal={seal} /></div>
          <div style={{ ...under, fontSize: 17, color: "#5b4a36" }}>This finishes the book, and can’t be undone. You can still read it, and cross lines out.</div>
        </>
      ) : (
        <>
          <div style={{ ...round, border: "1px dashed rgba(60,45,30,.4)" }}><span style={{ ...ask, fontSize: 17 }}>Seal here</span></div>
          {live ? <div style={{ ...under, fontSize: 17, color: "#5b4a36" }}>Come back to this once all seven parts are written.</div> : again}
        </>
      )}
    </Page>
  );
}

/** One page of the book by number, 1 to 37, or 0 for the fridge sheet. In print, page 1 is the cover and 38 the back of it (BookReader) `photos` maps photo ids to object URLs. */
export function BookPage({ b, n, photos = {} }: { b: Book; n: number; photos?: Record<string, string> }) {
  switch (n) {
    case 1: return <P1 b={b} />;
    case 0: return <Fridge b={b} />;
    case 2: return <P2 b={b} />;
    case 3: return <P3 b={b} />;
    case 4: return <Months b={b} n={4} from={0} photos={photos} />;
    case 5: return <Months b={b} n={5} from={6} photos={photos} />;
    case 6: return <P6 b={b} />;
    case 7: return <P7 b={b} />;
    case 8: return <P8 b={b} />;
    case 9: return <P9 b={b} />;
    case 10: return <P10 b={b} />;
    case 11: return <P11 b={b} />;
    case 12: return <P12 b={b} />;
    case 13: return <P13 b={b} />;
    case 14: return <P14 b={b} />;
    case 15: return <P15 b={b} />;
    case 16: return <NightSky b={b} n={16} />;
    case 17: return <P17 b={b} />;
    case 18: return <MapPage b={b} n={18} />;
    case 19: return <MapPage b={b} n={19} />;
    case 20: return <ScenePage b={b} />;
    case 21: return <P21 b={b} />;
    case 22: return <P22 b={b} />;
    case 23: return <FourPage b={b} />;
    case 24: return <BoardPage b={b} n={24} photos={photos} />;
    case 25: return <BoardPage b={b} n={25} photos={photos} />;
    case 26: case 27: case 28: case 29: return <CalendarPage b={b} n={n} />;
    case 30: return <ThreePage b={b} />;
    case 31: return <LeavePage b={b} />;
    case 32: return <PathsPage b={b} n={32} />;
    case 33: return <PathsPage b={b} n={33} />;
    case 34: return <WeekPage b={b} />;
    case 35: return <BadWeek b={b} />;
    case 36: return <Notes b={b} />;
    default: return <SealPage b={b} />;
  }
}
