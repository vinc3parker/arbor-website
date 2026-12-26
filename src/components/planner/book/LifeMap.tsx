"use client";

import { useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { chapterOpen, cross, type Book } from "@/lib/planner/book";
import { MAP, mapRows } from "@/lib/planner/content";
import { MID, MOST_HOPES, MOST_OFF, branches, kept, layMap, linePath, partsOn, putBranches, roomFor, wet, withWords, type At, type Hope, type Part, type Placed } from "@/lib/planner/map";
import { withMark } from "@/lib/planner/places";
import { Ctx, Left, keepTo } from "../ui";
import { bringAcross } from "./across";
import { PageCtx } from "./Spot";

// The map across pages 18 and 19 (docs/arbor-year.md, Part III). It has no slip: they press a part of their life, a branch
// grows out of it, and they write on the end of that. In print it's only what they wrote.

const W = 559;
const SERIF = "var(--font-newsreader), Newsreader, Georgia, serif";
const drawn: CSSProperties = { position: "absolute", left: 0, top: 0, pointerEvents: "none", overflow: "visible" };

/** What's being written, and how that part of the map was before it. */
interface Writing extends At { was: Hope[]; t: string }

export function LifeMap({ b, n }: { b: Book; n: 18 | 19 }) {
  const ctx = useContext(Ctx);
  const { across, pick } = useContext(PageCtx);
  const left = n === 18;
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState<Writing>();
  const [near, setNear] = useState<number>(); // the part they last wrote in, whose branches can grow another
  const [full, setFull] = useState<number>();
  const [grow, setGrow] = useState(1);

  // A press anywhere else puts the pen down. One on the map does its own thing.
  const busy = !!on || full != null;
  useEffect(() => {
    if (!busy) return;
    const f = (e: MouseEvent) => { if (!(e.target as Element | null)?.closest?.(`[data-lifemap="${n}"] button, [data-lifemap="${n}"] [data-mapwrite]`)) { setOn(undefined); setFull(undefined); } };
    // Heard on its way down: by the time it comes back up, the button that was pressed may have gone from the page.
    document.addEventListener("click", f, true);
    return () => document.removeEventListener("click", f, true);
  }, [busy, n]);

  const parts = partsOn([n], mapRows, b).map((p) => (on?.i === p.i ? { i: p.i, all: withWords(on.was, on, on.t) } : p));
  const laid = layMap(parts, on);
  const x = (out: number) => (left ? W - out : out);
  const d = left ? -1 : 1;

  const open = !!ctx && !!pick;
  const locked = open && !chapterOpen(b, "c3");
  const adds = open && !locked && wet(b);
  const size = () => { const el = box.current!; if (across) setGrow(Math.max(1, el.offsetWidth / el.getBoundingClientRect().width)); };
  const start = (at: At) => {
    size();
    const was = branches(b, at.i);
    const one = at.o == null ? was[at.h] : was[at.h]?.off[at.o];
    setFull(undefined);
    setNear(at.i);
    setOn({ ...at, was, t: one?.t ?? "" });
  };
  const focusOn = (sel: string) => requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true }));
  const type = (t: string) => {
    if (!on || !ctx) return;
    setOn({ ...on, t });
    // Dried ink is only crossed out once they've finished writing beside it.
    if (adds) ctx.update((was) => withMark(putBranches(was, on.i, kept(on.was, on, t)), MAP[on.i].page));
  };
  const lineOf = (w: Writing) => (w.o == null ? w.was[w.h]?.line : w.was[w.h]?.off[w.o]?.line);
  const done = (undo?: boolean) => {
    if (!on || !ctx) return;
    if (undo && adds) ctx.update((was) => putBranches(was, on.i, on.was));
    const line = lineOf(on);
    const said = on.o == null ? on.was[on.h]?.t : on.was[on.h]?.off[on.o]?.t;
    if (!undo && !adds && line != null && on.t.trim() && on.t.trim() !== said) ctx.update((was) => cross(was, linePath(on.i, line), on.t.trim()));
    setOn(undefined);
    focusOn(`[data-part="${on.i}"] > button`);
  };
  const room = (t: string) => (on ? roomFor(partsOn([MAP[on.i].page], mapRows, b).map((p) => (p.i === on.i ? { i: p.i, all: on.was } : p)), on, t) : 0);

  const press = (p: Part) => {
    const all = branches(b, p.i);
    if (all.length < MOST_HOPES) return start({ i: p.i, h: all.length });
    size();
    setOn(undefined);
    setNear(p.i);
    setFull(p.i);
  };

  const side = (out: number): CSSProperties => (left ? { right: out } : { left: out });
  // On a phone the pages are drawn smaller. What isn't printed on them, but is there to read or press, isn't.
  const own = (from: string): CSSProperties => (grow > 1 ? { transform: `scale(${grow})`, transformOrigin: from } : {});
  return (
    <div ref={box} data-lifemap={n} style={{ position: "absolute", inset: 0 }}>
      <svg width={W} height={794} aria-hidden="true" fill="none" stroke="#8a4f1c" strokeWidth={1.5} strokeLinecap="round" style={drawn}>
        {laid.parts.map((p) => <path key={p.i} d={stem(p, x, d)} />)}
        {laid.parts.flatMap((p) => p.items.map((it) => {
          const cls = on && it.key === keyOf(on) && !on.was[on.h]?.off[on.o ?? -1] && (on.o != null || !on.was[on.h]) ? "pl-newbranch" : undefined;
          if (it.o == null) { const [a, z] = [p.x + p.w / 2, it.x - 6]; return <path key={it.key} className={cls} pathLength={1} d={curve(x(a), p.y, x(z), it.y, 0.55)} />; }
          const from = p.items.find((q) => q.o == null && q.h === it.h)!;
          return <path key={it.key} className={cls} pathLength={1} d={curve(x(p.ends[from.key] + 6), from.y, x(it.x - 5), it.y, 0.6)} />;
        }))}
        <ellipse cx={left ? W : 0} cy={MID} rx={84} ry={43} fill="#efe4cc" />
        <text x={left ? W - 3 : 3} y={MID + 7} textAnchor={left ? "end" : "start"} fontSize={21} fill="#1f1a14" stroke="none">{left ? "My" : "life"}</text>
      </svg>
      {laid.parts.map((p) => {
        const m = MAP[p.i];
        const all = on?.i === p.i ? on.was : branches(b, p.i);
        const round: CSSProperties = { ...side(p.x - p.w / 2), top: p.y - p.tall / 2, width: p.w, height: p.tall };
        const has = all.length > 0 || on?.i === p.i || undefined;
        return (
          <div key={p.i} role={open ? "group" : undefined} aria-label={open ? m.name : undefined}>
            <div className="pl-part" data-part={p.i} data-spot={`life.${p.i}`} data-has={has} style={round}>
              {adds || locked ? (
                <button type="button" aria-label={locked ? m.name : all.length >= MOST_HOPES ? `${m.name}, with ${all.length} added` : `Add something to ${m.name}`} onClick={(e) => { if (locked) { e.stopPropagation(); pick!(`life.${p.i}`); } else press(p); }}>
                  {m.name}
                  {adds && all.length < MOST_HOPES && <i aria-hidden="true" />}
                </button>
              ) : <span>{m.name}</span>}
            </div>
            {p.items.map((it) => {
              const at: At = { i: p.i, h: it.h, ...(it.o != null && { o: it.o }) };
              if (on && keyOf(on) === it.key) return <Write key={it.key} at={at} it={it} on={on} dry={!adds} room={room} type={type} done={done} style={writeAt(it, left, grow)} across={!!across} close={() => setOn(undefined)} branch={() => { const now = kept(on.was, on, on.t); setOn({ i: p.i, h: it.h, o: now[it.h].off.length, was: branches(b, p.i), t: "" }); }} />;
              const words = <>{it.struck && <><s>{it.struck}</s> </>}{it.t}</>;
              const style: CSSProperties = { ...side(it.x), top: it.y - it.tall / 2, width: it.w, fontSize: it.font, textAlign: left ? "right" : "left", whiteSpace: it.one ? "nowrap" : undefined, color: it.o == null ? "#1f1a14" : "#4a3b2a" };
              return open && !locked
                ? <button key={it.key} type="button" className="pl-branch" style={style} aria-label={`${it.t}. ${adds ? "Change it" : "Cross it out and write beside it"}`} onClick={() => start(at)}>{words}</button>
                : <div key={it.key} className="pl-branch" style={style}>{words}</div>;
            })}
            {adds && near === p.i && full == null && p.items.filter((it) => it.o == null && all[it.h] && all[it.h].off.length < MOST_OFF && !(on && on.i === p.i && on.h === it.h)).map((it) => {
              const off = all[it.h].off.length;
              const under = off > 0;
              return <button key={`+${it.key}`} type="button" className="pl-branchoff" aria-label={`Branch off ${it.t}`} style={{ ...side((under ? it.x + it.w / 2 : it.x + it.w + 14) - 15), top: (under ? it.y + it.tall / 2 + 7 : it.y) - 15, ...own("50% 50%") }} onClick={() => start({ i: p.i, h: it.h, o: off })} />;
            })}
            {full === p.i && <div className="pl-mapnote" role="status" style={{ ...side(p.x - 80), top: p.y + 29, width: 160, ...own("50% 0") }}>{all.length > MOST_HOPES ? "There’s room for three. Press one to change it, or clear it." : "That’s your three. Press one to change it."}</div>}
          </div>
        );
      })}
    </div>
  );
}

const keyOf = (at: At) => `${at.i}.${at.h}${at.o == null ? "" : `.${at.o}`}`;
const curve = (ax: number, ay: number, bx: number, by: number, k: number) => `M${ax} ${ay}C${ax + (bx - ax) * k} ${ay} ${ax + (bx - ax) * (1 - k)} ${by} ${bx} ${by}`;

/** From the middle, on the fold, to a part of their life. */
function stem(p: Part, x: (out: number) => number, d: number): string {
  const dy = p.y - MID;
  const end = p.x - p.w / 2;
  if (Math.abs(dy) < 40) return curve(x(84), MID, x(end), p.y, 0.5);
  return `M${x(54)} ${MID + Math.sign(dy) * 33}Q${x(54) + d * 5} ${p.y} ${x(end)} ${p.y}`;
}

/** The line to write on lies over where the words will be, and stays on the paper: near the foot its question goes above it. */
function writeAt(it: Placed, left: boolean, grow: number): CSSProperties {
  const w = it.o != null ? 180 : grow > 1 ? 208 : 232;
  const out = Math.min(it.x, W - 24 - w * grow);
  const up = it.y + 20 + 170 * grow > 794;
  return {
    [left ? "right" : "left"]: out, width: w, ...(up ? { bottom: 794 - it.y - 20, flexDirection: "column-reverse" } : { top: it.y - 20 }),
    ...(grow > 1 && { transform: `scale(${grow})`, transformOrigin: `${left ? "100%" : "0"} ${up ? "100%" : "0"}` }),
  };
}

/** Writing on the end of a branch, with its question under it. */
function Write({ at, on, dry, room, type, done, branch, close, style, across }: {
  at: At; it: Placed; on: Writing; dry: boolean; room: (t: string) => number; type: (t: string) => void; done: (undo?: boolean) => void; branch: () => void; close: () => void; style: CSSProperties; across: boolean;
}) {
  const el = useRef<HTMLInputElement>(null);
  const byKey = useRef(false); // Tab leaves it; a press is heard by the map
  const held = useRef<string | null>(null); // a phone's keyboard holds a word until it's finished
  const m = MAP[at.i];
  const off = on.was[at.h]?.off.length ?? 0;
  const own = at.o == null;
  const q = dry ? "Write it again, beside the old one" : own ? m.q : "Anything in particular?";
  const blank = !on.t.trim();
  useLayoutEffect(() => { const i = el.current!; i.focus({ preventScroll: true }); i.setSelectionRange(i.value.length, i.value.length); }, []);
  // On a phone the pages slide to it, and once the keyboard is up the screen moves to keep it in sight.
  useEffect(() => {
    if (!across) return;
    const box = el.current!.parentElement!;
    bringAcross(box, box.closest("[role=group]")?.querySelector(".pl-part"));
    const v = window.visualViewport;
    const lift = () => { const over = box.getBoundingClientRect().bottom + 12 - (v ? v.offsetTop + v.height : window.innerHeight); if (over > 0) window.scrollBy({ top: over }); };
    lift();
    v?.addEventListener("resize", lift);
    return () => v?.removeEventListener("resize", lift);
  }, [across]);
  return (
    <div
      className="pl-mapwrite" data-mapwrite data-up={style.flexDirection ? true : undefined} style={{ ...style, fontFamily: SERIF }}
      onBlur={(e) => { if (byKey.current && !e.currentTarget.contains(e.relatedTarget)) close(); }}
      onKeyDown={(e) => {
        byKey.current = e.key === "Tab";
        e.stopPropagation();
        if (e.key === "Escape") done(true);
        // Without this, the same press would go on to press the part it hands back to.
        else if (e.key === "Enter" && e.target === el.current && !e.nativeEvent.isComposing) { e.preventDefault(); done(); }
      }}
    >
      <input
        ref={el} aria-label={q} value={on.t} placeholder={own && !dry ? m.ph : undefined} enterKeyHint="done" autoComplete="off"
        onCompositionStart={() => { held.current = on.t; }}
        onCompositionEnd={(e) => { const was = held.current ?? on.t; held.current = null; type(keepTo(e.currentTarget, was, room)); }}
        onChange={(e) => type(held.current === null ? keepTo(e.target, on.t, room) : e.target.value)}
      />
      <div className="pl-mapask">
        <span>{own && !dry && blank && off ? "Clear the ones off it first, and then this." : q}</span>
        {room(on.t) <= 8 && <Left n={room(on.t)} />}
        {own && !dry && !blank && off < MOST_OFF && <button type="button" className="pl-link" onClick={branch}>Branch off this</button>}
        {dry && <button type="button" className="pl-link" onClick={() => done()}>Keep the new line</button>}
      </div>
    </div>
  );
}
