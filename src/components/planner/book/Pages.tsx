import { Fragment, useContext, useState, type CSSProperties, type ReactNode } from "react";
import { current, list, longDate, rows, str, type Book, type ChapterId } from "@/lib/planner/book";
import { AREAS5, ASKS, CHAPTERS, COVER_NAMES, DAYS, FELT, GLAD, LITTLE_PARTS, LIVING_Q, MAP, NOW, VALUE_ROWS, WEEKDAY, mapRows } from "@/lib/planner/content";
import {
  cameBefore, five, hopes, knownBefore, MONTH_NAMES, MONTH_SHORT, acrossLife, branchOf, capital, goals, heldDays, heldIn, leaving, listedBefore, livedBefore, moreOf, months, pastYear, roomy,
  notChosen, remembered, things, values,
} from "@/lib/planner/derive";
import { waits } from "@/lib/planner/places";
import { MOST_WORDS, boardWords } from "@/lib/planner/board";
import { BoardCanvas } from "./Board";
import { seasonMonths } from "@/lib/planner/dates";
import { countryOf, holidays } from "@/lib/planner/holidays";
import { BRANCH, HELD, LEAVE, STOP, TWIG, MONTH, beside, clip, cut, heldLine, linesOf, monthWide, sized, spaceIn, type Space } from "@/lib/planner/room";
import { YearRing } from "../YearRing";
import { Band } from "./Band";
import { GRID_W, LETTERS, MonthGrid, NameRing } from "./Calendar";
import { PageCtx, Spot, LaterSpot } from "./Spot";
import { chosenConstellation } from "@/lib/planner/constellations";
import { LAST_PAGE } from "@/lib/planner/places";
import { NightSky } from "./Sky";

// The 40 pages of "My 2027" (docs/arbor-year.md §6.1), drawn from the book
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
      <div style={{ marginTop: "auto", alignSelf: "stretch", padding: narrow ? "10px 26px 0" : 0, textAlign: n % 2 ? "right" : "left", fontFamily: SANS, fontSize: 12, color: "#5b4a36" }}>{n || ""}{n > 0 && n % 2 === 0 && n < 38 && <span style={{ marginLeft: 14 }}>{b.title}</span>}</div>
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
    `December ${b.year + 4} · what’s real by then · an ordinary Tuesday · a letter from me`,
    "A few words that matter · my board",
    `What it already holds · my three · what I’m leaving in ${b.year - 1} · what ${b.year} is for`,
    "Back from December · my week · when it gets hard · my first week",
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

/** A short prompt with its line beside it, or under it on a phone. */
function Row({ q, children, w = 118 }: { q: ReactNode; children: ReactNode; w?: number }) {
  const { narrow } = useContext(PageCtx);
  return (
    <div style={{ display: "flex", flexDirection: narrow ? "column" : "row", gap: narrow ? 0 : 8 }}>
      <span style={{ ...ask, flex: "none", width: narrow ? undefined : w, lineHeight: narrow ? 1.3 : "26px", whiteSpace: narrow ? undefined : "nowrap" }}>{q}</span>
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
    </div>
  );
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
      {line("notice", "Side by side, I notice")}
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
    ["What people come to me for", first("c2.others.come", "c2.comeTo.message", "c2.comeTo.friends")],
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

/** The middle of a map, on the fold: each page draws its half. */
function Fold({ left, y, a, under }: { left: boolean; y: number; a: ReactNode; under?: ReactNode }) {
  const x = left ? W : 0;
  const at = left ? W - 7 : 7;
  return (
    <>
      <ellipse cx={x} cy={y} rx={88} ry={46} fill="#f1e6cf" transform={`rotate(-2 ${x} ${y})`} />
      <g fill="#1f1a14" stroke="none" textAnchor={left ? "end" : "start"}>
        <text x={at} y={under ? y - 3 : y + 6} fontSize={under ? 15.5 : 19}>{a}</text>
        {under && <text x={at} y={y + 17} fontSize={15.5} fontStyle="italic">{under}</text>}
      </g>
    </>
  );
}
const drawn: CSSProperties = { position: "absolute", left: 0, top: 0, pointerEvents: "none" };

/** Part IV opens on the date they're writing from, and who's there: how old everyone is by then fills the page. */
function P18({ b }: { b: Book }) {
  return (
    <Opener b={b} n={20} ch="c4" title="Five years from now" big={<Head title={`December ${b.year + 4}`}>Before anything else: how old everyone is by then.</Head>}>
      <Ages b={b} />
      <div style={{ marginTop: 14 }}><Line1 b={b} k="later" path="c4.later" q="What I don’t want to leave until later with them" /></div>
    </Opener>
  );
}

/** One of the few they've chosen: its number, its name on a line with the part of life it's from, and what they write under it. */
function Chosen({ n, name, part, children }: { n: number; name: ReactNode; part?: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 14 }}>
      <span aria-hidden="true" style={{ flex: "none", width: 22, fontSize: 34, lineHeight: "40px", color: "#8a4f1c" }}>{n}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, height: 40, paddingBottom: 5, borderBottom: "1.5px solid #8a4f1c" }}>
          <span style={{ minWidth: 0, fontSize: 21, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</span>
          <span style={{ flex: "none", fontFamily: SANS, fontSize: 12, lineHeight: "18px", color: "#8a4f1c" }}>{part}</span>
        </div>
        <div style={{ paddingTop: 3 }}>{children}</div>
      </div>
    </div>
  );
}

/** The map, narrowed down: five of its hopes at most. Each has the hope itself as its heading, and under it what's real by then. */
function FivePage({ b }: { b: Book }) {
  const all = five(b);
  return (
    <Page b={b} n={21} part="Part IV · Five years from now" gap={14}>
      <Spot k="five" label="Choose five from my map"><Head title="What’s real by then">Five at most, from my map. Something I could photograph.</Head></Spot>
      <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 6 }}>
        {/* All five are there from the start, so the page shows what it's for. An empty one opens the choosing. */}
        {[0, 1, 2, 3, 4].map((j) => {
          const r = all[j];
          return r ? (
            <Spot key={j} k={`real.${j}`} label={`${r.hope}: what’s real by ${b.year + 4}`}><Chosen n={j + 1} part={MAP[r.i]?.name} name={r.hope}><Put b={b} path={`c4.five.${j}.t`} /></Chosen></Spot>
          ) : (
            <Spot key={j} k="five" pen={false} label="Choose five from my map"><Chosen n={j + 1} name={<span style={{ ...ask, fontSize: 14.5 }}>{j === all.length ? "One from my map" : ""}</span>}><Lines n={TWIG.n} w={TWIG.w} size={TWIG.size} line={TWIG.line} /></Chosen></Spot>
          );
        })}
      </div>
    </Page>
  );
}

/** How old they and the people closest to them will be. The page adds the five years. */
function Ages({ b }: { b: Book }) {
  const { narrow } = useContext(PageCtx);
  const people = rows<{ name: string; age: string; rel?: string }>(b, "c4.date.people");
  const my = Number(str(b, "c4.date.myAge"));
  const year = b.year + 4;
  // A section each: who it is on the line, and under it who they are to me and what the number is.
  const person = (key: number | string, name: string, who: string, age: number) => (
    <div key={key} style={{ paddingTop: narrow ? 8 : 12 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, height: 38, paddingBottom: 6, borderBottom: "1px solid rgba(60,45,30,.3)" }}>
        <span style={{ minWidth: 0, fontSize: 23, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</span>
        <span style={{ flex: "none", fontSize: 34, lineHeight: 0.95 }}>{age ? age + 5 : ""}</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, ...ask, fontSize: 13.5, paddingTop: 4, height: 22 }}>
        <span style={{ fontStyle: who ? "italic" : undefined, color: who ? "#5b4a36" : "#8c7b63", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{who || "Who they are to me"}</span>
        <span style={{ flex: "none", color: "#8c7b63" }}>in {year}</span>
      </div>
    </div>
  );
  return (
    <Spot k="date" label="How old we’ll all be">
      {person("me", "Me", " ", my)}
      {[0, 1, 2, 3].map((i) => person(i, people[i]?.name ?? "", people[i]?.rel?.trim() ?? "", people[i]?.name ? Number(people[i].age) : 0))}
    </Spot>
  );
}

/** Part IV ends on the one line that sums it up. It's written last, once the day and the letter are down. */
function P21Last({ b }: { b: Book }) {
  return (
    <Page b={b} n={24} part="Part IV · Five years from now" gap={16}>
      <div style={{ marginTop: 150 }}>
        <LaterSpot k="sentence" label="In five years, I want to be" waiting={waits(b, "sentence")} head="Leave this one for last" start="It’s easier once the letter is written.">
          <Ask q="So in five years, I want to be"><Put b={b} path="c4.sentence" /></Ask>
        </LaterSpot>
      </div>
      <Written b={b} ch="c4" />
    </Page>
  );
}

// The map of their life, across pages 18 and 19, which is all of Part III. They're in the middle, on the fold, and each
// part of life is a branch with room for four hopes. Nothing on it has a date.
const MAP_TOP = [176, 298, 450, 572];
const MAP_MID = 422;
/** Where each branch leaves the middle, measured in from the fold and down the page. */
const MAP_FROM: [number, number][] = [[34, MAP_MID - 43], [80, MAP_MID - 18], [80, MAP_MID + 18], [34, MAP_MID + 43]];

function MapPage({ b, n }: { b: Book; n: 18 | 19 }) {
  const { narrow } = useContext(PageCtx);
  const all = hopes(b);
  const left = n === 18;
  /** A place across the page, given as how far it is from the fold. */
  const x = (fromFold: number) => (left ? W - fromFold : fromFold);
  const end = left ? 60 + BRANCH.w : W - 56 - BRANCH.w;
  return (
    <Page b={b} n={n} opens={left || !narrow ? ["c3", "My life"] : undefined} only={left ? "title" : "picture"} part={narrow && !left ? "Part III · My life" : undefined} gap={14} pad="0 56px 40px 60px">
      {left || narrow
        ? <Head title={left ? "Everything I hope for" : "…and the rest of it"}>{left && "A branch for each part of my life. As many as come, and no dates."}</Head>
        : <div style={{ fontSize: 15.5, lineHeight: 1.35, color: "#5b4a36", textAlign: "right", paddingTop: 32 }}>Leave a part empty if nothing comes.</div>}
      {!narrow && (
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" fill="none" stroke="#8a4f1c" strokeWidth={1.5} strokeLinecap="round" style={drawn}>
          {MAP_TOP.map((top, i) => {
            const [fx, fy] = MAP_FROM[i];
            const y = top + 43;
            const lean = Math.min(30, Math.abs(x(fx) - end) * 0.7) * (left ? 1 : -1);
            return <path key={i} d={`M${x(fx)} ${fy}C${x(fx + 4)} ${fy * 0.45 + y * 0.55} ${end + lean} ${y} ${end} ${y}`} />;
          })}
          <Fold left={left} y={MAP_MID} a={left ? "My" : "life"} />
        </svg>
      )}
      {mapRows(n).map((i, row) => {
        const m = MAP[i];
        const path = `c3.life.${m.id}`;
        return (
          <Spot key={i} k={`life.${i}`} label={`${m.name}: what I hope for`} style={narrow ? undefined : { position: "absolute", top: MAP_TOP[row], left: left ? 60 : W - 56 - BRANCH.w, width: BRANCH.w }}>
            <div style={{ height: 19, fontFamily: SANS, fontSize: 12.5, lineHeight: "16px", color: "#8a4f1c" }}>{m.name}</div>
            {b.crossings[path] ? <Put b={b} path={path} /> : <ThingLines all={all[i]} space={BRANCH} />}
          </Spot>
        );
      })}
      {!left && <div style={narrow ? undefined : { position: "absolute", left: 60, right: 56, top: 700 }}><Written b={b} ch="c3" /></div>}
    </Page>
  );
}

function P21({ b }: { b: Book }) {
  return (
    <Page b={b} n={22} part="Part IV · Five years from now" gap={14}>
      <Head title="An ordinary Tuesday">In {b.year + 4}. One I’d be glad to wake up to, not a holiday.</Head>
      {WEEKDAY.map((w) => (
        <Spot key={w.id} k={`weekday.${w.id}`} label={w.label} style={{ display: "flex", gap: 10 }}>
          <span style={{ width: 66, flex: "none", fontSize: 16.5, lineHeight: "26px" }}>{w.label}</span>
          <div style={{ flex: 1, minWidth: 0 }}><Put b={b} path={`c4.weekday.${w.id}.text`} /></div>
        </Spot>
      ))}
      <Spot k="glad" label="Would I be glad to live this day?" style={{ ...rule, paddingTop: 12, marginTop: 6 }}>
        <div style={{ fontSize: 18, lineHeight: 1.3 }}>Would I be glad to live this day?</div>
        <div style={{ marginTop: 5 }}><Ringed options={GLAD} on={str(b, "c4.glad")} size={17} /></div>
      </Spot>
    </Page>
  );
}

function P22({ b }: { b: Book }) {
  return (
    <Page b={b} n={23} part="Part IV · Five years from now" gap={9}>
      <Spot k="letter" label={`A letter from me in ${b.year + 4}`} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <Head title={`A letter from me in ${b.year + 4}`}>What would I most want to hear?</Head>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}><div style={{ width: 170 }}><Put b={b} path="c4.letter.place" /></div><span style={{ ...ask, lineHeight: "26px" }}>December {b.year + 4}</span></div>
        <div style={{ fontSize: 19 }}>Dear {b.name || "me"},</div>
        <Put b={b} path="c4.letter.body" />
      </Spot>
      <Spot k="nearly" label="What nearly got in the way"><Ask q="What nearly got in the way, and how I got past it"><Put b={b} path="c4.letter.nearly" /></Ask></Spot>
      <div style={{ alignSelf: "flex-end", fontSize: 18, fontStyle: "italic" }}>Love, me</div>
    </Page>
  );
}

/** One of their three, as it heads its lines on page 34 and the fridge sheet. A long one is written smaller, never cut off. */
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

// Working back, across pages 32 and 33. Each of their three is a path that starts at the right, with what they wrote on
// the map, and is filled in going left: the end of this year, the two season check-ins before it, then an ordinary week.
const BACK_TOP = [186, 366, 546];
/** Where a stop starts across its page. Two to a page. */
const STOP_X = [60, 298];

/** What a month already holds, and whether there's room in it. */
function HeldMonth({ b, i, off }: { b: Book; i: number; off: number[] }) {
  const { narrow } = useContext(PageCtx);
  const mine = heldIn(b, i);
  const room = roomy(b).includes(i);
  const [was] = useState(room);
  const letters = <div aria-hidden="true" style={{ ...weekdays, marginBottom: 2 }}>{LETTERS.map((x, j) => <span key={j}>{x}</span>)}</div>;
  return (
    <Spot k={`held.${i}`} label={MONTH_NAMES[i]} style={{ display: "flex", flexWrap: narrow ? "wrap" : undefined, height: narrow ? undefined : 92, borderTop: "1px solid rgba(60,45,30,.2)", padding: narrow ? "10px 0 14px" : "4px 0 0" }}>
      <div style={{ width: narrow ? "100%" : 86, flex: "none", fontSize: narrow ? 19 : 17, lineHeight: narrow ? "30px" : "21px" }}>
        <span style={{ position: "relative", display: "inline-block" }}>{MONTH_NAMES[i]}{room && <NameRing fresh={!was} />}</span>
      </div>
      <div style={{ width: narrow ? undefined : HELD.w, flex: narrow ? 1 : "none", minWidth: 0, marginRight: 16 }}>
        {Array.from({ length: HELD.rows }, (_, j) => {
          const d = mine[j];
          return (
            <div key={j} style={{ height: narrow ? undefined : 20, minHeight: 20, borderBottom: "1px solid rgba(60,45,30,.24)", fontSize: HELD.font, lineHeight: "20px", fontStyle: "italic", overflowWrap: "anywhere" }}>
              {d && <><span style={{ fontFamily: SANS, fontStyle: "normal", fontSize: 12, color: "#8a4f1c", marginRight: 6 }}>{heldDays(d)}</span>{narrow ? d.label : heldLine(heldDays(d), d.label)}</>}
            </div>
          );
        })}
      </div>
      <div style={{ flex: "none", width: GRID_W }}>
        {narrow && letters}
        <MonthGrid year={b.year} month={i} off={off} taken={mine.map((d) => [Number(d.date.slice(8)), Number((d.to ?? d.date).slice(8))])} />
      </div>
    </Spot>
  );
}

const weekdays: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(7, 20px)", width: GRID_W, textAlign: "center", fontFamily: SANS, fontSize: 12, lineHeight: "16px", color: "#6b5a43" };

/** Part VI opens on the year itself, across two pages: what's in it before any goals are, and which months have room. */
function CalendarPage({ b, n }: { b: Book; n: 28 | 29 }) {
  const { narrow } = useContext(PageCtx);
  const left = n === 28;
  const where = countryOf(b);
  const off = where ? holidays(where.id, b.year) : [];
  return (
    <Page b={b} n={n} opens={left || !narrow ? ["c6", "This year"] : undefined} only={left ? "title" : "picture"} part={narrow && !left ? "Part VI · This year" : undefined} gap={0} pad="0 56px 40px 60px">
      <Head title={left ? `What ${b.year} already holds` : "And where there’s room"} style={{ marginTop: 12 }}>{left ? "Before any goals: ring the days that are taken." : "Then ring the name of each month with space in it."}</Head>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", minHeight: narrow ? 0 : 18, margin: narrow ? "10px 0 6px" : 0 }}>
        <span style={{ ...tag, color: "#a4561a", lineHeight: "16px" }}>{left && where && `${where.called} are in brown.`}</span>
        {!narrow && <div aria-hidden="true" style={weekdays}>{LETTERS.map((x, j) => <span key={j}>{x}</span>)}</div>}
      </div>
      {MONTH_NAMES.slice(left ? 0 : 6, left ? 6 : 12).map((m, j) => <HeldMonth key={m} b={b} i={j + (left ? 0 : 6)} off={off[j + (left ? 0 : 6)] ?? []} />)}
    </Page>
  );
}

/** The year along one line, with the month something starts in ringed. */
function StartsIn({ month }: { month: string }) {
  const { narrow } = useContext(PageCtx);
  const [was] = useState(month);
  return (
    <div style={{ display: narrow ? undefined : "flex", alignItems: "center", marginTop: 9 }}>
      <span style={{ ...ask, display: "block", width: 42, flex: "none", lineHeight: "20px" }}>Starts</span>
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: `repeat(${narrow ? 6 : 12}, 1fr)`, textAlign: "center", fontFamily: SANS, fontSize: narrow ? 13 : 11.5, lineHeight: narrow ? "30px" : "24px", color: "#5b4a36" }}>
        {MONTH_SHORT.map((m, i) => (
          <span key={m}><span style={{ position: "relative", display: "inline-block" }}>{m}{month === MONTH_NAMES[i] && <NameRing fresh={was !== month} by={narrow ? 8 : 4.5} style={{ top: narrow ? 2 : 1, height: narrow ? 26 : 22 }} />}</span></span>
        ))}
      </div>
    </div>
  );
}

/** Their three for the year, from the five: the one that matters most first, why it's this year, and the month it starts in. */
function ThreePage({ b }: { b: Book }) {
  const { narrow } = useContext(PageCtx);
  const three = goals(b);
  const waiting = notChosen(b).join(", ");
  return (
    <Page b={b} n={30} part="Part VI · This year" gap={0}>
      <Spot k="three" label="Choose my three from the five" style={{ marginTop: 8 }}><Head title={`My three for ${b.year}`}>From my five. First, the one I’d keep if I could only keep one.</Head></Spot>
      {[0, 1, 2].map((i) => {
        const g = three[i];
        return (
          <Spot key={i} k={g ? `mine.${i}` : "three"} pen={!!g} label={g ? `${g.title}: why this year, and when it starts` : "Choose my three from the five"} style={{ marginTop: i ? 26 : 16 }}>
            <Chosen n={i + 1} name={capital(g?.title)} part={branchOf(b, g)?.name}>
              <div style={{ ...ask, lineHeight: "20px" }}>Why this year, and not next?</div>
              <Put b={b} path={`c6.plan.${i}.why`} />
              <StartsIn month={g ? str(b, `c6.plan.${i}.start`) : ""} key={g?.title} />
            </Chosen>
          </Spot>
        );
      })}
      <div style={{ ...rule, marginTop: 24, paddingTop: 10, display: narrow ? undefined : "flex", gap: 14 }}>
        <span style={{ ...ask, flex: "none", lineHeight: "22px" }}>These can wait</span>
        <div style={{ fontSize: 16, lineHeight: "22px", fontStyle: "italic", overflowWrap: "anywhere" }}>{narrow ? waiting : cut(waiting, 335, 16, 3)}</div>
      </div>
    </Page>
  );
}

function Back({ b, n }: { b: Book; n: 32 | 33 }) {
  const { narrow } = useContext(PageCtx);
  const left = n === 32;
  const [first, second] = seasonMonths(b.year);
  const stops: [string, string][] = left ? [["week", "Most weeks, I’ll"], ["s0", `By ${first}, I’ve`]] : [["s1", `By ${second}, I’ve`], ["dec", `By December ${b.year}`]];
  const three = goals(b);
  return (
    <Page b={b} n={n} opens={left || !narrow ? ["c7", "Working back"] : undefined} only={left ? "title" : "picture"} part={narrow && !left ? "Part VII · Working back" : undefined} gap={narrow ? 14 : 0}>
      {left
        ? <Head title="Back from December" style={{ marginTop: 12 }}>Start at the right, with the end of the year.</Head>
        : narrow && <Head title="…from the end of the year" />}
      {!narrow && (
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" fill="none" stroke="#8a4f1c" strokeWidth={1.5} strokeLinecap="round" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
          {BACK_TOP.map((top, i) => {
            const y = top + 33;
            const bend = i % 2 ? 5 : -5;
            return (
              <g key={i}>
                <path d={left ? `M62 ${y}C200 ${y + bend} 400 ${y - bend} ${W} ${y}` : `M0 ${y}C160 ${y + bend} 340 ${y - bend} 497 ${y}`} />
                {STOP_X.map((sx) => <circle key={sx} cx={sx + 8} cy={y} r={5} fill="#f6efe0" />)}
                {!left && <circle cx={497} cy={y} r={7} fill="#8a4f1c" stroke="none" />}
              </g>
            );
          })}
        </svg>
      )}
      {[0, 1, 2].map((i) => {
        const from = branchOf(b, three[i]);
        const said = from ? `${from.name} · by ${b.year + 4}, I’ve ${from.t}` : three[i]?.title ?? "";
        return (
          <Spot key={i} k={`goal.${i}`} pen={!left} label={`Work back from ${three[i]?.title ?? `my ${ORDER[i].toLowerCase()}`}`} style={narrow ? undefined : { position: "absolute", top: BACK_TOP[i], left: 60, width: 443 }}>
            <div style={{ height: 20, fontFamily: SANS, fontSize: 12.5, lineHeight: "17px", color: "#8a4f1c", textAlign: left ? "left" : "right", paddingRight: left ? 0 : 14, whiteSpace: narrow ? undefined : "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{left ? i + 1 : said}</div>
            <div style={{ display: "flex", flexWrap: narrow ? "wrap" : undefined, gap: 33, paddingTop: 24 }}>
              {stops.map(([k, q]) => (
                <div key={k} style={{ width: STOP.w, flex: "none" }}>
                  <div style={{ ...ask, lineHeight: "20px" }}>{q}</div>
                  <Put b={b} path={`c7.plan.${i}.${k}`} />
                </div>
              ))}
            </div>
          </Spot>
        );
      })}
    </Page>
  );
}

/** One week, with a row for each of their three and the days it sits on ringed, so two on one evening show. */
function Week({ b, h = 58 }: { b: Book; h?: number }) {
  const three = goals(b);
  const edge = "1px solid rgba(60,45,30,.26)";
  const cols = { display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))" } as const;
  return (
    <div style={{ border: edge }}>
      <div style={cols}>{DAYS.map((d, j) => <span key={d} style={{ ...ask, textAlign: "center", lineHeight: "24px", borderLeft: j ? edge : undefined }}>{d}</span>)}</div>
      {[0, 1, 2].map((i) => {
        const on = list<string>(b, `c7.plan.${i}.days`);
        const does = current(b, `c7.plan.${i}.week`) || three[i]?.title || "";
        return (
          <Spot key={i} k={`week.${i}`} label={`The days for ${three[i]?.title ?? `my ${ORDER[i].toLowerCase()}`}`} style={{ borderTop: edge }}>
            <div style={{ display: "flex", gap: 7, padding: "3px 8px 0", height: 22, overflow: "hidden" }}>
              <span style={{ fontFamily: SANS, fontSize: 12.5, lineHeight: "19px", color: "#8a4f1c" }}>{i + 1}</span>
              <span style={{ fontSize: 14.5, lineHeight: "19px", fontStyle: "italic", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{does}</span>
            </div>
            <div style={cols}>{DAYS.map((d, j) => <span key={d} style={{ height: h, borderLeft: j ? edge : undefined, display: "grid", placeItems: "center" }}>{on.includes(d) && <span style={{ width: 40, height: 28, border: "1.5px solid #8a4f1c", borderRadius: "52% 48% 55% 45% / 60% 52% 48% 40%" }} />}</span>)}</div>
          </Spot>
        );
      })}
    </div>
  );
}

/** One thing to leave behind, crossed out as they choose it: what it gave them, and what will do that instead. */
function LeftBehind({ b, i }: { b: Book; i: number }) {
  const { narrow } = useContext(PageCtx);
  const t = leaving(b)[i]?.t ?? "";
  const [was] = useState(t);
  return (
    <Spot k={`leave.${i}`} label={t || "Something to leave behind"} style={{ marginTop: i ? 20 : 10 }}>
      <div style={{ display: "flex", alignItems: "flex-end", minHeight: 36, paddingBottom: 4, borderBottom: "1.5px solid #8a4f1c", fontSize: narrow ? 20 : sized(t, LEAVE)[0], lineHeight: 1.25, fontStyle: "italic", color: "#4d3f30" }}>
        {t && <span style={{ position: "relative", display: "inline-block", overflowWrap: "anywhere", textDecoration: narrow ? "line-through #8a4f1c" : undefined }}>
          {narrow ? t : clip(t, LEAVE)}
          {!narrow && <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true" key={t} className={was === t ? undefined : "pl-inked"} style={{ position: "absolute", left: -4, top: 0, width: "calc(100% + 8px)", height: "100%", overflow: "visible" }}><path d="M0 14C18 11 34 15.5 52 12.5C70 10 84 14 100 11.5" fill="none" stroke="#8a4f1c" strokeWidth={1.7} strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>}
        </span>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3, paddingTop: 4 }}>
        <Row q="What it gave me" w={114}><Put b={b} path={`c6.leave.${i}.gave`} /></Row>
        <Row q="So instead, I’ll" w={114}><Put b={b} path={`c6.leave.${i}.instead`} /></Row>
      </div>
    </Spot>
  );
}

/** Part VI ends here: what makes room for their three, then the whole year in a line. */
function LeavePage({ b }: { b: Book }) {
  return (
    <Page b={b} n={31} part="Part VI · This year" gap={0}>
      <Head title={`Leave in ${b.year - 1}`} style={{ marginTop: 8 }}>Two at most. Each gave me something, or I’d have stopped.</Head>
      {[0, 1].map((i) => <LeftBehind key={i} b={b} i={i} />)}
      <Spot k="yearFor" label={`${b.year} is for`} style={{ margin: "44px 0 24px", textWrap: "balance" }}>
        <div style={{ fontSize: 31, lineHeight: 1.2, marginBottom: 6 }}>{b.year} is for</div>
        <Put b={b} path="c6.yearFor" />
      </Spot>
      <Written b={b} ch="c6" />
    </Page>
  );
}

/** The week the paths come down to, and what they'll do when it doesn't go like that. */
function HardDays({ b }: { b: Book }) {
  const { narrow } = useContext(PageCtx);
  return (
    <Page b={b} n={34} part="Part VII · Working back" gap={5}>
      <Head title="My week">Where the three go, most weeks. Ring the days.</Head>
      <Week b={b} h={29} />
      <Head title="When it gets hard" style={{ marginTop: 8 }}>Missing a week doesn’t undo it.</Head>
      {[0, 1, 2].map((i) => (
        <Spot key={i} k={`stuck.${i}`} label={`When ${goals(b)[i]?.title ?? `my ${ORDER[i].toLowerCase()}`} gets hard`} style={rule}>
          <div style={{ display: "flex" }}><GoalLine b={b} i={i} size={18} /></div>
          {current(b, `c6.plan.${i}.why`) && <Row q="Why this year" w={128}><div style={{ ...ask, fontStyle: "italic", lineHeight: narrow ? 1.3 : "24px" }}>{narrow ? current(b, `c6.plan.${i}.why`) : cut(current(b, `c6.plan.${i}.why`), 300, 14.5, 1)}</div></Row>}
          <Row q="What could stop me" w={128}><Put b={b} path={`c7.plan.${i}.stop`} /></Row>
          <Row q="When it does, I’ll" w={128}><Put b={b} path={`c7.plan.${i}.ill`} /></Row>
        </Spot>
      ))}
    </Page>
  );
}

/** The sheet for the fridge: what the year is for, their three, and where each goes in a week. It's printed on its own, not bound in. */
function Fridge({ b }: { b: Book }) {
  return (
    <Page b={b} n={0} noHead gap={14} pad="52px 56px 40px 60px">
      <div style={{ fontSize: 17, color: "#7a6850" }}>{b.year} is for</div>
      <Put b={b} path="c6.yearFor" />
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ ...rule, paddingTop: 10 }}>
          <div style={{ display: "flex" }}><GoalLine b={b} i={i} size={21} /></div>
        </div>
      ))}
      <div style={{ marginTop: 10 }}><Week b={b} /></div>
    </Page>
  );
}

/** Part V opens on their few words: what the board is hung on. Each one becomes a piece of the board, over the page. */
function WordsPage({ b }: { b: Book }) {
  const words = boardWords(b);
  return (
    <Opener b={b} n={25} ch="c5" title="My board" big={<Spot k="words" label="My words"><Head title="A few words that matter">Three or four. One word each, for what I want my life to hold.</Head></Spot>}>
      <Spot k="words" pen={false} label="My words" style={{ display: "flex", flexDirection: "column", marginTop: 26 }}>
        {Array.from({ length: MOST_WORDS }, (_, i) => (
          <div key={i} style={{ height: 96, display: "flex", alignItems: "flex-end", paddingBottom: 10, borderBottom: "1px solid rgba(60,45,30,.26)", fontSize: 46, lineHeight: 1 }}>{words[i]}</div>
        ))}
      </Spot>
      <div style={{ ...ask, marginTop: 6 }}>Each word has a place on my board, over the page.</div>
    </Opener>
  );
}

/** The board, across pages 26 and 27: an open canvas (book/Board.tsx). Under it, the line Part IV ended on, and where the part is finished. */
function BoardPage({ b, n, photos }: { b: Book; n: 26 | 27; photos: Record<string, string> }) {
  const { narrow } = useContext(PageCtx);
  const line = current(b, "c4.sentence");
  // The foot is the same on both pages, under where the pieces go, so the board reads as one sheet.
  const foot: CSSProperties = narrow ? {} : { position: "absolute", left: 60, right: 56, bottom: 68, height: 52, display: "flex", flexDirection: "column", justifyContent: "flex-end" };
  return (
    <Page b={b} n={n} part={n === 26 ? "Part V · My board" : undefined} gap={10}>
      <BoardCanvas b={b} page={n === 26 ? 0 : 1} photos={photos} />
      <div style={foot}>
        {n === 26
          ? line && <div style={{ fontSize: 15.5, lineHeight: 1.35, fontStyle: "italic", color: "#5b4a36", overflowWrap: "anywhere" }}>In five years, I want to be {line}</div>
          : <Written b={b} ch="c5" top={0} />}
      </div>
    </Page>
  );
}

function P29({ b }: { b: Book }) {
  const gs = goals(b);
  return (
    <Page b={b} n={35} part="Part VII · Working back" gap={8}>
      <Head title="My first week">One small step for each of my three. Under an hour.</Head>
      {[0, 1, 2].map((i) => (
        <Spot key={i} k={`first.${i}`} label={`First step: ${gs[i]?.title ?? `goal ${i + 1}`}`} style={{ ...rule, display: "flex", gap: 12 }}>
          <span style={{ width: 17, height: 17, border: "1.3px solid rgba(60,45,30,.6)", borderRadius: 2, flex: "none", marginTop: 3 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...ask, minHeight: 19, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{gs[i]?.title}</div>
            <Put b={b} path={`c7.first.${i}.step`} />
            <div style={{ marginTop: 5 }}><Ringed options={DAYS} on={str(b, `c7.first.${i}.day`)} /></div>
            <Row q="right after" w={64}><Put b={b} path={`c7.first.${i}.after`} /></Row>
          </div>
        </Spot>
      ))}
      <Spot k="corner" label="In my corner" style={{ marginTop: 4, display: "flex", flexDirection: "column", gap: 4 }}>
        <Head title="In my corner">One person who’ll ask how it’s going, and mean it.</Head>
        <Row q="Who" w={90}>{current(b, "c7.corner.name") || !current(b, "c7.corner.findBy") ? <Put b={b} path="c7.corner.name" /> : <Lines w={345} text={`I’ll find someone by ${current(b, "c7.corner.findBy")}`} />}</Row>
        <Row q="I’ll tell them" w={90}><Put b={b} path="c7.corner.when" /></Row>
        <Ringed options={ASKS} size={13} on={list<string>(b, "c7.corner.asks")} />
      </Spot>
    </Page>
  );
}

function P31({ b }: { b: Book }) {
  const across = acrossLife(b);
  return (
    <Page b={b} n={36} part="Part VII · Working back" gap={7}>
      <Head title="Across my life">Everything in this book, in eight parts. My three have a star.</Head>
      {across.map((r) => (
        <div key={r.id} style={{ display: "flex", gap: 12, ...rule, paddingTop: 4 }}>
          <div style={{ width: 104, flex: "none", fontSize: 16, lineHeight: "21px" }}>{r.name}{r.star ? " ★" : ""}<div style={{ fontSize: 11, lineHeight: "14px", color: "#8a4f1c", letterSpacing: 2 }}>{"●".repeat(r.weight)}{"○".repeat(4 - r.weight)}</div></div>
          <p style={{ margin: 0, flex: 1, minWidth: 0, fontSize: 14.5, fontStyle: "italic", lineHeight: "19px", overflowWrap: "anywhere" }}>{cut(r.line, 327, 14.5, 2)}</p>
        </div>
      ))}
      <Spot k="pull" label="Is anything pulling against something else?" style={{ marginTop: 8 }}><Ask q="Is anything pulling against something else? What will I do about it?"><Put b={b} path="c7.pull" /></Ask></Spot>
      <Spot k="calendar" label="Put my dates in my calendar" style={{ marginTop: 4, display: "flex", gap: 10, alignItems: "center" }}>
        <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="#8a4f1c" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6.5h16V20H4zM4 10.5h16M8.5 4v4M15.5 4v4M9 15l2.2 2.2L15.4 13" /></svg>
        <span style={{ fontSize: 16 }}>Put my dates in my calendar</span>
      </Spot>
      <Written b={b} ch="c7" />
    </Page>
  );
}

function Notes({ b, n, k }: { b: Book; n: number; k: string }) {
  return (
    <Page b={b} n={n} part={b.title} gap={10}>
      <Head title="Notes" />
      <Spot k={`note.${k}`} label="Notes"><Put b={b} path={`notes.${k}`} /></Spot>
    </Page>
  );
}

function P35({ b }: { b: Book }) {
  return (
    <Page b={b} n={39} noHead gap={16} pad="96px 60px 40px" style={{ alignItems: "center", textAlign: "center" }}>
      <div style={{ fontSize: 30, lineHeight: 1.2 }}>{b.sealedAt ? "This book is finished" : `The last page of ${b.title}`}</div>
      <Spot k="seal" label={b.sealedAt ? "The seal" : `Seal ${b.title}`} style={{ marginTop: 44, width: 210, height: 210, borderRadius: "50%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", ...(b.sealedAt ? { background: "radial-gradient(circle at 35% 30%,#4f6e55,#2f4a35 55%,#1d3024)", color: "#efe2c4", boxShadow: "inset 0 0 0 5px rgba(239,226,196,.25)" } : { border: "1px dashed rgba(60,45,30,.4)" }) }}>
        {b.sealedAt ? <><div style={{ fontSize: 15 }}>Sealed</div><div style={{ fontSize: 34, lineHeight: 1.15 }}>{b.year}</div><div style={{ fontSize: 14, fontStyle: "italic" }}>{longDate(b.sealedAt)}</div></> : <span style={{ ...ask, fontSize: 17 }}>Seal here</span>}
      </Spot>
      <div style={{ fontSize: 18, lineHeight: 1.5, marginTop: 34, maxWidth: 360, textWrap: "balance" }}>Open it again in March, September and December.</div>
    </Page>
  );
}

function P36({ b }: { b: Book }) {
  const cover = COVER_NAMES[b.cover];
  return (
    <Page b={b} n={40} noHead gap={14} pad="40px 56px 40px 60px" style={{ justifyContent: "flex-end", textAlign: "center", alignItems: "center" }}>
      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 18 }}>Arbor</div>
        <p style={{ margin: 0, fontSize: 16, fontStyle: "italic" }}>An hour with your year, written in your own words.</p>
        <p style={{ margin: 0, ...tag }}>{b.title} · first edition · {cover} · {b.name}</p>
        <p style={{ margin: 0, ...tag }}>arborapps.co/year</p>
        <p style={{ margin: "14px 0 0", fontSize: 12, lineHeight: 1.5, color: "#5b4a36", maxWidth: 340 }}>The writing in this book belongs to the person who wrote it. Nothing in it is shared or printed without their say.</p>
      </div>
    </Page>
  );
}

/** One page of the book by number. `photos` maps photo ids to object URLs. */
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
    case 20: return <P18 b={b} />;
    case 21: return <FivePage b={b} />;
    case 22: return <P21 b={b} />;
    case 23: return <P22 b={b} />;
    case 24: return <P21Last b={b} />;
    case 25: return <WordsPage b={b} />;
    case 26: return <BoardPage b={b} n={26} photos={photos} />;
    case 27: return <BoardPage b={b} n={27} photos={photos} />;
    case 28: return <CalendarPage b={b} n={28} />;
    case 29: return <CalendarPage b={b} n={29} />;
    case 30: return <ThreePage b={b} />;
    case 31: return <LeavePage b={b} />;
    case 32: return <Back b={b} n={32} />;
    case 33: return <Back b={b} n={33} />;
    case 34: return <HardDays b={b} />;
    case 35: return <P29 b={b} />;
    case 36: return <P31 b={b} />;
    case 37: return <Notes b={b} n={37} k="30" />;
    case 38: return <Notes b={b} n={38} k="2" />;
    case 39: return <P35 b={b} />;
    default: return <P36 b={b} />;
  }
}
