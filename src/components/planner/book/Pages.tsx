import type { CSSProperties, ReactNode } from "react";
import { current, list, longDate, str, type Book } from "@/lib/planner/book";
import { AREAS5, CHAPTERS, WEEKDAY } from "@/lib/planner/content";
import {
  MONTH_NAMES, MONTH_SHORT, acrossLife, goals, leaving, littleBetter, littleWorse, months, notThisYear, pastYear,
  quietThisYear, remembered, scenes, tiles, twoYears, values, workTiles, type Tile,
} from "@/lib/planner/derive";
import { plannerDates } from "@/lib/planner/dates";
import { YearRing } from "../YearRing";
import { ConstellationArt } from "../ConstellationArt";
import { chosenConstellation } from "@/lib/planner/constellations";

// The 32 pages of "My 2027" (docs/arbor-year.md §6.1), drawn from the book
// object. A page is 559 × 794: exactly A5 at 96dpi, so the same markup is the
// screen preview, the reader and the printed PDF. Empty answers print as
// ruled lines, so an unfinished page still looks like a notebook.

export const PAGE_COUNT = 32;
const W = 559;
const H = 794;
const SERIF = "var(--font-newsreader), Newsreader, Georgia, serif";
const SANS = "var(--font-poppins), Poppins, system-ui, sans-serif";

const lbl: CSSProperties = { fontFamily: SANS, fontSize: 12, letterSpacing: ".12em", textTransform: "uppercase", fontWeight: 500, color: "#8a4f1c" };
const sub: CSSProperties = { fontFamily: SANS, fontSize: 12, fontWeight: 500, color: "#5b4a36" };
const tag: CSSProperties = { fontFamily: SANS, fontSize: 12, color: "#7a6850" };
const ruledBg = "repeating-linear-gradient(180deg,transparent 0 25px,rgba(60,45,30,.24) 25px 26px)";

export function Ruled({ h = 52 }: { h?: number }) {
  return <div style={{ height: h, backgroundImage: ruledBg, flex: "none" }} />;
}

function Lbl({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ ...lbl, ...style }}>{children}</div>;
}

/** A written line, or ruled space when it's empty. Crossed-out lines keep the original, struck. */
function T({ b, path, text, lines = 1, size = 15, italic = true }: { b: Book; path?: string; text?: string; lines?: number; size?: number; italic?: boolean }) {
  const cross = path ? b.crossings[path] : undefined;
  const value = text ?? (path ? current(b, path) : "");
  if (!value && !cross) return <Ruled h={lines * 26} />;
  return (
    <p style={{ margin: 0, fontSize: size, lineHeight: 1.5, fontStyle: italic ? "italic" : "normal", overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
      {cross && <span style={{ textDecoration: "line-through", color: "#7a6850" }}>{cross.original} </span>}
      {value}
    </p>
  );
}

function Page({ b, n, part, children, gap = 14, pad = "44px 56px 40px 60px", noHead, style }: { b: Book; n: number; part?: string; children: ReactNode; gap?: number; pad?: string; noHead?: boolean; style?: CSSProperties }) {
  return (
    <div className="pl-printpage" style={{ width: W, height: H, padding: pad, background: "#f6efe0", color: "#1f1a14", fontFamily: SERIF, display: "flex", flexDirection: "column", gap, overflow: "hidden", position: "relative", ...style }}>
      {!noHead && part && (
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: SANS, fontSize: 12, color: "#5b4a36" }}>
          <span>{part}</span>
          <span>{b.name}</span>
        </div>
      )}
      {children}
      <div style={{ marginTop: "auto", alignSelf: "stretch", display: "flex", justifyContent: "space-between", fontFamily: SANS, fontSize: 12, color: "#5b4a36" }}>
        <span>{b.title}</span>
        <span>{n}</span>
      </div>
    </div>
  );
}

function Written({ b, ch, children }: { b: Book; ch: keyof Book["dry"]; children?: ReactNode }) {
  const d = b.dry[ch];
  const c = CHAPTERS.find((x) => x.id === ch)!;
  return (
    <div style={{ display: "flex", gap: 14, alignItems: "center", borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 10, marginTop: "auto" }}>
      {children ?? <svg viewBox="0 0 80 80" width={40} height={40} aria-hidden="true"><circle cx="40" cy="40" r="37" fill="none" stroke="rgba(60,45,30,.3)" strokeDasharray="3 4" /></svg>}
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, letterSpacing: ".16em", textTransform: "uppercase", color: "#5b4a36" }}>Part {c.num} written</div>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.4, color: "#4a3f31" }}>{d ? `The ink dried on ${longDate(d)}.` : `The ink dries when you finish Chapter ${c.num}.`}</p>
      </div>
    </div>
  );
}

function Opener({ b, n, num, title, big, children }: { b: Book; n: number; num: string; title: string; big: ReactNode; children?: ReactNode }) {
  return (
    <Page b={b} n={n} noHead gap={18} pad="84px 60px 40px 64px">
      <div style={{ ...tag, letterSpacing: ".18em", textTransform: "uppercase" }}>Part {num}</div>
      <div style={{ fontSize: 34, lineHeight: 1.1 }}>{title}</div>
      <div style={{ width: 52, height: 1, background: "#8a4f1c", margin: "6px 0" }} />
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
        <div style={{ ...tag, letterSpacing: ".22em", textTransform: "uppercase" }}>Arbor Planner</div>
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
    "My months · what I’ll remember · who mattered · what I’m proud of · the little things · the hard part · what I learned",
    "Right now, I am · what I value · what people come to me for",
    "December 2031 · my work · the rest of my life · a letter from me",
    "This year is for · two years out · my three, planned · when it gets hard",
    "My board, and the back of it",
    "My first week · my year at a glance · across my life · June, looking again · notes",
  ];
  return (
    <Page b={b} n={2} noHead gap={16} pad="70px 56px 40px 60px">
      <div style={{ fontSize: 32 }}>Contents</div>
      {CHAPTERS.map((c, i) => (
        <div key={c.id} style={{ display: "flex", gap: 14, alignItems: "baseline", borderBottom: "1px solid rgba(60,45,30,.15)", paddingBottom: 10 }}>
          <span style={{ width: 30, color: "#8a4f1c", fontSize: 17 }}>{c.num}</span>
          <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
            <span style={{ fontSize: 18 }}>{c.part.split(" · ")[1]}</span>
            <span style={{ fontSize: 13, fontStyle: "italic", color: "#5b4a36" }}>{what[i]}</span>
          </span>
          <span style={{ fontSize: 17 }}>{c.pages[0]}</span>
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15 }}><span>Sealed</span><span>31</span></div>
      <div style={{ ...tag, marginTop: 8 }}>Begun {longDate(b.begunAt)}{b.sealedAt ? ` · sealed ${longDate(b.sealedAt)}` : ""}</div>
    </Page>
  );
}

function P3({ b }: { b: Book }) {
  return (
    <Opener b={b} n={3} num="I" title="The year behind me" big={<div style={{ fontSize: 30, lineHeight: 1.25, fontStyle: "italic" }}>{current(b, "c1.name.title") || <Ruled h={78} />}</div>}>
      <div style={sub}>{pastLabel(b)}, in one sentence</div>
      <T b={b} path="c1.name.sentence" lines={3} size={18} />
    </Opener>
  );
}

function Photo({ url, h }: { url?: string; h: number }) {
  return <div style={{ height: h, width: h * 1.25, flex: "none", borderRadius: 2, background: url ? `#d8ccb4 url(${url}) center/cover` : "repeating-linear-gradient(45deg,rgba(60,45,30,.06) 0 6px,transparent 6px 12px)", border: "1px solid rgba(60,45,30,.15)" }} />;
}

function Months({ b, n, from, photos }: { b: Book; n: number; from: number; photos: Record<string, string> }) {
  const ms = months(b);
  return (
    <Page b={b} n={n} part="Part I · The year behind me" gap={10}>
      <Lbl>Month by month · {from === 0 ? "January to June" : "July to December"}</Lbl>
      {ms.slice(from, from + 6).map((m, i) => (
        <div key={i} style={{ display: "flex", gap: 12, borderTop: "1px solid rgba(60,45,30,.15)", paddingTop: 8, minHeight: 92 }}>
          <div style={{ width: 70, flex: "none", fontSize: 15 }}>{MONTH_NAMES[from + i]}</div>
          <div style={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: 1.45, fontStyle: "italic", overflow: "hidden", maxHeight: 84 }}>
            {m.quiet && !m.text ? <span style={tag}>A quiet month.</span> : m.text || <Ruled h={78} />}
          </div>
          {m.photo && <Photo url={photos[m.photo]} h={64} />}
        </div>
      ))}
    </Page>
  );
}

function P6({ b }: { b: Book }) {
  const r = remembered(b);
  const people = list<{ name: string; line: string }>(b, "c1.people");
  return (
    <Page b={b} n={6} part="Part I · The year behind me" gap={12}>
      <Lbl>What I’ll remember</Lbl>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "baseline" }}>
            <span style={{ ...tag, width: 34 }}>{r[i]?.month != null ? MONTH_SHORT[r[i].month!] : ""}</span>
            {r[i]?.text ? <span style={{ fontSize: 16 }}>{r[i].text}</span> : <div style={{ flex: 1 }}><Ruled h={26} /></div>}
          </div>
          <div style={{ paddingLeft: 44 }}><T b={b} text={r[i]?.why} size={14} /></div>
        </div>
      ))}
      <Lbl style={{ marginTop: 8 }}>Who mattered</Lbl>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ display: "flex", gap: 10, alignItems: "baseline", borderBottom: "1px solid rgba(60,45,30,.2)", minHeight: 28 }}>
          <span style={{ fontSize: 15, flex: "none" }}>{people[i]?.name}</span>
          <span style={{ fontSize: 14, fontStyle: "italic" }}>{people[i]?.line}</span>
        </div>
      ))}
    </Page>
  );
}

function P7({ b }: { b: Book }) {
  const p = list<{ did: string; took: string }>(b, "c1.proud");
  return (
    <Page b={b} n={7} part="Part I · The year behind me" gap={14}>
      <Lbl>What I’m proud of</Lbl>
      <div style={{ ...tag, fontStyle: "italic", fontFamily: SERIF, fontSize: 14 }}>Things I did in {pastLabel(b)}, not things that happened to me.</div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ display: "flex", gap: 12 }}>
          <span style={{ ...tag, width: 12 }}>{i + 1}</span>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={sub}>I’m proud that I</div>
            <T b={b} text={p[i]?.did} lines={2} size={16} italic={false} />
            <div style={sub}>What it took</div>
            <T b={b} text={p[i]?.took} size={14} />
          </div>
        </div>
      ))}
      <Lbl style={{ marginTop: 6 }}>What that says about me</Lbl>
      <T b={b} path="c1.proudSays" lines={2} size={20} />
    </Page>
  );
}

function P8({ b }: { b: Book }) {
  const col = (items: { t: string; part: string }[], title: string) => (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
      <div style={sub}>{title}</div>
      {items.length ? items.slice(0, 6).map((it, i) => (
        <div key={i} style={{ fontSize: 14, lineHeight: 1.35, fontStyle: "italic" }}>{it.t} <span style={{ ...tag, fontStyle: "normal" }}>{it.part}</span></div>
      )) : <Ruled h={104} />}
    </div>
  );
  return (
    <Page b={b} n={8} part="Part I · The year behind me" gap={12}>
      <Lbl>The little things</Lbl>
      <div style={{ display: "flex", gap: 20 }}>{col(littleBetter(b), "Made a day better")}{col(littleWorse(b), "Wore me down")}</div>
      <Lbl style={{ marginTop: 10 }}>The hard part</Lbl>
      <div style={sub}>What happened</div><T b={b} path="c1.hard.what" lines={2} size={14} />
      <div style={sub}>What helped</div><T b={b} path="c1.hard.helped" size={14} />
      <div style={sub}>What I’d do differently</div><T b={b} path="c1.hard.differently" size={14} />
      <div style={sub}>What I’d tell a friend</div><T b={b} path="c1.hard.friend" lines={2} size={14} />
    </Page>
  );
}

function FeltMark({ v }: { v: string }) {
  return <span style={{ ...tag, flex: "none" }}>{v ? `Felt: ${v.toLowerCase()}` : "Felt: ___"}</span>;
}

function P9({ b }: { b: Book }) {
  return (
    <Page b={b} n={9} part="Part I · The year behind me" gap={12}>
      <Lbl>How I’ve been living</Lbl>
      {AREAS5.map((a) => (
        <div key={a.id} style={{ display: "flex", flexDirection: "column", gap: 3, borderTop: "1px solid rgba(60,45,30,.15)", paddingTop: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ fontFamily: SANS, fontSize: 13, fontWeight: 500 }}>{a.label}</span><FeltMark v={str(b, `c1.living.${a.id}.felt`)} /></div>
          <T b={b} path={`c1.living.${a.id}.a1`} size={14} />
          <T b={b} path={`c1.living.${a.id}.a2`} size={14} />
        </div>
      ))}
    </Page>
  );
}

function P10({ b }: { b: Book }) {
  return (
    <Page b={b} n={10} part="Part I · The year behind me" gap={14}>
      <Lbl>What {pastLabel(b)} taught me</Lbl>
      <div style={{ display: "flex", gap: 10 }}><span style={{ color: "#8a4f1c" }}>i.</span><div style={{ flex: 1 }}><T b={b} path="c1.taught.1" lines={3} size={18} /></div></div>
      <div style={{ display: "flex", gap: 10 }}><span style={{ color: "#8a4f1c" }}>ii.</span><div style={{ flex: 1 }}><T b={b} path="c1.taught.2" lines={3} size={18} /></div></div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}><YearRing b={b} size={210} ink /></div>
      <Written b={b} ch="c1" />
    </Page>
  );
}

function P11({ b }: { b: Book }) {
  const v = values(b);
  return (
    <Opener b={b} n={11} num="II" title="Who I am now" big={<><div style={sub}>Right now, I am</div><T b={b} path="c2.portrait" lines={5} size={22} /></>}>
      <div style={{ ...sub, marginTop: 14 }}>What I value, most important first</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px" }}>
        {v.length ? v.map((x, i) => <span key={x} style={{ fontSize: 17 }}><span style={tag}>{i + 1} </span>{x}</span>) : <div style={{ flex: 1 }}><Ruled h={26} /></div>}
      </div>
    </Opener>
  );
}

function P12({ b }: { b: Book }) {
  const v = values(b);
  return (
    <Page b={b} n={12} part="Part II · Who I am now" gap={12}>
      <Lbl>What I value: lived, and not lived</Lbl>
      {(v.length ? v : ["", "", ""]).map((x, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", gap: 3, borderTop: "1px solid rgba(60,45,30,.15)", paddingTop: 8 }}>
          <span style={{ fontSize: 17 }}>{x || " "}</span>
          <div style={sub}>I lived it when</div><T b={b} path={x ? `c2.lived.${x}.yes` : undefined} size={14} />
          <div style={sub}>I didn’t when</div><T b={b} path={x ? `c2.lived.${x}.no` : undefined} size={14} />
        </div>
      ))}
    </Page>
  );
}

function P13({ b }: { b: Book }) {
  const row = (label: string, path: string) => (<><div style={sub}>{label}</div><T b={b} path={path} size={14} /></>);
  return (
    <Page b={b} n={13} part="Part II · Who I am now" gap={8}>
      <Lbl>What people come to me for</Lbl>
      {row("People message me when", "c2.comeTo.message")}
      {row("Friends ask me to help with", "c2.comeTo.friends")}
      {row("At work, I’m the one for", "c2.comeTo.work")}
      {row("Comes easily to me", "c2.comeTo.easy")}
      <Lbl style={{ marginTop: 10 }}>What I want to be known for</Lbl>
      <div style={{ display: "flex", justifyContent: "space-between" }}><div style={sub}>By the people close to me</div><span style={tag}>Now: {str(b, "c2.known.closeNow") || "___"}</span></div>
      <T b={b} path="c2.known.close" lines={2} size={14} />
      <div style={{ display: "flex", justifyContent: "space-between" }}><div style={sub}>In my work</div><span style={tag}>Now: {str(b, "c2.known.workNow") || "___"}</span></div>
      <T b={b} path="c2.known.work" lines={2} size={14} />
      <Written b={b} ch="c2">{b.dry.c2 ? <ConstellationArt c={chosenConstellation(b).c} size={64} ink twinkle={false} /> : undefined}</Written>
      {b.dry.c2 && <div style={{ ...tag, marginTop: -6 }}>The year I’ve been living: the {chosenConstellation(b).c.name}</div>}
    </Page>
  );
}

function P14({ b }: { b: Book }) {
  return (
    <Opener b={b} n={14} num="III" title="Five years from now" big={<><div style={sub}>In five years, I want to be</div><T b={b} path="c3.sentence" lines={3} size={26} /></>}>
      <div style={{ ...tag, marginTop: 20 }}>Written December {b.year - 1}, for December {b.year + 4}.</div>
    </Opener>
  );
}

function P15({ b }: { b: Book }) {
  const people = list<{ name: string; age: string }>(b, "c3.date.people");
  const my = Number(str(b, "c3.date.myAge"));
  return (
    <Page b={b} n={15} part="Part III · Five years from now" gap={10}>
      <Lbl>December {b.year + 4}</Lbl>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 18px", fontSize: 15 }}>
        <span>I’ll be {my ? my + 5 : "__"}</span>
        {people.filter((p) => p?.name).map((p, i) => <span key={i}>{p.name} {Number(p.age) ? Number(p.age) + 5 : ""}</span>)}
      </div>
      <Lbl style={{ marginTop: 8 }}>An ordinary Tuesday</Lbl>
      {WEEKDAY.map((w) => (
        <div key={w.id} style={{ display: "flex", gap: 10 }}><span style={{ ...tag, width: 62, flex: "none" }}>{w.label}</span><div style={{ flex: 1 }}><T b={b} path={`c3.weekday.${w.id}.text`} lines={2} size={14} /></div></div>
      ))}
      <Lbl style={{ marginTop: 8 }}>Who I’ve become</Lbl>
      <T b={b} path="c3.become.kind" size={14} />
      {[0, 1, 2].map((i) => <div key={i} style={{ fontSize: 14, fontStyle: "italic" }}>{list<{ t: string }>(b, "c3.become.someone")[i]?.t ? `I’m someone who ${list<{ t: string }>(b, "c3.become.someone")[i].t}` : <Ruled h={26} />}</div>)}
    </Page>
  );
}

function P16({ b }: { b: Book }) {
  const facts = [str(b, "c3.work.heading"), str(b, "c3.work.where"), list<string>(b, "c3.work.changed").join(", "), list<string>(b, "c3.work.matters").join(", ")];
  return (
    <Page b={b} n={16} part="Part III · Five years from now" gap={9}>
      <Lbl>My work, {b.year + 4}</Lbl>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 16px" }}>
        {["Where it’s heading", "Where I am", "What’s changed", "What matters most"].map((l, i) => (
          <div key={l}><div style={sub}>{l}</div><div style={{ fontSize: 14, fontStyle: "italic" }}>{facts[i] || <Ruled h={26} />}</div></div>
        ))}
      </div>
      <div style={sub}>What I spend my days doing</div><T b={b} path="c3.work.w1" size={14} />
      <div style={sub}>Why that, and what I get out of it</div><T b={b} path="c3.work.w2" size={14} />
      <div style={sub}>What it gives other people</div><T b={b} path="c3.work.w3" size={14} />
      <Lbl style={{ marginTop: 6 }}>The people around me</Lbl>
      <div style={tag}>What they’re like, and what I bring</div>
      <T b={b} path="c3.become.people" lines={2} size={14} />
      <Lbl style={{ marginTop: 6 }}>Who inspires me</Lbl>
      <T b={b} path="c3.become.inspires" lines={2} size={14} />
    </Page>
  );
}

function P17({ b }: { b: Book }) {
  return (
    <Page b={b} n={17} part="Part III · Five years from now" gap={10}>
      <Lbl>The rest of my life, {b.year + 4}</Lbl>
      {AREAS5.map((a) => (
        <div key={a.id} style={{ display: "flex", flexDirection: "column", gap: 3, borderTop: "1px solid rgba(60,45,30,.15)", paddingTop: 7 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ fontFamily: SANS, fontSize: 13, fontWeight: 500 }}>{a.label}</span><span style={tag}>This year: {str(b, `c1.living.${a.id}.felt`).toLowerCase() || "___"}</span></div>
          <T b={b} path={`c3.rest.${a.id}.a1`} size={14} />
          <T b={b} path={`c3.rest.${a.id}.a2`} size={14} />
        </div>
      ))}
      <div style={{ ...tag, fontStyle: "italic" }}>Put it beside page 9.</div>
    </Page>
  );
}

function P18({ b }: { b: Book }) {
  return (
    <Page b={b} n={18} part="Part III · Five years from now" gap={12}>
      <Lbl>A letter from me in {b.year + 4}</Lbl>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, color: "#5b4a36" }}><span>December {b.year + 4}</span><span style={{ fontStyle: "italic" }}>{str(b, "c3.letter.place")}</span></div>
      <div style={{ fontSize: 18 }}>Dear {b.name || "me"},</div>
      <div style={{ maxHeight: 330, overflow: "hidden" }}><T b={b} path="c3.letter.body" lines={10} size={15} /></div>
      <div style={{ borderLeft: "2px solid rgba(138,79,28,.4)", paddingLeft: 12 }}><div style={sub}>What nearly got in the way</div><T b={b} path="c3.letter.nearly" lines={2} size={14} /></div>
      <div style={{ alignSelf: "flex-end", fontSize: 17, fontStyle: "italic" }}>Love, me</div>
      <Written b={b} ch="c3" />
    </Page>
  );
}

function P19({ b }: { b: Book }) {
  const gs = goals(b);
  const ny = notThisYear(b);
  return (
    <Opener b={b} n={19} num="IV" title="This year is for" big={<T b={b} path="c4.yearFor" lines={3} size={24} />}>
      <div style={{ ...sub, marginTop: 10 }}>My three for {b.year}</div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ display: "flex", gap: 10, alignItems: "baseline", borderBottom: "1px solid rgba(60,45,30,.15)", paddingBottom: 5 }}>
          <span style={tag}>{i + 1}</span>
          <span style={{ flex: 1, fontSize: 17 }}>{gs[i]?.title || " "}</span>
          {gs[i] && <span style={tag}>Sure: {str(b, `c4.honest.${i}.score`) || "_"}/10</span>}
        </div>
      ))}
      <div style={{ ...sub, marginTop: 10 }}>Not this year (back on page 28, in June)</div>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>{ny.map((g) => g.title).join(" · ") || "Nothing waiting."}</p>
    </Opener>
  );
}

function P20({ b }: { b: Book }) {
  const keep = list<string>(b, "c4.keep");
  return (
    <Page b={b} n={20} part="Part IV · This year" gap={10}>
      <Lbl>Two years out · December {b.year + 1}</Lbl>
      <div style={tag}>By then, it’s true that…</div>
      {[0, 1, 2].map((i) => <T key={i} b={b} text={twoYears(b)[i]} size={15} />)}
      <Lbl style={{ marginTop: 10 }}>Keep doing</Lbl>
      <p style={{ margin: 0, fontSize: 15, fontStyle: "italic" }}>{keep.join(" · ") || <Ruled h={26} />}</p>
      <Lbl style={{ marginTop: 10 }}>Leave in {b.year - 1}</Lbl>
      {leaving(b).length ? leaving(b).map((l, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span style={{ fontSize: 15, textDecoration: "line-through", color: "#7a6850" }}>{l.t}</span>
          <span style={{ fontSize: 14, fontStyle: "italic" }}>Instead, I’ll {l.instead}</span>
        </div>
      )) : <Ruled h={78} />}
    </Page>
  );
}

const twoYearsLine = (b: Book, i: number) => {
  const to = str(b, `c4.plan.${i}.to`);
  return to || "";
};

function P21({ b }: { b: Book }) {
  const gs = goals(b);
  const r = (l: string, path: string) => (
    <div style={{ display: "flex", gap: 10 }}><span style={{ ...tag, width: 104, flex: "none" }}>{l}</span><div style={{ flex: 1, minWidth: 0 }}><T b={b} path={path} size={13.5} /></div></div>
  );
  return (
    <Page b={b} n={21} part="Part IV · This year" gap={10} pad="40px 52px 34px 56px">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><Lbl>My three, planned</Lbl><span style={{ ...tag, fontStyle: "italic", fontFamily: SERIF }}>Each moves something on page 20.</span></div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", gap: 3, borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 7 }}>
          <div style={{ fontSize: 17 }}><span style={tag}>{i + 1} </span>{gs[i]?.title || " "}</div>
          <div style={{ display: "flex", gap: 10 }}><span style={{ ...tag, width: 104, flex: "none" }}>Moves me towards</span><span style={{ fontSize: 13.5, fontStyle: "italic" }}>{twoYearsLine(b, i)}</span></div>
          {r("Why it matters", `c4.plan.${i}.why`)}
          {r("Most weeks", `c4.plan.${i}.week`)}
          {r("Time comes from", `c4.plan.${i}.room`)}
          {r("Each month", `c4.plan.${i}.month`)}
        </div>
      ))}
    </Page>
  );
}

function P22({ b }: { b: Book }) {
  const gs = goals(b);
  return (
    <Page b={b} n={22} part="Part IV · This year" gap={10} pad="40px 52px 34px 56px">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><Lbl>When it gets hard</Lbl><span style={{ ...tag, fontStyle: "italic", fontFamily: SERIF }}>Missing a week doesn’t undo it.</span></div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", gap: 3, borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 7 }}>
          <div style={{ fontSize: 16 }}><span style={tag}>{i + 1} </span>{gs[i]?.title || " "}</div>
          <div style={sub}>What could stop me</div><T b={b} path={`c4.plan.${i}.stop`} size={13.5} />
          <p style={{ margin: 0, fontSize: 13.5, fontStyle: "italic" }}>When {current(b, `c4.plan.${i}.when`) || "______"}, I’ll {current(b, `c4.plan.${i}.ill`) || "______"}</p>
          <div style={{ display: "flex", gap: 10 }}><span style={{ ...tag, flex: "none" }}>A strength:</span><span style={{ fontSize: 13.5, fontStyle: "italic" }}>{str(b, `c4.plan.${i}.str`)}{current(b, `c4.plan.${i}.strt`) ? `: ${current(b, `c4.plan.${i}.strt`)}` : ""}</span></div>
          <div style={{ display: "flex", gap: 10 }}><span style={{ ...tag, flex: "none" }}>If I miss two weeks:</span><span style={{ fontSize: 13.5, fontStyle: "italic" }}>{current(b, `c4.plan.${i}.miss`)}</span></div>
        </div>
      ))}
      <Written b={b} ch="c4" />
    </Page>
  );
}

export function TileFace({ tile, words, photoUrl, size }: { tile?: Tile; words: string; photoUrl?: string; size: number }) {
  const colours: Record<string, [string, string]> = { sage: ["#74876a", "#f6efe0"], paper: ["#efe6d3", "#1f1a14"], amber: ["#c98a4b", "#241a15"], dark: ["#3b2a22", "#f3e7d3"] };
  const photo = tile?.kind === "own" && photoUrl;
  const [bg, fg] = colours[tile?.colour ?? "paper"] ?? colours.paper;
  return (
    <div style={{ width: size, height: size, position: "relative", overflow: "hidden", borderRadius: 3, background: photo ? `#5a4632 url(${photoUrl}) center/cover` : bg, color: photo ? "#fbf4e6" : fg }}>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: photo ? "flex-end" : "center", justifyContent: photo ? "flex-start" : "center", textAlign: photo ? "left" : "center", padding: size * 0.09, fontFamily: SERIF, fontStyle: "italic", fontSize: Math.max(11, size * 0.12), lineHeight: 1.15, background: photo ? "linear-gradient(180deg,transparent 45%,rgba(20,12,8,.6))" : "none" }}>{words}</div>
    </div>
  );
}

/** The nine tiles in board order: six scenes and two work tiles around the year. */
export function boardCells(b: Book): ({ words: string; tile?: Tile; full: string; goal?: number } | null)[] {
  const sc = scenes(b);
  const wk = workTiles(b);
  const t = tiles(b);
  type Cell = { words: string; full: string; tile?: Tile; goal?: number };
  // Tiles are stored in the same order: the scenes, then the work tiles.
  const all: Cell[] = [...sc.map((s, i) => ({ words: s.words, full: s.full, tile: t[i] })), ...wk.map((w, i) => ({ words: w.words, full: w.words, tile: t[sc.length + i], goal: w.goal }))];
  while (all.length < 8) all.push({ words: "", full: "" });
  const order = [all[0], all[1], all[2], all[3], null, all[4], all[5], all[6], all[7]];
  return order;
}

function P23({ b, photos }: { b: Book; photos: Record<string, string> }) {
  const cells = boardCells(b);
  return (
    <Page b={b} n={23} part="Part V · My board" gap={14}>
      <Lbl>My board</Lbl>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,140px)", gap: 8, alignSelf: "center", marginTop: 20 }}>
        {cells.map((c, i) =>
          c === null ? (
            <div key={i} style={{ width: 140, height: 140, borderRadius: 3, border: "1px solid #8a4f1c", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 }}>
              <span style={{ fontSize: 34 }}>{b.year}</span>
              <span style={{ fontSize: 11, fontStyle: "italic", textAlign: "center", padding: "0 8px" }}>This year is for…</span>
            </div>
          ) : c.words ? (
            <TileFace key={i} tile={c.tile} words={c.words} photoUrl={c.tile?.photo ? photos[c.tile.photo] : undefined} size={140} />
          ) : (
            <div key={i} style={{ width: 140, height: 140, border: "1px dashed rgba(60,45,30,.3)", borderRadius: 3 }} />
          ),
        )}
      </div>
      <div style={{ ...tag, textAlign: "center", marginTop: 16 }}>Photos are my own.</div>
    </Page>
  );
}

function P24({ b }: { b: Book }) {
  const cells = boardCells(b);
  // Mirrored left to right, so each back sits behind its tile when the page is turned.
  const mirrored = [cells[2], cells[1], cells[0], cells[5], cells[4], cells[3], cells[8], cells[7], cells[6]];
  return (
    <Page b={b} n={24} part="Part V · My board" gap={10}>
      <Lbl>The back of the board</Lbl>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,140px)", gap: 8, alignSelf: "center" }}>
        {mirrored.map((c, i) => (
          <div key={i} style={{ width: 140, height: 140, border: "1px solid rgba(60,45,30,.18)", borderRadius: 3, padding: 8, fontSize: 11, lineHeight: 1.35, fontStyle: "italic", overflow: "hidden", display: "flex", flexDirection: "column", gap: 4 }}>
            {c === null ? <span style={{ margin: "auto", fontStyle: "normal" }}>{current(b, "c4.yearFor").slice(0, 120)}</span> : (
              <>
                <span>{c.full}</span>
                {c.goal != null && current(b, `c4.plan.${c.goal}.when`) && <span style={{ fontStyle: "normal", color: "#5b4a36" }}>When {current(b, `c4.plan.${c.goal}.when`)}, I’ll {current(b, `c4.plan.${c.goal}.ill`)}</span>}
              </>
            )}
          </div>
        ))}
      </div>
      <Written b={b} ch="c5" />
    </Page>
  );
}

function P25({ b }: { b: Book }) {
  const gs = goals(b);
  return (
    <Page b={b} n={25} part="Part VI · Into the year" gap={12}>
      <div style={{ ...tag, letterSpacing: ".18em", textTransform: "uppercase" }}>Part VI</div>
      <Lbl>My first week</Lbl>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", borderBottom: "1px solid rgba(60,45,30,.15)", paddingBottom: 8 }}>
          <span style={{ width: 16, height: 16, border: "1px solid #5b4a36", borderRadius: 3, flex: "none", marginTop: 4 }} />
          <div style={{ flex: 1 }}>
            <div style={tag}>{gs[i]?.title}</div>
            <T b={b} path={`c6.first.${i}.step`} size={15} />
            <div style={tag}>{str(b, `c6.first.${i}.day`) ? `${str(b, `c6.first.${i}.day`)}, right after ${current(b, `c6.first.${i}.after`)}` : ""}</div>
          </div>
        </div>
      ))}
      <Lbl style={{ marginTop: 10 }}>In my corner</Lbl>
      <div style={{ fontSize: 18 }}>{str(b, "c6.corner.name") || (str(b, "c6.corner.findBy") ? `I’ll find someone by ${str(b, "c6.corner.findBy")}` : <Ruled h={26} />)}</div>
      <div style={tag}>{list<string>(b, "c6.corner.asks").join(" · ")}</div>
    </Page>
  );
}

function P26({ b }: { b: Book }) {
  const ds = plannerDates(b);
  return (
    <Page b={b} n={26} part="Part VI · Into the year" gap={8} pad="40px 48px 34px 52px">
      <Lbl>My year at a glance</Lbl>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px 14px", flex: 1 }}>
        {MONTH_NAMES.map((m, i) => {
          const mine = ds.filter((d) => Number(d.date.slice(5, 7)) === i + 1 && d.date.startsWith(String(b.year)));
          return (
            <div key={m} style={{ display: "flex", flexDirection: "column", gap: 2, borderTop: `2px solid ${i === 5 ? "#e0a866" : "rgba(60,45,30,.35)"}`, paddingTop: 4 }}>
              <span style={{ fontSize: 14, fontWeight: 500 }}>{m}</span>
              {mine.slice(0, 4).map((d) => <span key={d.key} style={{ fontSize: 11.5, lineHeight: 1.3 }}><span style={{ ...tag, fontSize: 10 }}>{Number(d.date.slice(8))} </span>{d.title}</span>)}
              <div style={{ flex: 1, minHeight: 20, backgroundImage: "repeating-linear-gradient(180deg,transparent 0 19px,rgba(60,45,30,.16) 19px 20px)" }} />
            </div>
          );
        })}
      </div>
    </Page>
  );
}

function P27({ b }: { b: Book }) {
  const rows = acrossLife(b);
  return (
    <Page b={b} n={27} part="Part VI · Into the year" gap={8}>
      <Lbl>Across my life</Lbl>
      {rows.map((r) => (
        <div key={r.id} style={{ display: "flex", gap: 12, borderTop: "1px solid rgba(60,45,30,.15)", paddingTop: 5 }}>
          <div style={{ width: 96, flex: "none", fontFamily: SANS, fontSize: 12 }}>{r.name}{r.star ? " ★" : ""}<div style={{ color: "#8a4f1c", letterSpacing: 2 }}>{"●".repeat(r.weight)}{"○".repeat(4 - r.weight)}</div></div>
          <p style={{ margin: 0, fontSize: 13.5, fontStyle: "italic", lineHeight: 1.4 }}>{r.line}</p>
        </div>
      ))}
      <div style={{ display: "flex", gap: 16, marginTop: 4 }}>
        <div style={{ flex: 1 }}><Lbl style={{ fontSize: 10 }}>Quiet this year</Lbl><p style={{ margin: 0, fontSize: 13, lineHeight: 1.4 }}>{quietThisYear(rows) || "Nothing’s left out."}</p></div>
        <div style={{ flex: 1 }}><Lbl style={{ fontSize: 10 }}>Pulling against each other</Lbl><T b={b} path="c6.pull" lines={3} size={13} /></div>
      </div>
      <Written b={b} ch="c6" />
    </Page>
  );
}

function Circles({ labels }: { labels: string[] }) {
  return <span style={{ display: "flex", gap: 10, fontFamily: SANS, fontSize: 11, color: "#5b4a36" }}>{labels.map((l) => <span key={l} style={{ display: "flex", gap: 4, alignItems: "center" }}><span style={{ width: 11, height: 11, borderRadius: "50%", border: "1px solid #5b4a36" }} />{l}</span>)}</span>;
}

function P28({ b }: { b: Book }) {
  const gs = goals(b);
  return (
    <Page b={b} n={28} part="Part VI · Into the year" gap={10}>
      <Lbl>June · looking again</Lbl>
      <div style={{ ...tag, fontStyle: "italic", fontFamily: SERIF, fontSize: 14 }}>Left blank until your June reset. Read your three, and look at what you set aside.</div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", gap: 4, borderTop: "1px solid rgba(60,45,30,.2)", paddingTop: 7 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><span style={{ fontSize: 15 }}>{gs[i]?.title || " "}</span><Circles labels={["Keep", "Change", "Let go"]} /></div>
          <div style={sub}>Where it’s got to</div><Ruled h={52} />
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}><Lbl>Not this year: still not?</Lbl><Circles labels={["Now", "Still later"]} /></div>
      <Ruled h={52} />
      <Lbl>For the second half of the year</Lbl>
      <Ruled h={78} />
    </Page>
  );
}

function Notes({ b, n }: { b: Book; n: number }) {
  return (
    <Page b={b} n={n} part={b.title} gap={10}>
      <Lbl>Notes</Lbl>
      <div style={{ flex: 1, backgroundImage: ruledBg }} />
    </Page>
  );
}

function P31({ b }: { b: Book }) {
  return (
    <Page b={b} n={31} noHead gap={16} pad="64px 60px 40px" style={{ alignItems: "center", textAlign: "center" }}>
      <div style={{ ...tag, letterSpacing: ".16em", textTransform: "uppercase" }}>{b.sealedAt ? "This book is finished" : `The last page of ${b.title}`}</div>
      <div style={{ width: 200, height: 200, marginTop: 50, borderRadius: "50%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", ...(b.sealedAt ? { background: "radial-gradient(circle at 35% 30%,#4f6e55,#2f4a35 55%,#1d3024)", color: "#efe2c4", boxShadow: "inset 0 0 0 5px rgba(239,226,196,.25)" } : { border: "1px dashed rgba(60,45,30,.3)" }) }}>
        {b.sealedAt && <><div style={{ fontFamily: SANS, fontSize: 10, letterSpacing: ".18em", textTransform: "uppercase" }}>Sealed</div><div style={{ fontSize: 30 }}>{b.year}</div><div style={{ fontSize: 13, fontStyle: "italic" }}>{longDate(b.sealedAt)}</div></>}
      </div>
      <div style={{ fontSize: 18, lineHeight: 1.5, marginTop: 30, maxWidth: 360 }}>Six parts · thirty-two pages.<br />Open it again on the last Sunday of June, for your June reset on page 28.</div>
    </Page>
  );
}

function P32({ b }: { b: Book }) {
  const cover = { contour: "Contour", tide: "Tide", marmalade: "Marmalade", meadow: "Meadow", kiln: "Kiln", weave: "Weave" }[b.cover];
  return (
    <Page b={b} n={32} noHead gap={14} pad="40px 56px 40px 60px" style={{ justifyContent: "flex-end", textAlign: "center", alignItems: "center" }}>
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
    case 16: return <P16 b={b} />;
    case 17: return <P17 b={b} />;
    case 18: return <P18 b={b} />;
    case 19: return <P19 b={b} />;
    case 20: return <P20 b={b} />;
    case 21: return <P21 b={b} />;
    case 22: return <P22 b={b} />;
    case 23: return <P23 b={b} photos={photos} />;
    case 24: return <P24 b={b} />;
    case 25: return <P25 b={b} />;
    case 26: return <P26 b={b} />;
    case 27: return <P27 b={b} />;
    case 28: return <P28 b={b} />;
    case 29: return <Notes b={b} n={29} />;
    case 30: return <Notes b={b} n={30} />;
    case 31: return <P31 b={b} />;
    default: return <P32 b={b} />;
  }
}

/** A page at a smaller size, for the laptop's book column, the reader and thumbnails. */
export function ScaledPage({ b, n, scale, photos }: { b: Book; n: number; scale: number; photos?: Record<string, string> }) {
  return (
    <div className="pl-pageframe" style={{ width: Math.round(W * scale), height: Math.round(H * scale) }}>
      <div style={{ width: W, height: H, transform: `scale(${scale})` }}>
        <BookPage b={b} n={n} photos={photos} />
      </div>
    </div>
  );
}
