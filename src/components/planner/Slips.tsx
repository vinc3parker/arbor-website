"use client";

import { Fragment, createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { canSeal, current, isDry, list, longDate, set, str, type Book, type ChapterId } from "@/lib/planner/book";
import { track } from "@/lib/planner/analytics";
import { AREAS5, ASKS, CHAPTER_BY_ID, DAYS, DO_NOW, FELT, GLAD, LITTLE_PARTS, LIVING_Q, NOW, REST_Q, VALUES, WEEKDAY, WORK_Q } from "@/lib/planner/content";
import { icsFile, plannerDates } from "@/lib/planner/dates";
import {
  LIFE, MONTH_NAMES, MONTH_SHORT, aboutMe, acrossLife, addIdea, chooseThree, doesLines, doneBy, doneLines, goalLeadsTo, goals, keptFrom, knownBefore, leaving, littleBetter, littleWorse, months, moreOf, pastYear, remembered, saidAtWork, saidOfMe, sceneOptions, scenes, sentences,
  shortLabel, strengths, takeSmaller, things, threeOptions, tiles, twoYears, valueOptions, values, withMoment, workTiles, type Goal, type Month, type Remembered, type Scene, type Tile,
} from "@/lib/planner/derive";
import { PLACES, chapterOfPage, finishes, headLeft, laidOut } from "@/lib/planner/places";
import { DATES, GOAL, KEEP, LEAVE, PERSON, TILE, VALUE, backLeft, clip, dateLeft, dateRows, left, leftAt, shorten, spaceFor, type Space } from "@/lib/planner/room";
import { ConstellationMark } from "./ConstellationMark";
import { Chips, DryLine, Ink, Left, download, keepTo, useBook } from "./ui";

// What's on the slip for each place in the book (lib/planner/places.ts): the field, a few ways to begin, and nothing else.

// ---------- parts

/** Which line the pen is on. It stays there when they press something else, so nothing moves under their finger. */
const Pen = createContext<{ at?: string; put: (id: string) => void }>({ put: () => {} });

function OnePen({ children }: { children: ReactNode }) {
  const [at, put] = useState<string>();
  return <Pen.Provider value={{ at, put }}>{children}</Pen.Provider>;
}

/**
 * A line to write, with a few ways to begin. One ending in "…" is the start of a sentence. With room for three lines or
 * more they stay, and each one adds to what's there. Dry ink can only be crossed out. `from` is for ones in their own
 * words: it says where they're from, and they show without waiting for the pen.
 */
function Line({ path, label, value, onChange, lines = 1, ph, ideas, from }: { from?: string; path: string; label: string; value: string; onChange: (v: string) => void; lines?: number; ph?: string; ideas?: string[] }) {
  const { book } = useBook();
  const pen = useContext(Pen);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const { put } = pen;
  // The slip starts them on its first line before this can hear about it.
  useEffect(() => { if (box.current?.contains(document.activeElement)) put(id); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (isDry(book, path)) return <div className="pl-line"><span className="pl-flabel">{label}</span><DryLine path={path} label={label} lines={lines} /></div>;
  const more = lines > 2;
  const room = (t: string) => leftAt(book, path, t);
  const add = (idea: string) => {
    onChange(addIdea(value, idea, ideas!));
    const ink = box.current?.querySelector("textarea");
    if (ink) requestAnimationFrame(() => { ink.focus({ preventScroll: true }); ink.setSelectionRange(ink.value.length, ink.value.length); });
  };
  return (
    <div ref={box} className="pl-line" onFocus={(e) => { if (e.target instanceof HTMLTextAreaElement) put(id); }}>
      <span className="pl-flabel">{label}</span>
      <Ink label={label} value={value} lines={lines} placeholder={ph} room={room} onChange={onChange} />
      <Left n={room(value)} />
      {/* Only for the line they're on, so a slip with a few lines stays short. Pressing one leaves the pen where it is. */}
      {from && !value.trim() && <span className="pl-slipnote">{from}</span>}
      {!!ideas?.length && (from || pen.at === id) && (more || !value.trim()) && <div className="pl-chips" role="group" aria-label={more ? "Things to add" : "Ways to begin"} onMouseDown={(e) => e.preventDefault()}>{ideas.map((x) => <button key={x} type="button" className="pl-chip" disabled={room(addIdea(value, x, ideas)) < 0} onClick={() => add(x)}>{x}</button>)}</div>}
    </div>
  );
}

/** Add a photo from their device, change it, or take it out. */
function PhotoPick({ photo, add, onPhoto }: { photo?: string; add: string; onPhoto: (id: string | undefined) => void }) {
  const { addPhoto } = useBook();
  const [is, setIs] = useState<"ready" | "opening" | "bad">("ready");
  const pick = async (input: HTMLInputElement) => {
    const f = input.files?.[0];
    if (!f) return;
    setIs("opening");
    try { onPhoto(await addPhoto(f)); setIs("ready"); } catch { setIs("bad"); }
    input.value = ""; // so the same one can be chosen again
  };
  return (
    <>
      <label className="pl-chip" aria-busy={is === "opening"}>
        {is === "opening" ? "Adding your photo" : photo ? "Change the photo" : add}
        <input type="file" accept="image/*,.heic,.heif" disabled={is === "opening"} className="pl-sr" onChange={(e) => pick(e.currentTarget)} />
      </label>
      {photo && <button type="button" className="pl-chip" onClick={() => onPhoto(undefined)}>Take the photo out</button>}
      {is === "bad" && <p className="pl-slipnote" role="alert" style={{ flexBasis: "100%" }}>That photo wouldn’t open. Try another, or a screenshot of it.</p>}
    </>
  );
}

/** A line kept at an answer of its own. */
function Say({ path, ...line }: { from?: string; path: string; label: string; lines?: number; ph?: string; ideas?: string[] }) {
  const { book, update } = useBook();
  return <Line {...line} path={path} value={str(book, path)} onChange={(v) => update((b) => set(b, path, v))} />;
}

/** A question with a few answers to choose from. */
function Choose({ path, label, options, multi, max, fits }: { fits?: (v: string[]) => boolean; path: string; label: string; options: string[]; multi?: boolean; max?: number }) {
  const { book, update } = useBook();
  const value = multi ? list<string>(book, path) : str(book, path);
  return (
    <div className="pl-line">
      <span className="pl-flabel">{label}</span>
      {isDry(book, path) ? <div className="pl-dry">{Array.isArray(value) ? value.join(", ") : value}</div> : <Chips label={label} options={options} multi={multi} max={max} fits={fits} value={value} onChange={(v) => update((b) => set(b, path, v))} />}
    </div>
  );
}

const Note = ({ children }: { children: ReactNode }) => <p className="pl-slipnote">{children}</p>;

const putRow = (b: Book, key: string, n: number, i: number, patch: Record<string, string>): Book => {
  const next = Array.from({ length: n }, (_, j) => ({ ...(list<Record<string, string>>(b, key)[j] ?? {}) }));
  Object.assign(next[i], patch);
  while (next.length && Object.values(next[next.length - 1]).every((x) => !x)) next.pop();
  return set(b, key, next);
};

/** One row of a list: a person, a proud thing. */
function RowLines({ rowKey, n, i, cols }: { rowKey: string; n: number; i: number; cols: { k: string; label: string; lines?: number; ph?: string; ideas?: string[] }[] }) {
  const { book, update } = useBook();
  const r = list<Record<string, string>>(book, rowKey)[i];
  return <>{cols.map((c) => <Line key={c.k} path={`${rowKey}.${i}.${c.k}`} label={c.label} value={r?.[c.k] ?? ""} lines={c.lines} ph={c.ph} ideas={c.ideas} onChange={(v) => update((b) => putRow(b, rowKey, n, i, { [c.k]: v }))} />)}</>;
}

/** Add one of their own to the choices. */
function AddOwn({ label, ph, space = { w: 443 }, room = (t) => left(t, space), onAdd }: { label: string; ph: string; space?: Space; room?: (t: string) => number; onAdd: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <div className="pl-line">
      <form className="pl-addown" onSubmit={(e) => { e.preventDefault(); if (v.trim()) onAdd(v.trim()); setV(""); }}>
        <input className="pl-ink" aria-label={label} placeholder={ph} value={v} enterKeyHint="done" onChange={(e) => setV(keepTo(e.target, v, room))} />
        <button type="submit" className="pl-link" disabled={!v.trim()}>Add</button>
      </form>
      <Left n={room(v)} />
    </div>
  );
}

// ---------- Part I

const MONTH_IDEAS = ["Went to…", "Started…", "Finished…", "Met…", "Celebrated…", "Got through…", "The best bit was…", "I learned…"];

/**
 * A list to write, one thing to a line, as on the page. Enter starts the next one, and so does a suggestion. There's
 * always an empty line waiting, so it never looks finished before they are.
 */
function Things({ label, text, onChange, ideas, room, lines }: { label: string; text: string; onChange: (text: string) => void; ideas: string[]; room: (text: string) => number; lines: number }) {
  const pad = (r: string[]) => {
    const next = [...r];
    while (next.length > lines && !next.at(-1) && !next.at(-2)) next.pop();
    while (next.length < lines || next.at(-1)) next.push("");
    return next;
  };
  const [rows, setRows] = useState(() => pad(things(text)));
  const box = useRef<HTMLDivElement>(null);
  const swap = (i: number, v: string) => rows.map((x, j) => (j === i ? v : x));
  const save = (r: string[], at?: number, caret?: number) => {
    const next = pad(r);
    // Drawn at once, so the pen is on the new line before their next key.
    flushSync(() => { setRows(next); onChange(things(next.join("\n")).join("\n")); });
    if (at == null) return;
    const ink = box.current?.querySelectorAll("textarea")[at];
    ink?.focus({ preventScroll: true });
    ink?.setSelectionRange(caret ?? ink.value.length, caret ?? ink.value.length);
  };
  // Enter, or a list pasted in, arrives as line breaks in what was typed.
  const type = (i: number, v: string) => {
    const [first, ...rest] = v.split(/\r?\n/);
    if (!rest.length) return save(swap(i, v));
    const spare = !rows[i + 1] && rest.length === 1; // the next line is empty, so use it
    save([...rows.slice(0, i), first, ...rest, ...rows.slice(i + (spare ? 2 : 1))], i + rest.length, rest.length === 1 ? 0 : undefined);
  };
  // A suggestion starts the next empty line, or takes the place of one they haven't written from yet.
  const first = rows.findIndex((x) => !x.trim());
  const begun = rows.findIndex((x) => ideas.some((y) => y.endsWith("…") && x.trim() === y.slice(0, -1)));
  const at = begun >= 0 ? begun : first;
  const start = (idea: string) => (idea.endsWith("…") ? `${idea.slice(0, -1)} ` : idea);
  return (
    <div ref={box} className="pl-line" role="group" aria-label={label}>
      <span className="pl-flabel">{label}</span>
      <div>
        {rows.map((x, i) => (
          <div
            key={i} className="pl-thing" data-empty={!x || undefined} data-start={i === first || undefined}
            onKeyDown={(e) => {
              const ink = e.target as HTMLTextAreaElement;
              if (e.key === "Backspace" && i > 0 && !ink.selectionStart && !ink.selectionEnd) {
                e.preventDefault();
                save([...rows.slice(0, i - 1), rows[i - 1] + x, ...rows.slice(i + 1)], i - 1, rows[i - 1].length);
              } else if (e.key === "Enter" && !x.trim() && !e.metaKey && !e.ctrlKey) e.preventDefault(); // one empty line is enough
            }}
          >
            <Ink label={`${label} ${i + 1}`} value={x} placeholder={i && i === first ? "And…" : undefined} next room={(v) => room(swap(i, v).join("\n"))} onChange={(v) => type(i, v)} />
          </div>
        ))}
      </div>
      <Left n={room(rows.join("\n"))} />
      <div className="pl-chips" role="group" aria-label="Things to add" onMouseDown={(e) => e.preventDefault()}>{ideas.map((x) => <button key={x} type="button" className="pl-chip" disabled={rows.includes(x) || room(swap(at, start(x)).join("\n")) < 0} onClick={() => save(swap(at, start(x)), at)}>{x}</button>)}</div>
    </div>
  );
}

function MonthSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const m = months(book)[i];
  const put = (x: Partial<Month>) => update((b) => {
    const next = months(b).map((y) => ({ ...y }));
    next[i] = { ...next[i], ...x };
    if (!next[i].text) delete (next[i] as Partial<Month>).text;
    return set(b, "c1.months", next.some((y) => y.text || y.quiet || y.photo) ? next : []);
  });
  return (
    <>
      {isDry(book, "c1.months")
        ? <Line path={`c1.months.${i}.text`} label={`What happened in ${MONTH_NAMES[i]}?`} value={m.text ?? ""} lines={4} onChange={() => {}} />
        : <Things label={`What happened in ${MONTH_NAMES[i]}?`} text={m.text ?? ""} lines={4} room={(t) => leftAt(book, `c1.months.${i}.text`, t)} ideas={MONTH_IDEAS} onChange={(text) => put({ text })} />}
      {!isDry(book, "c1.months") && (
        <div className="pl-chips pl-extras">
          <button type="button" className="pl-chip" aria-pressed={!!m.quiet} onClick={() => put({ quiet: !m.quiet })}>A quiet month</button>
          <PhotoPick photo={m.photo} add="Add a photo" onPhoto={(photo) => put({ photo })} />
        </div>
      )}
    </>
  );
}

function RememberSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const r = list<Remembered>(book, "c1.remember")[i];
  const ms = months(book);
  const put = (x: Partial<Remembered>) => update((b) => set(b, "c1.remember", withMoment(list<Remembered>(b, "c1.remember"), i, x)));
  const had = ms.map((m, j) => ({ m, j })).filter((x) => x.m.text);
  const ideas = r?.month != null ? sentences(ms[r.month].text) : [];
  const dry = isDry(book, "c1.remember");
  return (
    <>
      {!dry && had.length > 0 && <div className="pl-line"><span className="pl-flabel">From which month?</span><Chips label="Which month" options={had.map((x) => MONTH_SHORT[x.j])} value={r?.month != null ? MONTH_SHORT[r.month] : ""} onChange={(v) => put({ month: v ? MONTH_SHORT.indexOf(v as string) : null })} /></div>}
      {!dry && !r?.text && ideas.length > 1 && <div className="pl-chips">{ideas.map((s) => <button key={s} type="button" className="pl-chip" onClick={() => put({ text: clip(s, spaceFor("c1.remember.0.text")) })}>{shortLabel(s)}</button>)}</div>}
      <Line path={`c1.remember.${i}.text`} label="What will you still remember in ten years?" value={r?.text ?? ""} onChange={(v) => put({ text: v })} />
      {(r?.text || dry) && <Line path={`c1.remember.${i}.why`} label="Why did it matter?" value={r?.why ?? ""} lines={2} onChange={(v) => put({ why: v })} ideas={["It changed…", "I finally…", "We were all together"]} />}
    </>
  );
}

function ProudSlip({ i }: { i: number }) {
  const { book } = useBook();
  const did = { k: "did", label: "I’m proud that I…", lines: 3, ph: "What you did, and why it means something to you", ideas: ["kept going with…", "said no to…", "asked for…", "looked after…"] };
  return <RowLines rowKey="c1.proud" n={3} i={i} cols={current(book, `c1.proud.${i}.took`) ? [did, { k: "took", label: "What did it take?" }] : [did]} />;
}

/** A list of their own, one thing to a line, so each can come back on its own later in the book. */
function SayThings({ path, label, ideas }: { path: string; label: string; ideas: string[] }) {
  const { book, update } = useBook();
  const text = str(book, path);
  const put = (v: string) => update((b) => set(b, path, v));
  return isDry(book, path) ? <Line path={path} label={label} value={text} lines={3} onChange={put} /> : <Things label={label} text={text} lines={3} room={(t) => leftAt(book, path, t)} ideas={ideas} onChange={put} />;
}

/** Something they wrote earlier, to think from. */
function Said({ on, says = "you said", lines, whole }: { on: string; says?: string; lines: string[]; whole?: boolean }) {
  if (!lines.length) return null;
  const short = (x: string) => (!whole && x.length > 90 ? `${x.slice(0, 90).replace(/[\s,;:.]+\S*$/, "")}…` : x.replace(/[.]$/, ""));
  return <Note>{on}{says && ` ${says}`} {lines.slice(0, 3).map((x) => `“${short(x)}”`).join(", ")}.</Note>;
}

function LivingSlip() {
  return <><div className="pl-slipfor">How did each one feel this year?</div>{AREAS5.map((a) => <Choose key={a.id} path={`c1.living.${a.id}.felt`} label={a.label} options={FELT} />)}</>;
}

function LiftedSlip() {
  return (
    <>
      <SayThings path="c1.lifted.what" label="What kept making an ordinary day better, and why?" ideas={["Mornings with…", "Walking…", "Time with…", "Finishing…"]} />
      <Note>You’ll choose what to keep doing on page 24.</Note>
    </>
  );
}

function WoreSlip() {
  const { book } = useBook();
  return (
    <>
      <SayThings path="c1.wore.what" label="What small things kept wearing you down, and why?" ideas={["Saying yes, because…", "Putting off…", "Not enough…", "Too much…"]} />
      <Note>You can leave them in {pastYear(book)}, on page 24.</Note>
    </>
  );
}

/** Room to let it out, then one step back from it, so the page doesn't leave them in the middle of it. */
const HARDEST: Record<string, { label: string; ideas: string[]; lines: number }> = {
  what: { label: "What do you want to get off your chest?", ideas: ["I was trying to…", "I never told anyone…", "I’m still…"], lines: 9 },
  friend: { label: "What would you say to a friend who’d had this year?", ideas: ["You don’t have to…", "It’s all right to…"], lines: 4 },
};
const HardNote = () => <Note>If it gets too much, Samaritans are free on 116 123, any time.</Note>;

const HARD: Record<string, { label: string; ideas: string[] }> = {
  what: { label: "What was the hardest part of the year?", ideas: ["Losing…", "Worrying about…", "Waiting for…"] },
  helped: { label: "What helped, even a little?", ideas: ["Talking to…", "Getting outside", "Time"] },
  differently: { label: "What would you do differently?", ideas: ["Ask for help sooner", "Say no to…", "Nothing"] },
  friend: { label: "What would you tell a friend going through it?", ideas: ["You don’t have to…", "It’s all right to…"] },
};

// ---------- Part II

function ValuesSlip() {
  const { book, update } = useBook();
  const v = values(book);
  if (isDry(book, "c2.values")) return <div className="pl-line"><span className="pl-flabel">What you value, most important first</span><div className="pl-dry">{v.join(", ")}</div></div>;
  return (
    <div className="pl-line">
      <span className="pl-flabel">{v.length < 3 ? "Three to five, most important first" : v.length < 5 ? `${v.length} chosen, room for ${5 - v.length} more` : "That’s your five"}</span>
      <div className="pl-chips" role="group" aria-label="What you value">
        {valueOptions(book).map((x) => {
          const n = v.indexOf(x);
          return <button key={x} type="button" className="pl-chip" aria-pressed={n >= 0} disabled={n < 0 && v.length >= 5} onClick={() => update((b) => set(b, "c2.values", n >= 0 ? values(b).filter((y) => y !== x) : [...values(b), x].slice(0, 5)))}>{n >= 0 ? `${n + 1}  ` : ""}{x}</button>;
        })}
      </div>
      <AddOwn label="Add your own" ph="One of your own" space={VALUE} onAdd={(x) => update((b) => {
        const own = valueOptions(b).includes(x) ? b : set(b, "c2.ownValues", [...list<string>(b, "c2.ownValues"), x]);
        return values(own).includes(x) || values(own).length >= 5 ? own : set(own, "c2.values", [...values(own), x]);
      })} />
      <Said on="From your" says={`${pastYear(book)}:`} lines={remembered(book).map((m) => (m?.text ?? "").trim()).filter(Boolean)} />
    </div>
  );
}

/** The one value they want more of. What more of it looks like is offered when they choose their three. */
function MoreSlip() {
  const { book } = useBook();
  const v = values(book);
  if (!v.length) return <Note>Ring what you value on page 11 first.</Note>;
  const on = moreOf(book) || str(book, "c2.moreWhen") || str(book, "c2.moreKept") || str(book, "c2.moreLooks");
  return (
    <>
      <Choose path="c2.more" label={`Which of these do you want more of in ${book.year}?`} options={v} />
      {on && <Say path="c2.moreWhen" label={`When did you live it most in ${pastYear(book)}?`} ph="A day, a trip, an ordinary evening" lines={2} />}
      {on && <Say path="c2.moreKept" label="What kept you from more of it?" ph="What was really behind it" lines={2} ideas={["I kept putting…", "I was waiting for…", "I told myself…"]} />}
      {on && <Say path="c2.moreLooks" label={`What would more of it look like in ${book.year}?`} ph="One ordinary thing you could do" lines={2} ideas={["Seeing…", "Saying yes to…", "Making time for…"]} />}
      {on && <Note>You’ll see these again when you choose your three, and when one gets hard.</Note>}
    </>
  );
}

const wrote = (b: Book, path: string) => [current(b, path).trim()].filter(Boolean);

/**
 * How they see themselves: something they judge themselves for, then something they handled well, each followed inward. It
 * asks what they did rather than what happened, so it can be one evening or a whole year, and it's always about them.
 */
const SELF: Record<string, { label: string; ideas: string[] }> = {
  judge: { label: "What did you do this year, or keep doing, that you judge yourself for?", ideas: ["I snapped at…", "I kept putting off…", "I stayed too long in…", "I never told…"] },
  judgeHead: { label: "What was going on in your head?", ideas: ["I was thinking…", "I was afraid…", "I told myself…"] },
  judgeFriend: { label: "What would a friend say about it?", ideas: ["You were…", "Anyone would have…", "You’re forgetting…"] },
  well: { label: "And what did you do this year, or keep doing, that you handled well?", ideas: ["I stayed calm when…", "I kept going with…", "I finally told…", "I asked for help with…"] },
  wellHead: { label: "What was going on in your head?", ideas: ["I was thinking…", "I nearly…", "I decided…"] },
  wellSays: { label: "What does that say about you?", ideas: ["I can…", "When it matters, I…", "I’m better than I think at…"] },
  notice: { label: "Look at the two together. What do you notice?", ideas: ["Both times, I…", "I’m at my best when…", "I’m hardest on myself when…"] },
};
function SelfSlip({ at }: { at: string }) {
  const { book } = useBook();
  const side = /^(judge|well)(Head|Friend|Says)$/.exec(at)?.[1];
  return (
    <>
      <Say path={`c2.self.${at}`} {...SELF[at]} lines={3} />
      {side && <Said on="You" says="wrote" lines={wrote(book, `c2.self.${side}`)} />}
      {at === "judgeHead" && <HardNote />}
      {/* On a phone the two are one above the other, and out of sight by now. */}
      {at === "notice" && <div className="pl-stacked"><Said on="You" says="wrote" lines={[...wrote(book, "c2.self.judge"), ...wrote(book, "c2.self.well")]} /></div>}
      {at === "notice" && <Note>You’ll see this again when you write “Right now, I am”, and when a goal gets hard.</Note>}
    </>
  );
}

/** What to send them. It goes from their own phone: we only put it on the clipboard. */
const ASK_THEM = "I’m doing my year planner. What do you think I’m good at, and what don’t I see about myself?";

function AskThem() {
  const { book } = useBook();
  const path = "c2.others.said";
  // Settled as the slip opens, so nothing moves when they start to write the answer.
  const [asking] = useState(() => !isDry(book, path) && !current(book, path).trim());
  const [is, setIs] = useState<"ready" | "copied" | "no">("ready");
  const copy = async () => { try { await navigator.clipboard.writeText(ASK_THEM); setIs("copied"); } catch { setIs("no"); } };
  return (
    <>
      {asking && (
        <div className="pl-line">
          <span className="pl-flabel">Ask {theirName(book)}</span>
          <div className="pl-tosend">
            <p>{ASK_THEM}</p>
            <button type="button" className="pl-chip" onClick={copy}>{is === "copied" ? "Copied" : "Copy the message"}</button>
            <span className="pl-slipnote" role="status">{is === "no" ? "That didn’t copy. Select the words to copy them yourself." : ""}</span>
          </div>
        </div>
      )}
      <Say path={path} label={`What did ${asking ? "they" : theirName(book, "they")} say?`} lines={3} />
      {asking && <Note>You can write the answer in any time before you seal the book.</Note>}
    </>
  );
}

/** How one real person sees them. The questions use the name once there is one. */
function OthersSlip({ at }: { at: string }) {
  const { book } = useBook();
  const name = theirName(book);
  if (at === "come") return <SayThings path="c2.others.come" label="What do people come to you for?" ideas={["Someone to listen", "A plan", "A laugh", "Fixing…"]} />;
  if (at === "who") {
    const known = [...new Set(list<{ name?: string }>(book, "c1.people").map((p) => p?.name?.trim() ?? ""))].filter((x) => x && leftAt(book, "c2.others.who", x) >= 0);
    return <Say path="c2.others.who" label="Who knows you well?" ph="Their name" ideas={known} />;
  }
  if (at === "thank") return <Say path="c2.others.thank" label={`What would ${name} thank you for?`} lines={3} ideas={["listening when…", "turning up when…", "putting up with…"]} />;
  if (at === "tease") return <Say path="c2.others.tease" label={`What would ${name} tease you about?`} lines={3} ideas={["always having to…", "never finishing…", "the way I…"]} />;
  if (at === "hidden") return <Say path="c2.others.hidden" label={`What haven’t you told ${name}?`} lines={3} ideas={["I worry about…", "it meant a lot when…", "I’ve been finding it hard to…"]} />;
  return <AskThem />;
}
/** What they'd want said once they've left the room, and whether they've given anyone a reason to. */
function RoomSlip({ at }: { at: string }) {
  const { book } = useBook();
  if (at === "close") return <><Say path="c2.room.close" label={`You’ve just left the room. What would you want ${theirName(book, "someone close to you")} to say about you?`} lines={3} ideas={["They always…", "You can count on them to…", "They make me feel…"]} /><Said on="On page 14" says="you said they’d thank you for" lines={wrote(book, "c2.others.thank")} /></>;
  if (at === "work") return <Say path="c2.room.work" label="And someone you work with?" lines={3} ideas={["They always…", "When it goes wrong, they…", "I’d ask them first about…"]} />;
  return <><Say path="c2.room.when" label="When did you last give them a reason to?" lines={3} ideas={["When I…", "Last week, I…", "It’s been a while since I…"]} /><Said on="You’d want them to say" says="" lines={saidOfMe(book)} /><Note>If nothing comes to mind, go on to the next one.</Note></>;
}
/** Who they chose on page 14, or "them". */
const theirName = (b: Book, or = "them"): string => { const n = current(b, "c2.others.who").trim(); return n && n.length <= 24 ? n : or; };

const COME: Record<string, { label: string; ideas: string[] }> = {
  message: { label: "People message you when…", ideas: ["they need to talk", "something’s broken", "they want a plan"] },
  friends: { label: "Friends ask you to help with…", ideas: ["big decisions", "moving house", "writing things"] },
  work: { label: "At work, you’re the one for…", ideas: ["calming things down", "the details", "new ideas"] },
  easy: { label: "What comes easily to you that others find hard?", ideas: ["Staying calm when…", "Remembering…", "Starting…"] },
};

// ---------- Part III

function DateSlip() {
  const { book, update } = useBook();
  const people = list<{ name: string; age: string }>(book, "c3.date.people");
  if (isDry(book, "c3.date.myAge")) return <Note>The ink is dry here. Everyone’s five years older, as you wrote it.</Note>;
  const age = (v: string) => v.replace(/\D/g, "").slice(0, 3);
  const room = (t: string) => left(`${t}, 100`, PERSON);
  return (
    <div className="pl-line">
      <span className="pl-flabel">How old are you all now?</span>
      <div className="pl-ages"><span>You</span><input className="pl-ink" inputMode="numeric" aria-label="Your age now" placeholder="Age" value={str(book, "c3.date.myAge")} onChange={(e) => update((b) => set(b, "c3.date.myAge", age(e.target.value)))} /></div>
      {[0, 1, 2, 3].map((i) => (
        <Fragment key={i}>
        <div className="pl-ages">
          <input className="pl-ink" aria-label={`Person ${i + 1}`} placeholder={i ? "And…" : "Someone close to you"} value={people[i]?.name ?? ""} onChange={(e) => { const name = keepTo(e.target, people[i]?.name ?? "", room); update((b) => putRow(b, "c3.date.people", 4, i, { name })); }} />
          <input className="pl-ink" inputMode="numeric" aria-label={`Their age now, person ${i + 1}`} placeholder="Age" value={people[i]?.age ?? ""} onChange={(e) => update((b) => putRow(b, "c3.date.people", 4, i, { age: age(e.target.value) }))} />
        </div>
        {people[i]?.name && <Left n={room(people[i].name)} />}
        </Fragment>
      ))}
      <Note>The page adds the five years.</Note>
    </div>
  );
}

/** The people closest to them, as old as they'll be. */
const olderThen = (b: Book): string[] => list<{ name?: string; age?: string }>(b, "c3.date.people").filter((p) => p?.name?.trim() && Number(p.age)).map((p) => `${p.name!.trim()}, ${Number(p.age) + 5}`);

function LaterSlip() {
  const { book } = useBook();
  const ages = olderThen(book);
  return (
    <>
      <Say path="c3.later" label={`What don’t you want to leave until later with ${ages.length ? "them" : "the people closest to you"}?`} lines={3} ideas={["Ask…", "Tell…", "Go to…", "See more of…"]} />
      {ages.length > 0 && <Note>In {book.year + 4}: {ages.join(" · ")}.</Note>}
    </>
  );
}

/** Something they'll have done by then: first in their work, then anywhere else. */
const DONE: [string, string[]][] = [
  ["What have you done in your work, paid or not? By then, I’ve…", ["started my own…", "been leading…", "finished…", "moved into…"]],
  ["What else, away from work? I’ve…", ["learned to…", "paid off…", "run…", "moved to…"]],
  ["And one more? I’ve…", ["been to…", "made time for…", "been there for…", "stopped…"]],
];
function DoneSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const [label, ideas] = DONE[i];
  return <Line path={`c3.done.${i}.t`} label={label} lines={3} value={list<Record<string, string>>(book, "c3.done")[i]?.t ?? ""} ideas={ideas} onChange={(v) => update((b) => putRow(b, "c3.done", 3, i, { t: v }))} />;
}

/** It's easy to write down what someone else would be proud of. This is where they can tell. */
function StillSlip() {
  const { book, update } = useBook();
  const done = doneBy(book).map((d, i) => ({ ...d, n: String(i + 1) })).filter((d) => d.t);
  const still = list<string>(book, "c3.still");
  if (!done.length) return <Note>Write something you’ve done first, just above.</Note>;
  if (isDry(book, "c3.still")) return <Note>The ink is dry here.</Note>;
  return (
    <div className="pl-line">
      <span className="pl-flabel">Which would you still want if nobody ever knew?</span>
      <div className="pl-goals" role="group" aria-label="What you’ve done by then">
        {done.map((d) => <button key={d.n} type="button" className="pl-chip" aria-pressed={still.includes(d.n)} onClick={() => update((b) => { const was = list<string>(b, "c3.still"); return set(b, "c3.still", was.includes(d.n) ? was.filter((x) => x !== d.n) : [...was, d.n].sort()); })}>{d.n}{"  "}{d.t.charAt(0).toUpperCase() + d.t.slice(1)}</button>)}
      </div>
      {still.length < done.length && <Note>If you’d leave one out, whose idea was it? You can still change it.</Note>}
    </div>
  );
}

/** What it takes, as something they do. Whether they do it already decides if it's offered for this year. */
const DOES = ["spend an hour on…", "practise…", "talk to…", "say no to…", "put aside…"];
function DoesSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const { t } = doneBy(book)[i];
  if (!t) return <Note>This works back from what you’ve done by {book.year + 4}. Write that on page 19 first.</Note>;
  const row = list<Record<string, string>>(book, "c3.done")[i];
  return (
    <>
      <div className="pl-slipfor">I’ve {t}</div>
      <Line path={`c3.done.${i}.does`} label="What does someone who’s done that do, most weeks? I…" lines={3} value={row?.does ?? ""} ideas={DOES} onChange={(v) => update((b) => putRow(b, "c3.done", 3, i, { does: v }))} />
      <Choose path={`c3.now.${i}`} label="Do you do it now?" options={DO_NOW} />
      {i === 0 && <Said on={`On page 12, you said more ${moreOf(book) ? inWords(moreOf(book)) : "of it"} looks like`} says="" lines={wrote(book, "c2.moreLooks")} />}
    </>
  );
}
const inWords = (v: string) => (VALUES.includes(v) ? v.toLowerCase() : v);

/** The day it all adds up to. What they do most weeks is offered in their own words, so it ends up somewhere in the day. */
function TuesdaySlip({ at }: { at: string }) {
  const { book } = useBook();
  const day = WEEKDAY.map((w) => current(book, `c3.weekday.${w.id}.text`).toLowerCase()).join(" ");
  const mine = doesLines(book).filter((x) => !day.includes(x.toLowerCase().replace(/[.]$/, "")));
  return (
    <>
      <Say path={`c3.weekday.${at}.text`} label={WEEKDAY.find((w) => w.id === at)!.q} lines={4} ideas={TUESDAY[at]} />
      <Said on="Most weeks by then:" says="" lines={mine} />
    </>
  );
}

function GladSlip() {
  const { book } = useBook();
  const glad = str(book, "c3.glad");
  return (
    <>
      <Choose path="c3.glad" label="Would you be glad to live this day?" options={GLAD} />
      {(glad === "Mostly" || glad === "No") && !isDry(book, "c3.glad") && <Note>{glad === "No" ? "Then it may be something on page 19 that needs to change, not the day." : "What spoils it? If it’s there because of something on page 19, you can still change that."}</Note>}
    </>
  );
}

const TUESDAY: Record<string, string[]> = {
  morning: ["I wake up…", "Coffee…", "The house is…"],
  daytime: ["I’m working on…", "I stop for…", "I’m with…"],
  evening: ["We cook…", "I walk…", "I’m home by…"],
  night: ["I fall asleep…", "I feel…"],
};

function WorkSlip() {
  const { book } = useBook();
  const wi = WORK_Q.where.options.indexOf(str(book, "c3.work.where"));
  const branch = WORK_Q.byWhere[wi];
  return (
    <>
      <Choose path="c3.work.heading" label={WORK_Q.heading.q} options={WORK_Q.heading.options} />
      <Choose path="c3.work.where" label={WORK_Q.where.q.replace("2031", String(book.year + 4))} options={WORK_Q.where.options} />
      {branch && <Choose path="c3.work.changed" label={branch.q} options={branch.options} multi />}
      {branch && <Choose path="c3.work.matters" label={(wi === 4 ? WORK_Q.mattersNotWorking : WORK_Q.matters).q} options={(wi === 4 ? WORK_Q.mattersNotWorking : WORK_Q.matters).options} multi max={2} />}
    </>
  );
}

// ---------- Part IV

const TAGS = ["Work", "Moving", "Money", "Learning", "Home", "Spare time", "People", "Little things"];

function ThreeSlip() {
  const { book, update } = useBook();
  const three = goals(book);
  const [mine, setMine] = useState<string>();
  if (isDry(book, "c4.three")) return <div className="pl-line"><span className="pl-flabel">Your three</span>{three.map((g) => <div key={g.title} className="pl-dry">{g.title}</div>)}</div>;
  const at = (g: Goal) => three.findIndex((x) => x.title === g.title);
  const opts = threeOptions(book);
  const add = (tag: string) => {
    const g = { title: mine!, tag };
    update((b) => {
      const own = threeOptions(b).some((x) => x.title === g.title) ? b : set(b, "c4.own", [...list<Goal>(b, "c4.own"), g]);
      return goals(own).length < 3 ? chooseThree(own, [...goals(own), g]) : own;
    });
    setMine(undefined);
  };
  return (
    <div className="pl-line">
      <span className="pl-flabel">{three.length < 3 ? "Choose up to three for this year" : "That’s your three. The rest can wait."}</span>
      {opts.length > 0 && (
        <div className="pl-goals" role="group" aria-label="What you could choose, from what you wrote">
          {opts.map((g) => <button key={g.title} type="button" className="pl-chip" aria-pressed={at(g) >= 0} disabled={at(g) < 0 && three.length >= 3} onClick={() => (at(g) < 0 && !g.tag ? setMine(g.title) : update((b) => chooseThree(b, at(g) >= 0 ? goals(b).filter((x) => x.title !== g.title) : [...goals(b), g])))}>{at(g) >= 0 ? `${at(g) + 1}  ` : ""}{g.title}</button>)}
        </div>
      )}
      {mine === undefined ? <AddOwn label="Write your own" ph={opts.length ? "Or one of your own" : "e.g. Run a 10k by October"} space={GOAL} onAdd={setMine} /> : (
        <><span className="pl-flabel">Which part of life is “{mine}”?</span><Chips label="Which part of life" options={TAGS} value="" onChange={(v) => add(v as string)} /></>
      )}
    </div>
  );
}

function KeepSlip() {
  const { book, update } = useBook();
  const keep = list<string>(book, "c4.keep");
  const all = [...new Set([...littleBetter(book).map((l) => l.t), ...keep])];
  const room = (t: string) => left([...keep, t].join(" · "), KEEP);
  return (
    <>
      <Choose path="c4.keep" label="Which little things come with you?" options={all} multi fits={(v) => left(v.join(" · "), KEEP) >= 0} />
      {!isDry(book, "c4.keep") && room("") > 8 && <AddOwn label="Something else to keep doing" ph={all.length ? "Something else" : "e.g. coffee on the step"} room={room} onAdd={(t) => update((b) => { const was = list<string>(b, "c4.keep"); return was.includes(t) ? b : set(b, "c4.keep", [...was, t]); })} />}
    </>
  );
}

function LeaveSlip() {
  const { book, update } = useBook();
  const out = leaving(book);
  const worse = littleWorse(book).map((l) => l.t);
  const dry = isDry(book, "c4.leave");
  const put = (f: (l: { t: string; instead: string }[]) => { t: string; instead: string }[]) => update((b) => set(b, "c4.leave", f(leaving(b))));
  const all = [...new Set([...worse, ...out.map((l) => l.t)])];
  return (
    <>
      {!dry && (
        <div className="pl-line">
          <span className="pl-flabel">What stays in {book.year - 1}? Up to three.</span>
          {all.length > 0 && <Chips label="Leave behind" multi max={3} options={all} value={out.map((l) => l.t)} onChange={(v) => put((was) => (v as string[]).map((t) => was.find((l) => l.t === t) ?? { t, instead: "" }))} />}
          {out.length < 3 && <AddOwn label="Something else to leave" ph={all.length ? "Something else" : "e.g. scrolling in bed"} space={LEAVE} onAdd={(t) => put((was) => (was.some((l) => l.t === t) ? was : [...was, { t, instead: "" }]))} />}
        </div>
      )}
      {out.map((l, i) => <Line key={l.t} path={`c4.leave.${i}.instead`} label={`Instead of “${l.t}”, you’ll…`} value={l.instead} ideas={["Read for…", "Go for…", "Ring…"]} onChange={(v) => put((was) => was.map((x, j) => (j === i ? { ...x, instead: v } : x)))} />)}
    </>
  );
}

/** Some places are about one of their three. */
function NeedsGoal({ i, children }: { i: number; children: ReactNode }) {
  const { book } = useBook();
  const g = goals(book)[i];
  if (!g) return <Note>{i && goals(book).length ? "This is here if you choose another. Fewer than three is fine." : "This is for one of your three. Choose them at the top of page 25 first."}</Note>;
  return <><div className="pl-slipfor">{g.title}</div>{children}</>;
}

function PlanSlip({ i }: { i: number }) {
  const { book } = useBook();
  const p = (k: string) => `c4.plan.${i}.${k}`;
  const lines = twoYears(book);
  // What they said they value, the one they want more of first.
  const cares = [...new Set([moreOf(book), ...values(book)])].filter(Boolean).slice(0, 3).map((v) => `I value ${VALUES.includes(v) ? v.toLowerCase() : v}`);
  const out = leaving(book).map((l) => l.t);
  const to = goalLeadsTo(book, goals(book)[i]?.title ?? "");
  return (
    <NeedsGoal i={i}>
      {lines.length > 0 && <Choose path={p("to")} label="Which of your two-year lines does it move?" options={lines} />}
      <Say path={p("why")} label="Why does it matter to you?" ideas={[...cares, "I want to feel…", "It lets me…"]} />
      <Said on={`It’s on the way to this, by ${book.year + 4}:`} says="" lines={to} />
      <Say path={p("week")} label={to.length ? "When does it happen, most weeks?" : "What does it look like, most weeks?"} ideas={["Tuesdays and…", "Every morning…", "One evening…"]} />
      <Say path={p("room")} label="Where does the time come from?" ideas={[...out.map((t) => `Less of ${t.charAt(0).toLowerCase()}${t.slice(1)}`), "Lunch breaks", "Getting up earlier"].slice(0, 4)} />
      <Say path={p("month")} label="What will you check each month?" ph="A count, or one honest question" ideas={["How many times I…", "Did I enjoy it?"]} />
    </NeedsGoal>
  );
}

function StuckSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const p = (k: string) => `c4.plan.${i}.${k}`;
  const score = str(book, `c4.honest.${i}.score`);
  const smaller = str(book, `c4.honest.${i}.smaller`).trim();
  const wet = !isDry(book, "c4.three");
  const mine = [...aboutMe(book), ...wrote(book, "c2.self.wellSays")].filter((x) => leftAt(book, p("strt"), x) >= 0).slice(0, 4);
  const kept = keptFrom(book, (x) => leftAt(book, p("stop"), x) >= 0);
  return (
    <NeedsGoal i={i}>
      <Say path={p("stop")} label="What in you is most likely to stop you?" ideas={[...(kept ? [kept] : []), "Being tired", "Putting it off", "Wanting it perfect"]} />
      <Said on="On page 13" says="you noticed" lines={wrote(book, "c2.self.notice")} />
      <Said on="In your letter," says="you said this nearly got in the way:" lines={wrote(book, "c3.letter.nearly")} />
      <Say path={p("when")} label="Your plan for that moment. When…" ideas={["I get home…", "I miss a day", "I don’t feel like it"]} />
      <Say path={p("ill")} label="…I’ll" ideas={["do ten minutes", "put my shoes on", "message…"]} />
      <Say path={p("strt")} label="What will help?" ideas={mine.length ? mine : strengths(book).filter((x) => leftAt(book, p("strt"), x) >= 0).slice(0, 4)} from={mine.length ? "You know this about yourself" : undefined} />
      <Say path={p("miss")} label="If you miss two weeks, you’ll…" ideas={["start again on Monday", "do a smaller version", "tell someone"]} />
      <Choose path={`c4.honest.${i}.score`} label="How sure are you, out of 10?" options={["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]} />
      {wet && Number(score) > 0 && Number(score) < 7 && (
        <>
          <Say path={`c4.honest.${i}.smaller`} label="What’s a smaller one you’d be surer of?" ph="e.g. Run twice a week, not every day" />
          {smaller && <button type="button" className="pl-link pl-use" onClick={() => update((b) => takeSmaller(b, i, smaller))}>Use the smaller one</button>}
        </>
      )}
    </NeedsGoal>
  );
}

// ---------- Part V

const COLOURS = [["paper", "Paper"], ["sage", "Sage"], ["amber", "Amber"], ["dark", "Cocoa"]];

function TileSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const b0 = laidOut(book);
  const work = i > 5;
  const dry = isDry(book, "c5.scenes");
  const gs = goals(book);
  const scene = scenes(b0)[i];
  const w = workTiles(book)[i - 6];
  const words = (work ? w?.words : scene?.words) ?? "";
  const look = tiles(b0)[i];
  const putScene = (x: Partial<Scene>) => update((was) => { const b = laidOut(was); return set(b, "c5.scenes", list<Scene>(b, "c5.scenes").map((s, j) => (j === i ? { ...s, ...x } : s))); });
  // The scenes are laid out first, so this tile's look and its place agree.
  const putWork = (x: Partial<{ words: string; goal: number }>) => update((was) => { const b = laidOut(was); return set(b, "c5.work", [0, 1].map((j) => ({ ...(list<{ words: string; goal: number }>(b, "c5.work")[j] ?? { words: "", goal: -1 }), ...(j === i - 6 ? x : {}) }))); });
  const putLook = (t: Tile) => update((was) => { const b = laidOut(was); const all = list<Tile | null>(b, "c5.tiles"); return set(b, "c5.tiles", Array.from({ length: Math.max(all.length, i + 1) }, (_, j) => (j === i ? t : all[j] ?? { kind: "words", colour: "paper" }))); });
  const short = (v: string) => shorten(v, (t) => left(t, TILE) >= 0);
  const flat = (v: string) => v.replace(/\n/g, " ");
  const used = scenes(b0).map((s) => s.full);
  const ideas = sceneOptions(book).filter((s) => !used.includes(s.full) && !used.includes(shorten(s.full, (t) => backLeft(t) >= 0))).slice(0, 10);
  return (
    <>
      {work && !dry && gs.length > 0 && (
        <div className="pl-line"><span className="pl-flabel">You, doing the work. Which of your three?</span>
          <Chips label="Which of your three" options={gs.map((g) => g.title)} value={gs[w?.goal ?? -1]?.title ?? ""} onChange={(v) => { const goal = gs.findIndex((g) => g.title === v); putWork({ goal, words: words || short(shortLabel(current(book, `c4.plan.${goal}.week`))) }); }} />
        </div>
      )}
      {!work && !dry && !words && ideas.length > 0 && (
        <div className="pl-line"><span className="pl-flabel">From your {book.year + 4}</span>
          <div className="pl-chips">{ideas.map((s) => <button key={s.full} type="button" className="pl-chip" onClick={() => putScene({ ...s, words: short(s.words), full: shorten(s.full, (t) => backLeft(t) >= 0) })}>{s.words}</button>)}</div>
        </div>
      )}
      <Line path={work ? `c5.work.${i - 6}.words` : `c5.scenes.${i}.words`} label={work ? "What does an ordinary week of it look like?" : "A few words for the front"} value={words} ph={work ? "e.g. Running in the rain" : "e.g. Coffee on the step"} onChange={(v) => (work ? putWork({ words: flat(v) }) : putScene({ words: flat(v), ...(scene.full && scene.full !== scene.words ? {} : { full: flat(v) }) }))} />
      {!work && words && <Line path={`c5.scenes.${i}.full`} label="And on the back, in full" value={scene.full} lines={2} onChange={(v) => putScene({ full: v })} />}
      {!dry && (
        <div className="pl-chips" role="group" aria-label="How it looks">
          {COLOURS.map(([id, name]) => <button key={id} type="button" className="pl-chip pl-swatch" data-colour={id} aria-pressed={look?.kind !== "own" && (look?.colour ?? "paper") === id} onClick={() => putLook({ kind: "words", colour: id })}>{name}</button>)}
          <PhotoPick photo={look?.kind === "own" ? look.photo : undefined} add="Use a photo" onPhoto={(photo) => putLook(photo ? { kind: "own", photo } : { kind: "words", colour: "paper" })} />
        </div>
      )}
    </>
  );
}

// ---------- Part VI

function CornerSlip() {
  const { book, update } = useBook();
  const none = book.answers["c6.corner.none"] === true;
  const dry = isDry(book, "c6.corner");
  return (
    <>
      {none ? <Say path="c6.corner.findBy" label="You’ll think of someone by…" ideas={["the end of January", "my birthday"]} /> : (
        <>
          <Say path="c6.corner.name" label="Who will ask how it’s going, and mean it?" ph="A first name is enough" />
          <Choose path="c6.corner.asks" label="What will you ask them to do?" options={ASKS} multi />
          <Say path="c6.corner.when" label="When will you tell them?" ideas={["This weekend", "At Sunday lunch", "On a walk"]} />
        </>
      )}
      {!dry && <button type="button" className="pl-link pl-use" onClick={() => update((b) => set(b, "c6.corner.none", none ? undefined : true))}>{none ? "I do have someone" : "Nobody comes to mind yet"}</button>}
      {!none && <Note>You tell them yourself. Arbor never contacts anyone.</Note>}
    </>
  );
}

type Extra = { date: string; label: string };

function DatesSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const start = `${book.year}-${String(i + 1).padStart(2, "0")}-`;
  const last = new Date(book.year, i + 1, 0).getDate();
  // A day without a name, or a name without a day, waits here until it has both.
  const [drafts, setDrafts] = useState(() => list<Extra>(book, "c6.dates.extra").filter((d) => d?.date?.startsWith(start)).map((d) => ({ day: String(Number(d.date.slice(8))), label: d.label })));
  const others = plannerDates(book).filter((d) => d.kind !== "date" && d.date.startsWith(start));
  const dry = isDry(book, "c6.dates.extra");
  const put = (j: number, x: Partial<{ day: string; label: string }>) => {
    const next = [...drafts];
    next[j] = { ...(next[j] ?? { day: "", label: "" }), ...x };
    setDrafts(next);
    const whole = next.filter((d) => Number(d.day) >= 1 && Number(d.day) <= last && d.label.trim()).map((d) => ({ date: `${start}${d.day.padStart(2, "0")}`, label: d.label }));
    update((b) => set(b, "c6.dates.extra", [...list<Extra>(b, "c6.dates.extra").filter((d) => !d?.date?.startsWith(start)), ...whole]));
  };
  // The month's other dates have their lines on the page first.
  const used = (but = -1) => others.length + drafts.reduce((sum, d, at) => sum + (at !== but && d?.label ? dateRows(d.day, d.label) : 0), 0);
  const room = (j: number, t: string) => dateLeft(drafts[j]?.day ?? "", t, used(j));
  return (
    <div className="pl-line">
      <span className="pl-flabel">What’s happening in {MONTH_NAMES[i]}?</span>
      {dry ? drafts.map((d, j) => <div key={j} className="pl-dry">{d.day} {d.label}</div>) : Array.from({ length: drafts.length + (used() < DATES.rows ? 1 : 0) }, (_, j) => (
        <Fragment key={j}>
        <div className="pl-ages pl-ages--day">
          <input className="pl-ink" inputMode="numeric" aria-label={`Day, date ${j + 1}`} placeholder="Day" value={drafts[j]?.day ?? ""} onChange={(e) => put(j, { day: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
          <input className="pl-ink" aria-label={`What’s on, date ${j + 1}`} placeholder="e.g. Mum’s birthday" value={drafts[j]?.label ?? ""} onChange={(e) => put(j, { label: keepTo(e.target, drafts[j]?.label ?? "", (t) => room(j, t)) })} />
        </div>
        {drafts[j]?.label && <Left n={room(j, drafts[j].label)} />}
        </Fragment>
      ))}
      {others.map((d) => <Note key={d.key}>{Number(d.date.slice(8))} {MONTH_NAMES[i]}: {d.title.charAt(0).toLowerCase() + d.title.slice(1)}</Note>)}
    </div>
  );
}

function CalendarSlip() {
  const { book, update } = useBook();
  const ds = plannerDates(book);
  const seasons = book.answers["c6.dates.seasons"] !== false;
  return (
    <>
      {!isDry(book, "c6.dates.seasons") && (
        <div className="pl-line"><span className="pl-flabel">Open your book again three times in the year?</span>
          <div className="pl-chips"><button type="button" className="pl-chip" aria-pressed={seasons} onClick={() => update((b) => set(b, "c6.dates.seasons", seasons ? false : undefined))}>March, September and December</button></div>
        </div>
      )}
      <button type="button" className="pl-btn pl-slipbtn" disabled={!ds.length} onClick={() => { download(new Blob([icsFile(book)], { type: "text/calendar" }), `arbor-${book.year}.ics`); track({ name: "planner_output", params: { output: "calendar" } }); }}>
        {ds.length === 1 ? "Add 1 date to my calendar" : `Add ${ds.length} dates to my calendar`}
      </button>
      <Note>It downloads a calendar file to open. Adding it again updates the same dates.</Note>
    </>
  );
}

/** The guides that go with their three. It only asks which they’d want: nothing would tell them when one is ready. */
function Further() {
  const { book, update } = useBook();
  const tell = list<string>(book, "c6.tellMe");
  const rows = acrossLife(book).filter((r) => r.star);
  if (!rows.length || isDry(book, "c6.tellMe")) return null;
  return (
    <div className="pl-line">
      <span className="pl-flabel">Arbor is making a guide for each part of life. Which would you want?</span>
      <div className="pl-chips">
        {rows.map((r) => {
          const app = LIFE.find((l) => l.id === r.id)!.app;
          const on = tell.includes(app);
          return <button key={r.id} type="button" className="pl-chip" aria-pressed={on} onClick={() => { update((b) => set(b, "c6.tellMe", on ? tell.filter((x) => x !== app) : [...tell, app])); if (!on) track({ name: "planner_tell_me", params: { app } }); }}>{app}, for {r.name.toLowerCase()}</button>;
        })}
      </div>
    </div>
  );
}

// ---------- finishing

/** A part's title page has a line that's easier to write once the rest is there, so it's asked for here. */
/** The line that heads a part. It's the last thing written, so the part is finished here. */
function Head({ ch }: { ch: ChapterId }) {
  const { book } = useBook();
  const place = PLACES.find((p) => p.last && chapterOfPage(p.page) === ch)!;
  return <><Title ch={ch} />{finishes(book, place) && <InkNote num={CHAPTER_BY_ID[ch].num} />}</>;
}

function Title({ ch }: { ch: ChapterId }) {
  const { book } = useBook();
  const past = pastYear(book);
  if (ch === "c1") return <><Say path="c1.name.title" label={`If ${past} had a name, what would it be?`} ideas={["The year of…", "The year I…", "The quiet year"]} /><Say path="c1.name.sentence" label={`And ${past} in one sentence?`} lines={2} /></>;
  if (ch === "c2") return <><Say path="c2.portrait" label="Right now, I am…" lines={3} ideas={["good at…", "learning to…", "tired of…", "ready for…"]} /><Said on="You see yourself" says="like this:" lines={[...wrote(book, "c2.self.wellSays"), ...aboutMe(book)]} /><Said on="Side by side," says="you noticed" lines={wrote(book, "c2.self.notice")} /><Said on={theirName(book, "Someone close to you")} says="would thank you for" lines={wrote(book, "c2.others.thank")} /><Said on={theirName(book, "They")} says="said" lines={wrote(book, "c2.others.said")} /></>;
  if (ch === "c3") return <><Say path="c3.sentence" label="In five years, I want to be…" lines={3} ideas={["someone who…", "living…", "free to…"]} /><Said on={`By ${book.year + 4}:`} says="" lines={doneLines(book)} /></>;
  if (ch === "c4") return <><Say path="c4.yearFor" label="This year is for…" lines={2} ideas={["making room for…", "getting back to…", "finishing…"]} /><Said on="On page 10" says={`you said ${past} taught you:`} whole lines={["1", "2"].map((n) => current(book, `c1.taught.${n}`).trim()).filter(Boolean)} /></>;
  return null;
}

const InkNote = ({ num }: { num: string }) => <Note>Finishing Part {num} dries the ink on its pages. After that you can cross a line out and write beside it, but not rub it out.</Note>;

function FinishSlip({ ch }: { ch: ChapterId }) {
  const { book } = useBook();
  const { num, pages } = CHAPTER_BY_ID[ch];
  const d = book.dry[ch];
  const head = headLeft(book, ch);
  if (d && ch === "c2") return <div className="pl-night"><ConstellationMark /></div>;
  if (d) return <Note>The ink on pages {pages[0]} to {pages[1]} dried on {longDate(d)}. You can still cross a line out and write beside it.</Note>;
  return (
    <>
      {ch === "c6" && <Further />}
      {head ? <Note>One thing left: {ch === "c1" ? `give ${pastYear(book)} a name` : `“${{ c2: "Right now, I am", c3: "In five years, I want to be", c4: "This year is for" }[ch as "c2"]}…”`}, at the front of this part.</Note> : <InkNote num={num} />}
    </>
  );
}

function SealSlip({ onSeal }: { onSeal: () => void }) {
  const { book } = useBook();
  const [p, setP] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const done = useRef(false);
  if (book.sealedAt) return <Note>Sealed on {longDate(book.sealedAt)}.</Note>;
  if (!canSeal(book)) return <Note>Come back to this once all six parts are written.</Note>;
  const finish = () => { if (!done.current) { done.current = true; onSeal(); } };
  const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; if (!done.current) setP(0); };
  const hold = () => {
    if (timer.current) return;
    const t0 = Date.now();
    timer.current = setInterval(() => { const v = Math.min(1, (Date.now() - t0) / 1200); setP(v); if (v >= 1) { stop(); finish(); } }, 30);
  };
  return (
    <>
      <button type="button" className="pl-wax" aria-label="Press and hold to seal your book, or press Enter" style={{ background: `conic-gradient(#4f6e55 ${p * 360}deg, rgba(60,45,30,.14) 0)` }} onPointerDown={hold} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (e.detail === 0) finish(); }}>
        <span>Press and hold</span>
      </button>
      <Note>Sealing finishes the book and can’t be undone. You can still read it, and cross lines out.</Note>
    </>
  );
}

// ---------- which slip goes with which place

export function SlipBody(p: { k: string; onSeal: () => void }) {
  return <OnePen><Body {...p} /></OnePen>;
}

function Body({ k, onSeal }: { k: string; onSeal: () => void }) {
  const { book } = useBook();
  const [kind, at] = k.split(".");
  const i = Number(at);
  switch (kind) {
    case "name": return <Head ch="c1" />;
    case "month": return <MonthSlip i={i} />;
    case "remember": return <RememberSlip i={i} />;
    case "people": return <RowLines rowKey="c1.people" n={5} i={i} cols={[{ k: "name", label: "Who shaped your year?", ph: "Their name" }, { k: "line", label: "How?", ideas: ["Always there", "Made me laugh", "Told me the truth", "We drifted apart", "It was hard going"] }]} />;
    case "proud": return <ProudSlip i={i} />;
    case "proudSays": return <><SayThings path="c1.proudSays" label="What do these show you about yourself?" ideas={["I can…", "I’m happiest when…", "I keep going", "I’m braver than I think"]} /><Note>You’ll see this on page 11, and on page 26 when a goal gets hard.</Note></>;
    case "lifted": return <LiftedSlip />;
    case "wore": return <WoreSlip />;
    case "hardest": return <><Say path={`c1.hard.${at}`} label={HARDEST[at].label} ideas={HARDEST[at].ideas} lines={HARDEST[at].lines} /><HardNote /></>;
    case "little": { const [part, good, bad, ph, ph2] = LITTLE_PARTS[i]; return <><Say path={`c1.little.${part}.better`} label={good} ph={ph} lines={2} /><Say path={`c1.little.${part}.worse`} label={bad} ph={ph2} lines={2} /></>; }
    case "hard": return <><Say path={`c1.hard.${at}`} label={HARD[at].label} ideas={HARD[at].ideas} lines={3} /><HardNote /></>;
    case "living": { if (!at) return <LivingSlip />; const a = AREAS5[i]; const [q, q2, ph, ph2] = LIVING_Q[a.id]; return <><Choose path={`c1.living.${a.id}.felt`} label={`${a.label}: how did it feel this year?`} options={FELT} /><Say path={`c1.living.${a.id}.a1`} label={q} ph={ph} /><Say path={`c1.living.${a.id}.a2`} label={q2} ph={ph2} /></>; }
    case "taught": return <><Say path={`c1.taught.${at}`} label={`What did ${pastYear(book)} teach you?`} lines={2} ideas={["I need…", "It’s fine to…", "Next time…"]} /><Said on="On page 8" says="you said this wore you down:" lines={things(current(book, "c1.wore.what"))} /><Note>You’ll see this again when you decide what {book.year} is for.</Note></>;

    case "values": return <ValuesSlip />;
    case "portrait": return <Head ch="c2" />;
    case "more": return <MoreSlip />;
    case "lived": {
      const v = values(book)[i];
      if (!v) return <Note>{values(book).length ? "This is here if you ring another value on page 11." : "Ring what you value on page 11 first."}</Note>;
      return <><div className="pl-slipfor">{v}</div><Say path={`c2.lived.${v}.yes`} label="When did you live it this year?" lines={2} /><Say path={`c2.lived.${v}.no`} label="And when didn’t you?" lines={2} /></>;
    }
    case "come": return <Say path={`c2.comeTo.${at}`} label={COME[at].label} ideas={COME[at].ideas} />;
    case "self": return <SelfSlip at={at} />;
    case "others": return <OthersSlip at={at} />;
    case "known":
      if (at === "how") return <><Say path="c2.known.how" label={knownBefore(book) ? "For that to be true, what would you have to do differently?" : "What’s one thing you’d do differently?"} lines={3} ideas={["Stop…", "Start…", "Say…", "Make time for…"]} /><Note>It’ll be there when you choose your three on page 25.</Note></>;
      return <><Say path={`c2.known.${at}`} label={at === "close" ? "What do you want the people close to you to know you for?" : "And in your work?"} lines={3} ideas={["Always…", "Being…", "Never…"]} />{str(book, `c2.known.${at}Now`) && <Choose path={`c2.known.${at}Now`} label="Would they say so now?" options={NOW} />}</>;
    case "room": return <RoomSlip at={at} />;

    case "sentence": return <Head ch="c3" />;
    case "date": return <DateSlip />;
    case "later": return <LaterSlip />;
    case "done": return <DoneSlip i={i} />;
    case "still": return <StillSlip />;
    case "does": return <DoesSlip i={i} />;
    case "weekday": return <TuesdaySlip at={at} />;
    case "glad": return <GladSlip />;
    case "was": return <Say path={`c3.weekday.${at}.text`} label={WEEKDAY.find((w) => w.id === at)!.q} lines={4} ideas={TUESDAY[at]} />;
    case "kind": return <Say path="c3.become.kind" label="What kind of person lives that life?" lines={2} ideas={["Calm, even when…", "Someone who…"]} />;
    case "someone": return <><RowLines rowKey="c3.become.someone" n={3} i={i} cols={[{ k: "t", label: "I’m someone who…", ideas: ["says what…", "makes time for…", "finishes…"] }]} /><Said on="On page 15" says="you wanted people to say" lines={saidOfMe(book)} /></>;
    case "work":
      if (at === "facts") return <WorkSlip />;
      return <><Say path={`c3.work.${at}`} lines={2} {...({ w1: { label: "What do you spend your days doing?", ideas: ["Making…", "Leading…", "Looking after…"] }, w2: { label: "Why that, and what do you get out of it?", ideas: ["I get to…", "It pays for…"] }, w3: { label: "What does it give other people?", ideas: ["Someone to…", "A place to…"] } } as Record<string, { label: string; ideas: string[] }>)[at]} />{at === "w3" && <Said on="On page 15" says="you wanted someone at work to say" lines={[saidAtWork(book)].filter(Boolean)} />}</>;
    case "around": return <Say path="c3.become.people" label="Who’s around you by then, and what do you bring them?" ph="What they’re like, rather than names" lines={2} />;
    case "inspires": return <Say path="c3.become.inspires" label="Who inspires you, and why?" ph="Someone you know, or someone you don’t" lines={2} />;
    case "rest": { const a = AREAS5[i]; const [q, q2, ph, ph2] = REST_Q[a.id].map((x) => x.replace("2031", String(book.year + 4))); return <><div className="pl-slipfor">{a.label}, {book.year + 4}</div><Say path={`c3.rest.${a.id}.a1`} label={q} ph={ph} lines={2} /><Say path={`c3.rest.${a.id}.a2`} label={q2} ph={ph2} lines={2} /></>; }
    case "letter": return <><Say path="c3.letter.place" label="Where are you writing from?" ph="e.g. the kitchen table" /><Say path="c3.letter.body" label="Dear me," lines={8} ph="What it’s like, what you’re proud of, what you stopped worrying about" /></>;
    case "nearly": return <Say path="c3.letter.nearly" label="What nearly got in the way, and how did you get past it?" lines={3} />;

    case "yearFor": return <Head ch="c4" />;
    case "three": return <ThreeSlip />;
    case "two": return <><RowLines rowKey="c4.twoYears" n={3} i={i} cols={[{ k: "t", label: `What’s true by December ${book.year + 1}?`, lines: 2, ideas: ["I have…", "I’m…", "I can…"] }]} /><Said on="In five years, you want to be" says="" lines={wrote(book, "c3.sentence")} /><Said on={`By ${book.year + 4}:`} says="" lines={doneLines(book)} /></>;
    case "keep": return <KeepSlip />;
    case "leave": return <LeaveSlip />;
    case "plan": return <PlanSlip i={i} />;
    case "stuck": return <StuckSlip i={i} />;

    case "tile": return <TileSlip i={i} />;

    case "first": return <NeedsGoal i={i}><Say path={`c6.first.${i}.step`} label="What’s the first small step?" ph="Something you could do in under an hour" lines={2} ideas={["Book…", "Message…", "Put out…"]} /><Choose path={`c6.first.${i}.day`} label="Which day?" options={DAYS} /><Say path={`c6.first.${i}.after`} label="Right after what?" ideas={["Breakfast", "Work", "The school run"]} /></NeedsGoal>;
    case "corner": return <CornerSlip />;
    case "dates": return <DatesSlip i={i} />;
    case "calendar": return <CalendarSlip />;
    case "pull": return <Say path="c6.pull" label="Is anything pulling against something else? What will you do about it?" lines={3} />;
    case "note": return <Say path={`notes.${at}`} label="Notes" lines={8} />;
    case "finish": return <FinishSlip ch={at as ChapterId} />;
    default: return <SealSlip onSeal={onSeal} />;
  }
}
