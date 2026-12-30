"use client";

import { Fragment, createContext, useContext, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { current, isDry, list, longDate, set, str, type Book, type ChapterId } from "@/lib/planner/book";
import { track } from "@/lib/planner/analytics";
import { AREAS5, ASKS, CHAPTER_BY_ID, DAYS, FELT, LITTLE_PARTS, LIVING_Q, MAP, NOW, REST_Q, THEN, WEEKDAY, WORK_Q, mapRows, type SceneId, type ThenId } from "@/lib/planner/content";
import { icsFile, plannerDates, seasonMonths, shortDay, weekAhead } from "@/lib/planner/dates";
import { COUNTRIES, countryOf, printed, type Printed } from "@/lib/planner/holidays";
import {
  MONTH_NAMES, MONTH_SHORT, aboutMe, addIdea, chooseThree, couldStart, dateTitle, firstTime, goals, habit, habitSays, held, heldDays, heldIn, knownBefore, leaving, littleWorse, markOf, months, moreOf, noticedBefore, ofThatDay, onDay, pastYear, peopleNamed, remembered, saidAtWork, saidOfMe, sentences,
  shortLabel, saidAsDone, startsIn, stopPath, things, valueOptions, values, waiting, withMoment, type Goal, type Held, type Leaving, type Mark, type Month, type Remembered, type Stop,
} from "@/lib/planner/derive";
import { HUE, four, fourLeft, goodLife, isFor, leftOut, name, unname } from "@/lib/planner/board";
import { choices, gotPath, pictured, type Choice } from "@/lib/planner/map";
import { PLACES, chapterOfPage, finishes, headLeft } from "@/lib/planner/places";
import { DAY, TICKED, LEAVE, PERSON, VALUE, WEEK, clip, forDay, left, leftAt, spaceFor, type Space } from "@/lib/planner/room";
import { proudFor } from "@/lib/planner/proud";
import { TILE } from "./book/Board";
import { LETTERS, MarkArt, NameRing, daysIn, lead } from "./book/Calendar";
import { ConstellationMark } from "./ConstellationMark";
import { FindSlip } from "./Find";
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
 * words: it says where they're from, and they show without waiting for the pen. `told` goes between the question and the line. `main` is for
 * the one the slip is there to ask.
 */
function Line({ path, label, value, onChange, lines = 1, ph, ideas, from, told, main }: { main?: boolean; from?: string; told?: ReactNode; path: string; label: string; value: string; onChange: (v: string) => void; lines?: number; ph?: string; ideas?: string[] }) {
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
      <span className={main ? "pl-slipfor" : "pl-flabel"}>{label}</span>
      {told}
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
function Say({ path, ...line }: { main?: boolean; from?: string; told?: ReactNode; path: string; label: string; lines?: number; ph?: string; ideas?: string[] }) {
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

/** The same, but the question leans on it, so it's set out above the line they write on. */
function Told({ on, lines }: { on: string; lines: string[] }) {
  const all = lines.join(", ").replace(/\s+/g, " ").replace(/[.]$/, "");
  return all ? <p className="pl-slipnote pl-told">{on}<em>{all.length > 140 ? `${all.slice(0, 140).replace(/[\s,;:.]+\S*$/, "")}…` : all}</em></p> : null;
}

function LivingSlip() {
  return <><div className="pl-slipfor">How did each one feel this year?</div>{AREAS5.map((a) => <Choose key={a.id} path={`c1.living.${a.id}.felt`} label={a.label} options={FELT} />)}</>;
}

function LiftedSlip() {
  return (
    <>
      <SayThings path="c1.lifted.what" label="What kept making an ordinary day better, and why?" ideas={["Mornings with…", "Walking…", "Time with…", "Finishing…"]} />
    </>
  );
}

function WoreSlip() {
  const { book } = useBook();
  return (
    <>
      <SayThings path="c1.wore.what" label="What small things kept wearing you down, and why?" ideas={["Saying yes, because…", "Putting off…", "Not enough…", "Too much…"]} />
      <Note>You can leave them in {pastYear(book)}, on page 31.</Note>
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
  const [open] = useState(() => noticedBefore(book)); // settled as the slip opens, so clearing an older book's line doesn't change the question
  if (at === "notice" && !open) return <TendSlip />;
  const side = /^(judge|well)(Head|Friend|Says)$/.exec(at)?.[1];
  return (
    <>
      <Say path={`c2.self.${at}`} {...SELF[at]} lines={3} />
      {side && <Said on="You" says="wrote" lines={wrote(book, `c2.self.${side}`)} />}
      {at === "judgeHead" && <HardNote />}
      {/* On a phone the two are one above the other, and out of sight by now. */}
      {at === "notice" && <div className="pl-stacked"><Said on="You" says="wrote" lines={[...wrote(book, "c2.self.judge"), ...wrote(book, "c2.self.well")]} /></div>}
      {at === "notice" && <Note>You’ll see this again when you write “Right now, I am”.</Note>}
    </>
  );
}

/** What they do again and again, seen in their own words: what sets it off, then what they do. It can be a good thing. */
function TendSlip() {
  const { book } = useBook();
  const more = moreOf(book);
  return (
    <>
      <Told on={`What kept you from more ${more ? more.toLowerCase() : "of it"}`} lines={wrote(book, "c2.moreKept")} />
      <div className="pl-slipfor">Look at the two together. What do you tend to do?</div>
      <Say path="c2.tend.when" label="When…" ideas={["I’m tired", "someone’s upset with me", "it matters to me"]} />
      <Say path="c2.tend.do" label="you tend to…" ideas={["say I’m fine", "take over", "go quiet", "keep busy"]} />
      {/* On a phone the two are one above the other, and out of sight by now. */}
      <div className="pl-stacked"><Said on="You" says="wrote" lines={[...wrote(book, "c2.self.judge"), ...wrote(book, "c2.self.well")]} /></div>
      {!isDry(book, "c2.tend.when") && <Note>If you’d like to leave it in {pastYear(book)}, you can on page 31.</Note>}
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

// ---------- Parts III and IV

function DateSlip() {
  const { book, update } = useBook();
  const people = list<{ name: string; age: string }>(book, "c4.date.people");
  if (isDry(book, "c4.date.myAge")) return <Note>The ink is dry here. Everyone’s five years older, as you wrote it.</Note>;
  const age = (v: string) => v.replace(/\D/g, "").slice(0, 3);
  const room = (t: string) => left(t, PERSON);
  return (
    <div className="pl-line">
      <span className="pl-flabel">How old are you all now?</span>
      <div className="pl-ages"><span>You</span><input className="pl-ink" inputMode="numeric" aria-label="Your age now" placeholder="Age" value={str(book, "c4.date.myAge")} onChange={(e) => update((b) => set(b, "c4.date.myAge", age(e.target.value)))} /></div>
      {[0, 1, 2, 3].map((i) => (
        <Fragment key={i}>
        <div className="pl-ages">
          <input className="pl-ink" aria-label={`Person ${i + 1}`} placeholder={i ? "And…" : "Someone close to you"} value={people[i]?.name ?? ""} onChange={(e) => { const name = keepTo(e.target, people[i]?.name ?? "", room); update((b) => putRow(b, "c4.date.people", 4, i, { name })); }} />
          <input className="pl-ink" inputMode="numeric" aria-label={`Their age now, person ${i + 1}`} placeholder="Age" value={people[i]?.age ?? ""} onChange={(e) => update((b) => putRow(b, "c4.date.people", 4, i, { age: age(e.target.value) }))} />
        </div>
        {people[i]?.name && room(people[i].name) < 5 && <Left n={room(people[i].name)} />}
        </Fragment>
      ))}
      <Note>The page adds the five years.</Note>
    </div>
  );
}

/** The people closest to them, as old as they'll be. */
const olderThen = (b: Book): string[] => list<{ name?: string; age?: string }>(b, "c4.date.people").filter((p) => p?.name?.trim() && Number(p.age)).map((p) => `${p.name!.trim()}, ${Number(p.age) + 5}`);

function LaterSlip() {
  const { book } = useBook();
  const ages = olderThen(book);
  return (
    <>
      <Say path="c4.later" label={`What don’t you want to leave until later with ${ages.length ? "them" : "the people closest to you"}?`} lines={2} ideas={["Ask…", "Tell…", "Go to…", "See more of…"]} />
      {ages.length > 0 && <Note>In {book.year + 4}: {ages.join(" · ")}.</Note>}
    </>
  );
}

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** The whole map to choose from, a part of life to a row. Any they've chosen that aren't on it any more come last, so they can be put back. */
interface Area { name: string; tag: string; from: Choice[] }
function mapAreas(b: Book, chosen: string[], parts = [...mapRows(18), ...mapRows(19)]): Area[] {
  const areas: Area[] = parts.map((i) => ({ name: MAP[i].name, tag: MAP[i].tag, from: choices(b, i) })).filter((a) => a.from.length);
  const every = new Set(areas.flatMap((a) => a.from.flatMap((h) => [h, ...h.off])).map((h) => h.title));
  const gone = chosen.filter((t) => !every.has(t));
  return gone.length ? [...areas, { name: "Also", tag: "", from: gone.map((t) => ({ title: t, label: t, off: [] })) }] : areas;
}
const NoMap = () => <Note>These come from your map. Write a hope or two on pages 18 and 19 first.</Note>;

function MapRows({ areas, one, bare }: { bare?: boolean; areas: Area[]; one: (h: Choice, tag: string) => ReactNode }) {
  return (
    <div>
      {areas.map((a) => (
        <div key={a.name} className="pl-area">
          {!bare && <span>{a.name}</span>}
          <div role="group" aria-label={a.name}>
            {a.from.map((h) => (h.off.length ? <div key={h.title} className="pl-offs">{one(h, a.tag)}<div>{h.off.map((x) => one(x, a.tag))}</div></div> : one(h, a.tag)))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The hopes on the map for this part of life, to press the ones that have happened by then. With none there, there's nothing to show. */
function Happened({ id, note }: { id: ThenId; note: string }) {
  const { book, update } = useBook();
  const { from, most, name } = THEN.find((t) => t.id === id)!;
  const path = gotPath(id);
  const got = list<string>(book, path);
  const [was] = useState(() => new Set(got));
  if (isDry(book, path)) return got.length ? <div className="pl-line"><span className="pl-flabel">What’s happened by then</span>{got.map((t) => <div key={t} className="pl-dry">{t}</div>)}</div> : null;
  const areas = mapAreas(book, got, from.map((x) => MAP.findIndex((m) => m.id === x)));
  if (!areas.length) return null;
  const full = got.length >= most;
  const press = (title: string) => update((b) => { const now = list<string>(b, path); return set(b, path, now.includes(title) ? now.filter((t) => t !== title) : [...now, title].slice(0, most)); });
  return (
    <div className="pl-line">
      <p className="pl-slipnote" aria-live="polite">{full ? `That’s ${COUNT[most]}. Press one to take it out.` : `${areas.some((a) => a.name !== "Also") ? `${note} ` : ""}Up to ${COUNT[most]}.`}</p>
      <MapRows areas={areas} bare={areas.length === 1 && areas[0].name === name} one={(h) => {
        const on = got.includes(h.title);
        return <button key={h.title} type="button" className="pl-hope" aria-label={h.title === h.label ? undefined : h.title} aria-pressed={on} disabled={!on && full} onClick={() => press(h.title)}><i>{h.label}{on && <NameRing fresh={!was.has(h.title)} style={{ height: "calc(100% + 5px)" }} />}</i></button>;
      }} />
    </div>
  );
}

/** What they've ticked off by then, from the map or of their own. */
function ListSlip() {
  const { book, update } = useBook();
  const got = list<string>(book, gotPath("list"));
  const most = THEN.find((t) => t.id === "list")!.most;
  return (
    <>
      <div className="pl-slipfor">What have you ticked off your bucket list?</div>
      <Happened id="list" note="From your map." />
      {!isDry(book, gotPath("list")) && got.length < most && <AddOwn label="Something else you’ve done" ph="Something else…" space={TICKED} onAdd={(v) => update((b) => { const now = list<string>(b, gotPath("list")); return now.includes(v) || now.length >= most ? b : set(b, gotPath("list"), [...now, v]); })} />}
    </>
  );
}

/** The life they're picturing, a question at a time. The first about each part starts from what's happened by then, and the next goes closer in. */
function SceneSlip({ at }: { at: SceneId }) {
  const { book } = useBook();
  const path = `c4.scene.${at}`;
  const from = "On your map. Press what’s happened by then.";
  switch (at) {
    case "purpose": return <><Happened id="purpose" note={from} /><Say path={path} label={`It’s December ${book.year + 4}, and it went the way you hoped. What do you get up to do each day, and who’s it for?`} lines={3} ideas={["I’m building…", "I help…", "I look after…"]} /></>;
    case "hour": return <Say path={path} label="Closer in. What was the best hour of it this week?" told={<Told on="What you get up to do" lines={wrote(book, "c4.scene.purpose")} />} lines={2} ideas={["Showing someone…", "Finally getting…", "When…"]} />;
    case "people": return <><Happened id="people" note={from} /><Say path={path} label="How are things with the people you love?" lines={2} ideas={["Closer than…", "We…", "I’m the one who…"]} /></>;
    case "last": return <Say path={path} label="Closer in. What did you last do together?" lines={2} ideas={["Sunday…", "We went…", "Nothing much, just…"]} />;
    case "body": return <><Happened id="body" note={from} /><Say path={path} label="How are you looking after your body?" lines={2} ideas={["Most mornings…", "I stopped…", "I sleep…"]} /></>;
  }
}

/** What each part of the day is made from: what they've just said about that life. */
const DAY_FROM: Record<string, [string, SceneId][]> = {
  morning: [["How you look after your body", "body"]],
  daytime: [["What you get up to do", "purpose"], ["The best hour of it", "hour"]],
  evening: [["How things are with the people you love", "people"], ["The last thing you did together", "last"]],
};

/** One day of that life, a part at a time. */
function DaySlip({ at }: { at: string }) {
  const { book } = useBook();
  return (
    <>
      {at === "morning" && <div className="pl-slipfor">Now make one day of it. A Tuesday, with nothing special on.</div>}
      <Say path={`c4.weekday.${at}.text`} label={WEEKDAY.find((w) => w.id === at)!.q} told={DAY_FROM[at]?.map(([on, id]) => <Told key={id} on={on} lines={wrote(book, `c4.scene.${id}`)} />)} lines={3} ideas={DAY_IDEAS[at]} />
    </>
  );
}

/** Which part of that day doesn't have to wait five years. Only a press: it's ringed on the page, and comes back when they choose their three. */
function StartSlip() {
  const { book, update } = useBook();
  const start = str(book, "c4.start");
  const [was] = useState(start);
  const day = WEEKDAY.slice(0, 3).map((w) => ({ ...w, text: current(book, `c4.weekday.${w.id}.text`).trim() })).filter((w) => w.text);
  if (isDry(book, "c4.start")) return <div className="pl-line"><span className="pl-flabel">The part that could start this year</span><div className="pl-dry">{day.find((w) => w.id === start)?.label}</div></div>;
  if (!day.length) return <Note>Write some of your day first.</Note>;
  return (
    <>
      <div className="pl-slipfor">Which part of this day could start this year?</div>
      <div>
        {day.map((w) => (
          <button key={w.id} type="button" className="pl-daypart" aria-pressed={start === w.id} onClick={() => update((b) => set(b, "c4.start", str(b, "c4.start") === w.id ? "" : w.id))}>
            <span><i>{w.label}{start === w.id && <NameRing fresh={was !== start} by={7} style={{ top: -1 }} />}</i></span>
            <em>{w.text}</em>
          </button>
        ))}
      </div>
    </>
  );
}

/** A letter back from there, a piece at a time, and only about what worked out. A bad week is page 35's. */
function LetterSlip({ at }: { at?: string }) {
  const { book } = useBook();
  switch (at) {
    case "worry": return <Say path="c4.letter.worry" label="What did you never need to worry about?" told={<Told on="On page 8 you said this wore you down" lines={things(current(book, "c1.wore.what"))} />} lines={2} />;
    case "advice": return <Say path="c4.letter.advice" label="You know how well it turned out. What advice would you give yourself now?" told={<Told on="You said this could start this year" lines={[couldStart(book)].filter(Boolean)} />} lines={3} ideas={["Start…", "Don’t wait for…", "Trust…"]} />;
    default: return <Say path="c4.letter.body" label={`It’s December ${book.year + 4}, and it all worked out. What happened that you’d most want to hear?`} told={<Told on="By then, this has happened" lines={pictured(book).map((g) => g.name).slice(0, 4)} />} lines={5} ideas={["You did it…", "You finally…", "It feels…"]} />;
  }
}

const DAY_IDEAS: Record<string, string[]> = {
  morning: ["I wake up in…", "Before anyone’s up…", "Outside…"],
  daytime: ["I’m working on…", "I’m with…"],
  evening: ["At the table…", "We…"],
  night: ["That I…", "Nobody…"],
};

function WorkSlip() {
  const { book } = useBook();
  const wi = WORK_Q.where.options.indexOf(str(book, "c4.work.where"));
  const branch = WORK_Q.byWhere[wi];
  return (
    <>
      <Choose path="c4.work.heading" label={WORK_Q.heading.q} options={WORK_Q.heading.options} />
      <Choose path="c4.work.where" label={WORK_Q.where.q.replace("2031", String(book.year + 4))} options={WORK_Q.where.options} />
      {branch && <Choose path="c4.work.changed" label={branch.q} options={branch.options} multi />}
      {branch && <Choose path="c4.work.matters" label={(wi === 4 ? WORK_Q.mattersNotWorking : WORK_Q.matters).q} options={(wi === 4 ? WORK_Q.mattersNotWorking : WORK_Q.matters).options} multi max={2} />}
    </>
  );
}

// ---------- Part VI

/** The four things they value most, in the colours they have on the board, with what's chosen so far under the one it's for. */
function FourTiles({ named, ask, put }: { named: (g: Goal) => string; ask?: Goal; put: (title: string, f?: number) => void }) {
  const { book } = useBook();
  const three = goals(book);
  return (
    <div className="pl-valued" role="group" aria-label="What you value most in a good life">
      {four(book).map((t, f) => {
        if (!t) return null;
        const [bg, fg] = TILE[HUE[f]];
        const on = three.filter((g) => g.four === f);
        if (ask) return <button key={t} type="button" data-ask style={{ background: bg, color: fg }} onClick={() => put(ask.title, f)}><span>{t}</span>{on.map((g) => <i key={g.title}>{named(g)}</i>)}</button>;
        return <div key={t} style={{ background: bg, color: fg }}><span>{t}</span>{on.map((g) => <button key={g.title} type="button" aria-label={`${g.title} is for ${t}. Change that`} onClick={() => put(g.title)}><i>{named(g)}</i></button>)}</div>;
      })}
    </div>
  );
}

/**
 * One of their three, chosen from the life they pictured, with the rest of the map behind a press. They're asked for one at a
 * time, so the first is the one that matters most, and choosing goes straight on to what it means by December. Opened on one
 * they've chosen already, it's for changing it: another takes its place, and one of the other two swaps with it.
 */
function PickSlip({ i: at }: { i: number }) {
  const { book, update, turnTo } = useBook();
  const [more, setMore] = useState(false);
  const [picked, setPicked] = useState(false);
  const three = goals(book);
  const [was] = useState(() => new Set(three.map((g) => g.title)));
  if (isDry(book, "c6.three")) return <div className="pl-line"><span className="pl-flabel">Your three</span>{three.map((g) => <div key={g.title} className="pl-dry">{g.title}</div>)}</div>;
  const map = mapAreas(book, three.map((g) => g.title));
  if (!map.length) return <NoMap />;
  const i = Math.min(at, three.length);
  const here = picked ? undefined : three[i];
  const every = map.flatMap((a) => a.from.flatMap((h) => [h, ...h.off]));
  const got = pictured(book).filter((g) => every.some((h) => h.title === g.title));
  const isGot = (h: Choice) => got.some((g) => g.title === h.title);
  const areas = map.map((a) => ({ ...a, from: a.from.flatMap((h) => { const off = h.off.filter((o) => !isGot(o)); return isGot(h) ? off.map((o) => ({ ...o, label: o.title })) : [{ ...h, off }]; }) })).filter((a) => a.from.length);
  // A handful is the point, but one or two isn't a choice.
  const whole = more || got.length < 3 || (!!here && !got.some((g) => g.title === here.title));
  const valued = four(book).some(Boolean);
  const unsaid = valued ? three.find((g) => g.four == null) : undefined;
  const named = (g: Goal) => every.find((h) => h.title === g.title)?.label ?? g.title;
  const on = () => turnTo?.(`dec.${i}`);
  const press = (g: Goal, n: number) => {
    if (n === i) return on();
    setPicked(true);
    update((b) => { const next = [...goals(b)]; if (n >= 0) next[n] = next[i]; next[i] = g; return chooseThree(b, next); });
    if (!valued || g.four != null) on();
  };
  const put = (title: string, f?: number) => {
    update((b) => chooseThree(b, goals(b).map((g) => (g.title === title ? { ...g, four: f } : g))));
    if (f != null && three[i]?.title === title) on();
  };
  const takeOut = () => { update((b) => chooseThree(b, goals(b).filter((_, j) => j !== i))); turnTo?.(three.length > 1 ? `pick.${three.length - 1}` : "three"); };
  const one = (h: Choice, tag: string) => {
    const n = three.findIndex((g) => g.title === h.title);
    return <button key={h.title} type="button" className="pl-hope" aria-label={h.title === h.label ? undefined : h.title} aria-pressed={n >= 0} disabled={!here && n >= 0} onClick={() => press(three[n] ?? { title: h.title, tag, four: isFor(book, tag) }, n)}><i>{h.label}{n >= 0 && <NameRing fresh={!was.has(h.title)} style={{ height: "calc(100% + 5px)" }} />}</i>{n >= 0 && <b>{n + 1}</b>}</button>;
  };
  const five = wrote(book, "c4.sentence");
  const start = couldStart(book);
  return (
    <>
      <div className="pl-slipfor">{here ? "Which one instead?" : [`What has to happen in ${book.year}?`, "What else has to happen?", "And the third?"][i] ?? "That’s your three."}</div>
      {/* It stays in sight over the list, so what they value is there while they choose, and so is the question about the one they've pressed. */}
      {valued && (
        <div className="pl-weigh">
          <span className="pl-flabel">What you value most in a good life</span>
          <FourTiles named={named} ask={unsaid} put={put} />
          <div aria-live="polite">{unsaid && <p className="pl-slipnote">Which of these is “{named(unsaid)}” for? <button type="button" className="pl-link" onClick={() => put(unsaid.title, -1)}>None of them</button></p>}</div>
        </div>
      )}
      {!three.length && start ? <Told on="On page 21 you said this could start this year" lines={[start]} /> : !valued && !got.length && (three.length || !five.length ? <Told on="On page 15 you said you’d do this differently" lines={wrote(book, "c2.known.how")} /> : <Told on="In five years, you said you want to be" lines={five} />)}
      {got.length > 0 && (
        <div className="pl-hand" role="group" aria-label={`In your life in ${book.year + 4}`}>
          <span className="pl-flabel">In your life in {book.year + 4}</span>
          {got.map((g) => one({ title: g.title, label: g.name, off: [] }, MAP[g.i]?.tag ?? ""))}
        </div>
      )}
      {whole && <MapRows areas={areas} one={one} />}
      <div className="pl-ways">
        {!whole && areas.length > 0 && <button type="button" className="pl-link" onClick={() => setMore(true)}>Something else from my map</button>}
        {!here && !picked && i > 0 && <button type="button" className="pl-link" onClick={() => turnTo?.("leave.0")}>{i > 1 ? "Two is enough" : "One is enough"}</button>}
        {here && <button type="button" className="pl-link" onClick={takeOut}>Take it out</button>}
      </div>
    </>
  );
}

/** What one of their three means by the end of this year. The map is full of five-year hopes, so this is what makes it a year's. It finishes "This year I will", heads the goal on page 30, so it has to say what it is. */
function DecSlip({ i }: { i: number }) {
  const { book, turnTo } = useBook();
  const path = stopPath(i, "dec");
  const dry = isDry(book, path);
  const out = i === 2 && !dry ? leftOut(book) : [];
  return (
    <NeedsGoal i={i}>
      <Say path={path} label="This year I will…" lines={2} ideas={["Run…", "Finish…", "Save…"]} told={!dry && <Note>Something you could tick off on 31 December, in words that make sense by themselves.</Note>} />
      {out.length > 1 && <Note>Your three leave out {out.slice(0, -1).join(", ")} and {out.at(-1)}. Are you happy with that?</Note>}
      {!dry && <div className="pl-ways"><button type="button" className="pl-link" onClick={() => turnTo?.(i ? `pick.${i}` : "three")}>Choose another</button></div>}
    </NeedsGoal>
  );
}

/** One of their three: what they've already got to help them, and the month it starts in. It's here to build them up, so it never asks whether it could wait. */
function MineSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const three = goals(book);
  const path = `c6.plan.${i}.start`;
  const start = str(book, path);
  const dry = isDry(book, path);
  // Something they did last year, so they answer remembering what they can do. Only if it goes with this one.
  const did = proudFor(book, i);
  // What each month already holds: their dates, then any of the other two that start in it.
  const inIt = MONTH_NAMES.map((m, n) => [
    ...heldIn(book, n).map((d) => ({ t: dateTitle(d), mine: false })),
    ...three.flatMap((g, j) => (j !== i && str(book, `c6.plan.${j}.start`) === m ? [{ t: `${g.title.split(": ").at(-1)} starts`, mine: true }] : [])),
  ]);
  return (
    <NeedsGoal i={i}>
      <Say path={`c6.plan.${i}.why`} label="What have you already got to help you?" lines={2} told={did && <Told on="On page 7 you were proud of this" lines={[did]} />} ideas={["I’ve already…", "I know how to…", "This time I’ve got…"]} />
      <div className="pl-line">
        <span className="pl-flabel">When does it start?</span>
        {dry ? <div className="pl-dry">{start}</div> : (
          <div className="pl-year" role="group" aria-label="The month it starts in">
            {MONTH_NAMES.map((m, n) => {
              const all = [...inIt[n].filter((x) => x.mine), ...inIt[n].filter((x) => !x.mine)], show = all.length > 2 ? all.slice(0, 1) : all;
              return (
                <button key={m} type="button" aria-pressed={start === m} aria-label={[m, ...all.map((x) => x.t)].join(", ")} onClick={() => update((b) => set(b, path, start === m ? "" : m))}>
                  <span>{m}</span>
                  {show.map((x, k) => <i key={k} data-mine={x.mine || undefined}>{x.t}</i>)}
                  {all.length > show.length && <i>and {all.length - show.length} more</i>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </NeedsGoal>
  );
}

/** Something to leave behind. It gave them something, so what replaces it has to give them that too. */
function LeaveSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const dropped = useRef<Record<string, Leaving>>({}); // what was written about one they swap for another, while the slip's open
  const box = useRef<HTMLDivElement>(null);
  const all = leaving(book);
  const one = all[i];
  const three = goals(book);
  const last = book.year - 1;
  if (isDry(book, "c6.leave") && !one?.t) return <Note>Nothing else was left in {last}.</Note>;
  const says = (l?: Leaving) => (l?.when ? habitSays({ when: l.when, does: l.t }) : l?.t ?? "");
  const other = all[1 - i]?.t;
  // What they noticed on page 13 is offered first, and never chosen for them.
  const h = i ? undefined : habit(book);
  const habits = [...new Set([...(h ? [habitSays(h)] : []), ...(one?.when ? [says(one)] : [])])];
  const worse = littleWorse(book).map((l) => l.t).filter((t) => t !== other);
  const put = (patch: Partial<Leaving>) => update((b) => putRow(b, "c6.leave", Math.max(2, list(b, "c6.leave").length), i, patch)); // an older book can hold a third: it isn't shown, but it's kept
  const choose = (t: string, when = "") => {
    if (one?.t) dropped.current[says(one)] = one;
    const was = dropped.current[says({ t, when })];
    put({ t, when, gave: was?.gave ?? "", instead: was?.instead ?? "" });
    if (t && window.matchMedia("(pointer: fine)").matches) requestAnimationFrame(() => box.current?.querySelector("textarea")?.focus({ preventScroll: true }));
  };
  const p = `c6.leave.${i}`;
  return (
    <>
      <div className="pl-line">
        <div className="pl-slipfor">{isDry(book, p) ? says(one) : i ? "The other thing you’re leaving" : `Which habit are you leaving in ${last}${three.length ? ", to make room" : ""}${three.length > 1 ? " for these" : three.length ? " for this" : ""}?`}</div>
        {!isDry(book, p) && (
          <>
            {!i && three.length > 0 && <Numbered lines={three.map((g, j) => { const m = str(book, `c6.plan.${j}.start`); return m ? `${g.title}, from ${m}` : g.title; })} />}
            {!i && <Told on={`${last} taught you`} lines={["1", "2"].map((n) => current(book, `c1.taught.${n}`).trim()).filter(Boolean).slice(0, 1)} />}
            {habits.length > 0 && <><Note>On page 13 you noticed this.</Note><Chips label="What you noticed" options={habits} value={one?.when ? says(one) : ""} onChange={(v) => { const mine = h && v === habitSays(h) ? { t: h.does, when: h.when } : dropped.current[v as string]; choose(mine?.t ?? "", mine?.when); }} /></>}
            {!i && worse.length > 0 && <Note>On page 8 you said {worse.length > 1 ? "these" : "this"} wore you down.</Note>}
            {(worse.length > 0 || (one?.t && !one.when)) && <Chips label={`What stays in ${last}`} options={[...new Set([...worse, ...(one?.t && !one.when ? [one.t] : [])])]} value={one?.when ? "" : one?.t ?? ""} onChange={(v) => choose(v as string)} />}
            {!one?.t && <AddOwn label="Something else to leave" ph={worse.length ? "Something else" : "e.g. scrolling in bed"} space={LEAVE} onAdd={choose} />}
          </>
        )}
      </div>
      {one?.t && (
        <div ref={box} key={says(one)} style={{ display: "contents" }}>
          <Line path={`${p}.gave`} label="Why did you keep doing it?" value={one.gave ?? ""} ideas={["For a rest from…", "To feel…", "So I didn’t have to…"]} onChange={(v) => put({ gave: v })} />
          <Line path={`${p}.instead`} label="So instead, you’ll…" value={one.instead ?? ""} onChange={(v) => put({ instead: v })} />
          {!isDry(book, p) && <Note>Something that gives you the same, and costs you less.</Note>}
        </div>
      )}
    </>
  );
}

/** How they'll help themselves do the other thing. Something small and a day this week, so it's begun before the book is finished. */
function BeginSlip() {
  const { book, update } = useBook();
  const [week] = useState(() => weekAhead());
  const { day } = firstTime(book);
  const one = leaving(book)[0];
  if (!one?.t) return <Note>This is here once you’ve chosen what you’re leaving.</Note>;
  const name = (d: string) => (d === week[0] ? "Today" : d === week[1] ? "Tomorrow" : week.includes(d) ? shortDay(d).split(" ").slice(0, 2).join(" ") : shortDay(d));
  const days = [...(day && !week.includes(day) ? [day] : []), ...week];
  const dry = isDry(book, "c6.first.day");
  return (
    <>
      <Told on="Instead, you’ll" lines={[one.instead?.trim() ?? ""].filter(Boolean)} />
      <Say main path="c6.first.what" label="How will you help yourself do this?" lines={2} ideas={["Put…", "Set…", "Ask…", "Tell…"]} />
      {!dry && <Note>Make it easier to do, or harder to slip back.</Note>}
      <div className="pl-line">
        <span className="pl-flabel">When will you do that?</span>
        {dry ? <div className="pl-dry">{day ? shortDay(day) : "You didn’t choose a day."}</div>
          : <Chips label="The day" options={days.map(name)} value={day ? name(day) : ""} onChange={(v) => update((b) => set(b, "c6.first.day", days.find((d) => name(d) === v) ?? ""))} />}
      </div>
    </>
  );
}

/** How it went. It's the one line that stays open once the book is sealed, so it can wait until it's happened. */
function WentSlip() {
  const { book } = useBook();
  const { what } = firstTime(book);
  return (
    <>
      <Told on="To help yourself, you wrote" lines={what ? [what] : []} />
      <Say path="c6.first.how" label="How did it go?" lines={2} ideas={["It felt…", "I found out…", "Next time…"]} />
      <Note>You can write this once it’s happened, even after the book is sealed.</Note>
    </>
  );
}

/** Something about each of their three, numbered as on page 30. */
const Numbered = ({ lines }: { lines: string[] }) => <ol className="pl-numbered">{lines.map((x, j) => <li key={j}><b>{j + 1}</b><span>{x}</span></li>)}</ol>;

/** Some places are about one of their three. */
function NeedsGoal({ i, named = true, children }: { i: number; named?: boolean; children: ReactNode }) {
  const { book } = useBook();
  const g = goals(book)[i];
  if (!g) return <Note>{i && goals(book).length ? "This is here if you choose another. Fewer than three is fine." : "This is for one of your three. Choose them on page 30 first."}</Note>;
  return <>{named && <div className="pl-slipfor">{g.title}</div>}{children}</>;
}

/** What they've already said about this one, over the question it leads to. It's in plain type with a line under it, so only what they're writing now looks written. */
function SoFar({ i, children }: { i: number; children?: ReactNode }) {
  const { book } = useBook();
  const goal = wrote(book, stopPath(i, "dec"));
  return (
    <div className="pl-recap">
      {goal.length ? <Told on={saidAsDone(goal[0]) ? "By December" : "This year you will"} lines={goal} /> : <div className="pl-slipfor">{goals(book)[i]?.title}</div>}
      {children}
    </div>
  );
}

/** One step on the way to a goal. Each is asked for as a simpler version of the one before it. */
function StopSlip({ i, s }: { i: number; s: Exclude<Stop, "dec"> }) {
  const { book } = useBook();
  const [spring, autumn] = seasonMonths(book.year);
  const said = (x: Stop) => wrote(book, stopPath(i, x));
  const m = startsIn(book, i);
  const dry = isDry(book, stopPath(i, s));
  const before = {
    // An unfinished book might still have a line from when this asked about September and March.
    way: <><Told on="What you’ve already got to help you" lines={wrote(book, `c6.plan.${i}.why`)} />{!dry && <><Told on={`By ${autumn}, you said`} lines={said("s1")} /><Told on={`By ${spring}, you said`} lines={said("s0")} /></>}</>,
    week: <Told on="To get there, you’ll" lines={said("way")} />,
    first: <Told on="Most weeks, you’ll" lines={said("week")} />,
    s1: null,
    s0: null,
  }[s];
  const say = {
    way: { label: "What would get you there?", lines: 2, ideas: ["Follow…", "Practise…", "Sign up for…"] },
    week: { label: `${said("way").length ? "Make that simpler. " : ""}What would you do most weeks?`, lines: 2, ideas: ["Before work…", "After dinner…", "On the way home…"] },
    first: { label: "What’s one step that brings it a bit closer?", ideas: ["Ask…", "Book…", "Write down…"], told: !dry && <Note>{m < 0 ? "Something that takes less than an hour." : `In ${MONTH_NAMES[m]}, and in under an hour.`}</Note> },
    s1: { label: `By ${autumn}`, lines: 2 },
    s0: { label: `By ${spring}`, lines: 2 },
  }[s];
  return <NeedsGoal i={i} named={false}><SoFar i={i}>{before}</SoFar><Say key={s} path={stopPath(i, s)} {...say} /></NeedsGoal>;
}

const LONG_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** The days one of their three is on. What it takes most weeks came from its path, so it's only asked here if it wasn't said there, or to change it. */
function DaysSlip({ i }: { i: number }) {
  const { book } = useBook();
  const p = (k: string, j = i) => `c7.plan.${j}.${k}`;
  const week = stopPath(i, "week");
  const dry = isDry(book, week);
  const [asks, setAsks] = useState(() => !wrote(book, week).length);
  const mine = list<string>(book, p("days"));
  const also = goals(book).flatMap((g, j) => (j === i ? [] : list<string>(book, p("days", j)).filter((d) => mine.includes(d)).map((d) => `${LONG_DAYS[DAYS.indexOf(d)]} already has “${wrote(book, stopPath(j, "week"))[0] ?? g.title}”.`)));
  return (
    <NeedsGoal i={i} named={false}>
      <SoFar i={i}>{!asks && !dry && <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}><Told on="Most weeks, you’ll" lines={wrote(book, week)} /><button type="button" className="pl-link" style={{ flex: "none" }} onClick={() => setAsks(true)}>Change it</button></div>}</SoFar>
      {(asks || dry) && <Say path={week} label="What would you do most weeks?" ideas={["Before work…", "After dinner…", "On the way home…"]} />}
      <Choose path={p("days")} label="Which days suit it best?" options={DAYS} multi />
      {!isDry(book, p("days")) && <p className="pl-slipnote" aria-live="polite" style={{ minHeight: "1.5em" }}>{also[0]}</p>}
    </NeedsGoal>
  );
}

/** The week is this year's; the Tuesday was five years on. What's in both is where they've already begun. */
/** Pieces to press, in their own words from another page. */
function Pieces({ label, all, on, was, press }: { label: string; all: string[]; on: string; was: string; press: (x: string) => void }) {
  return all.length > 0 && (
    <div className="pl-hand pl-pieces" role="group" aria-label={label}>
      <span className="pl-flabel">{label}</span>
      {all.map((x) => <button key={x} type="button" className="pl-hope" aria-pressed={on === x} onClick={() => press(x)}><i>{x}{on === x && <NameRing fresh={was !== x} style={{ height: "calc(100% + 5px)" }} />}</i></button>)}
    </div>
  );
}

/** A piece of that Tuesday to have in the week already, which is the point of having pictured it. */
function TuesSlip() {
  const { book, update } = useBook();
  const text = str(book, "c7.tues");
  const { start, rest } = ofThatDay(book);
  const all = [...start, ...rest];
  const [was] = useState(text);
  const [bit, setBit] = useState(() => all.find((x) => x === text) ?? "");
  const [own, setOwn] = useState(!all.length || (!!text && !bit));
  const changed = useRef<Record<string, string>>({}); // one they reworded, if they come back to it
  const dry = isDry(book, "c7.tues");
  const press = (x: string) => {
    changed.current[bit] = text;
    const next = bit === x ? "" : x;
    setBit(next);
    update((b) => set(b, "c7.tues", next ? changed.current[next] || clip(next, WEEK) : ""));
  };
  return (
    <>
      <div className="pl-slipfor">What from your perfect normal day could you have already?</div>
      {!dry && <Pieces label="You said this could start this year" all={start} on={bit} was={was} press={press} />}
      {!dry && <Pieces label={start.length ? "The rest of that day" : "You wrote"} all={rest} on={bit} was={was} press={press} />}
      {(dry || text || own) && <Say path="c7.tues" label={all.length ? "In this week, that’s" : "One small thing from it"} />}
      {(dry || text) && <Choose path="c7.tuesDays" label="On which days?" options={DAYS} multi />}
      {!dry && !text && !own && <button type="button" className="pl-link" onClick={() => setOwn(true)}>Something else from it</button>}
    </>
  );
}

/** Something they've already said about themselves, to read on a bad week. */
function SaidSlip() {
  const { book, update } = useBook();
  const said = str(book, "c7.said");
  const [was] = useState(said);
  if (isDry(book, "c7.said")) return <Say path="c7.said" label="You already know this about yourself" lines={2} />;
  const all = aboutMe(book);
  const put = (x: string) => update((b) => set(b, "c7.said", str(b, "c7.said") === x ? "" : x));
  if (!all.length) return <Say path="c7.said" label="What do you already know about yourself, that you’ll need to hear that week?" lines={2} ideas={["I can…", "I keep going", "I’ve been through…"]} />;
  return (
    <>
      <div className="pl-slipfor">{all.length > 1 ? "Which of these will you need to hear that week?" : "Will you need to hear this that week?"}</div>
      <Pieces label={`On page 7, from what you did in ${pastYear(book)}`} all={[...all, ...(said && !all.includes(said) ? [said] : [])]} on={said} was={was} press={put} />
      <AddOwn label="Something else you know about yourself" ph="Something else" space={spaceFor("c7.said")} onAdd={put} />
    </>
  );
}


/** The least they'd do for one of them, decided on a good day. */
function LeastSlip({ i }: { i: number }) {
  const { book } = useBook();
  return (
    <NeedsGoal i={i} named={false}>
      <SoFar i={i}><Told on="Most weeks, you’ll" lines={wrote(book, stopPath(i, "week"))} />{!i && <Told on="Your future self’s advice" lines={wrote(book, "c4.letter.advice")} />}</SoFar>
      <Say path={`c7.plan.${i}.least`} label="On a bad week, what’s the minimum you’ll do?" ideas={["Just…", "Ten minutes of…", "Only…"]} />
    </NeedsGoal>
  );
}

// ---------- Part V

/** The four things they value most in a good life. Each has a quarter of the board, over the page. */
function FourSlip() {
  const { book, update } = useBook();
  const mine = four(book).filter(Boolean);
  const [was] = useState(() => new Set(mine));
  const q = "What are the four things you value most in a good life?";
  if (isDry(book, "c5.four")) return <div className="pl-line"><span className="pl-flabel">{q}</span>{mine.map((t) => <div key={t} className="pl-dry">{t}</div>)}</div>;
  const full = mine.length > 3;
  return (
    <>
      <div className="pl-line">
        <div className="pl-slipfor" style={{ textWrap: "balance" }}>{q}</div>
        <Note>The things that would make it good, whatever else happened. Each one gets a part of your board.</Note>
      </div>
      <div className="pl-area"><div role="group" aria-label={q}>
        {[...new Set([...goodLife(book), ...mine])].map((t) => {
          const on = mine.includes(t);
          return <button key={t} type="button" className="pl-hope" aria-pressed={on} disabled={!on && full} onClick={() => update((b) => (four(b).includes(t) ? unname(b, t) : name(b, t)))}><i>{t}{on && <NameRing fresh={!was.has(t)} style={{ height: "calc(100% + 5px)" }} />}</i></button>;
        })}
      </div></div>
      {!full && <AddOwn key={mine.length} label="Something else" ph="Something else…" room={fourLeft} onAdd={(v) => update((b) => name(b, v))} />}
    </>
  );
}

// ---------- Part VI

/** How the person they've named will know, and what to do about it. An older book can have a sign and nobody to see it. */
function SignSlip() {
  const { book } = useBook();
  const who = wrote(book, "c7.corner.name");
  const someone = who.length > 0 || list<string>(book, "c7.corner.asks").length > 0;
  const kept = isDry(book, "c7.sign") ? [] : wrote(book, "c2.moreKept");
  return (
    <>
      {(who.length > 0 || kept.length > 0) && <div className="pl-recap"><Told on="Holding you accountable" lines={who} /><Told on="On page 12, this kept you from more of what you value" lines={kept} /></div>}
      <Say path="c7.sign" label={`How will ${someone ? "they" : "you"} know it’s a bad week?`} ideas={["I stop…", "I start…", "I tell people…"]} />
      {someone && <Choose path="c7.corner.asks" label="What should they do then?" options={ASKS} multi />}
    </>
  );
}

type Days = { first: number; last: number };

/** What their own days can be. The word goes by the day until they write a better one. */
const MARKS: [Mark, string][] = [["plane", "Trip"], ["rings", "Wedding"], ["heart", "Anniversary"], ["glass", "Party"], ["pen", "Exams"], ["flag", "Other"]];
const dayOf = (year: number, month: number, day: number) => `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const byHand = () => window.matchMedia("(pointer: fine)").matches;

/** The year along a row, to choose a month from. The ones with something of theirs in have a dot. */
function MonthStrip({ at, has = [], label, onPick }: { at?: number; has?: number[]; label: string; onPick: (m: number) => void }) {
  return (
    <div className="pl-strip" role="group" aria-label={label}>
      {MONTH_SHORT.map((m, i) => <button key={m} type="button" aria-label={MONTH_NAMES[i]} aria-pressed={i === at} data-has={has.includes(i) || undefined} onClick={() => onPick(i)}>{m}</button>)}
    </div>
  );
}

/** A month to press the days of. The arrow keys move over it. */
function DayGrid({ month, on, taken = [], label, onPress }: { month: number; on?: Days; taken?: Days[]; label: string; onPress: (d: number, byPointer: boolean) => void }) {
  const { book } = useBook();
  const grid = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(on?.first ?? 1);
  const n = daysIn(book.year, month);
  const key = Math.min(at, n);
  const off = printed(book)[month] ?? [];
  const move = (e: ReactKeyboardEvent) => {
    const to = key + (({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key] ?? 0);
    if (to === key || to < 1 || to > n) return;
    e.preventDefault();
    setAt(to);
    grid.current?.querySelector<HTMLElement>(`[data-day="${to}"]`)?.focus();
  };
  return (
    <div ref={grid} className="pl-days" role="group" aria-label={label} onKeyDown={move}>
      {LETTERS.map((x, j) => <span key={j} aria-hidden="true">{x}</span>)}
      {Array.from({ length: n }, (_, j) => {
        const d = j + 1;
        const chosen = !!on && d >= on.first && d <= on.last;
        const has = taken.some((s) => d >= s.first && d <= s.last);
        const day = off.find((p) => p.day === d);
        return (
          <button
            key={d} type="button" data-day={d} style={j ? undefined : { gridColumnStart: lead(book.year, month) + 1 }} tabIndex={d === key ? 0 : -1}
            aria-pressed={chosen} aria-label={`${d} ${MONTH_NAMES[month]}${day ? `, ${day.name}` : ""}${has ? ", taken" : ""}`}
            data-on={!chosen ? undefined : d === on!.first || d === on!.last ? "end" : "in"} data-off={day ? true : undefined} data-taken={has || undefined}
            onClick={(e) => { setAt(d); onPress(d, e.detail > 0); }}
          ><b>{d}</b></button>
        );
      })}
    </div>
  );
}

const span = (d: Held): Days => ({ first: Number(d.date.slice(8)), last: Number((d.to ?? d.date).slice(8)) });
const monthOf = (d: Held) => Number(d.date.slice(5, 7)) - 1;
const inYear = (b: Book) => (d: Held) => d.date.startsWith(`${b.year}-`);

/**
 * The birthdays they want to remember, one after another: who, the month, and then the day, which puts a cake on it. The
 * page turns to each as it lands, and the slip is on the page opposite, ready for the next.
 */
function BornSlip() {
  const { book, update, turnTo } = useBook();
  const [typed, setTyped] = useState("");
  // One they've gone back to, by its place among all their dates.
  const [cur, setCur] = useState<number>();
  const [month, setMonth] = useState<number>();
  const ink = useRef<HTMLInputElement>(null);
  const when = useRef<HTMLDivElement>(null);
  const all = held(book);
  const born = all.map((d, at) => ({ d, at })).filter(({ d }) => markOf(d) === "cake" && inYear(book)(d)).sort((x, y) => x.d.date.localeCompare(y.d.date));
  const one = cur === undefined ? undefined : all[cur];
  const who = one ? onDay(one) : typed;
  const short = (d: Held) => `${span(d).first} ${MONTH_SHORT[monthOf(d)]}`;
  useEffect(() => { if (byHand()) ink.current?.focus({ preventScroll: true }); }, []);
  if (isDry(book, "c6.dates")) return (
    <div className="pl-line">
      <div className="pl-slipfor">Birthdays to remember</div>
      {born.map(({ d, at }) => <div key={at} className="pl-dry">{onDay(d)}, {short(d)}</div>)}
      {!born.length && <Note>No birthdays were written.</Note>}
    </div>
  );
  const put = (d?: Held) => update((b) => set(b, "c6.dates", cur === undefined ? [...held(b), d!] : d ? Object.assign([...held(b)], { [cur]: d }) : held(b).filter((_, j) => j !== cur)));
  const clear = () => { setTyped(""); setCur(undefined); setMonth(undefined); if (byHand()) ink.current?.focus({ preventScroll: true }); };
  const name = (v: string) => (one ? put({ date: one.date, label: v, mark: "cake" }) : setTyped(v));
  const land = (d: number) => { put({ date: dayOf(book.year, month!, d), label: who.trim(), mark: "cake" }); clear(); turnTo?.(`born.${month}`); };
  const there = new Set(born.map(({ d }) => onDay(d).toLowerCase()));
  const people = peopleNamed(book).filter((p) => !there.has(p.toLowerCase())).slice(0, 8);
  const room = left(who, DAY);
  const show = () => requestAnimationFrame(() => when.current?.scrollIntoView({ block: "nearest" }));
  return (
    <>
      <div className="pl-line">
        <div className="pl-slipfor">Whose birthdays do you want to remember?</div>
        {born.some(({ at }) => at !== cur) && (
          <div className="pl-borns">{born.filter(({ at }) => at !== cur).map(({ d, at }) => <button key={at} type="button" aria-label={`Change ${dateTitle(d)}, ${short(d)}`} onClick={() => { setCur(at); setMonth(monthOf(d)); }}>{onDay(d)}, {short(d)}</button>)}</div>
        )}
      </div>
      <div className="pl-line">
        <div className="pl-heldink">
          <input ref={ink} className="pl-ink" aria-label="Whose birthday" placeholder="Someone’s name" value={who} enterKeyHint="next" autoComplete="off" onChange={(e) => name(keepTo(e.target, who, (t) => left(t, DAY)))} onKeyDown={(e) => { if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && who.trim()) { e.preventDefault(); when.current?.querySelector<HTMLElement>("button")?.focus(); } }} />
          {one && <button type="button" className="pl-link" onClick={() => { put(); clear(); }}>Take out</button>}
        </div>
        {room < 7 && <Left n={room} />}
        {!who && people.length > 0 && <><span className="pl-flabel" style={{ marginTop: 6 }}>You’ve written about</span><div className="pl-chips">{people.map((p) => <button key={p} type="button" className="pl-chip" onClick={() => { name(p); show(); }}>{p}</button>)}</div></>}
      </div>
      {(who.trim() || one) && (
        <div ref={when} className="pl-line" style={{ scrollMarginBottom: 76 }}>
          <span className="pl-flabel">When is it?</span>
          <MonthStrip label="The month it’s in" at={month} onPick={(m) => { setMonth(m); show(); }} />
          {month !== undefined && who.trim() && <DayGrid key={month} month={month} label={`The day in ${MONTH_NAMES[month]}`} on={one && monthOf(one) === month ? span(one) : undefined} onPress={land} />}
        </div>
      )}
    </>
  );
}

/**
 * What else is fixed. Pressing a day marks it on the page at once, and pressing another before anything's written makes it the
 * first and last. Then what's on, and which drawing it gets. The printed days nobody has off can be taken out here too.
 */
function HeldSlip({ i }: { i: number }) {
  const { book, update, turnTo } = useBook();
  const month = MONTH_NAMES[i];
  const all = held(book);
  const mine = heldIn(book, i, all);
  // The one they're on, by its place among all their dates.
  const [cur, setCur] = useState<number>();
  const [gone, setGone] = useState<Printed>();
  const ink = useRef<HTMLInputElement>(null);
  const days = useRef<HTMLDivElement>(null);
  const naming = useRef<HTMLDivElement>(null);
  const where = countryOf(book);
  const one = cur === undefined ? undefined : all[cur];
  const put = (at: number, d?: Held) => update((b) => set(b, "c6.dates", d ? Object.assign([...held(b)], { [at]: d }) : held(b).filter((_, j) => j !== at)));
  const between = (d: Held, x: number): Held => { const s = span(d).first; return { ...d, date: dayOf(book.year, i, Math.min(s, x)), ...(s !== x && { to: dayOf(book.year, i, Math.max(s, x)) }) }; };
  // Still only a day, with nothing of their own by it: the next press can be the last day of it.
  const open = one && !one.to && (!one.label.trim() || (one.mark === "plane" && one.label === "Trip"));

  const press = (d: number, byPointer: boolean) => {
    setGone(undefined);
    if (open && one.date === dayOf(book.year, i, d)) { put(cur!); setCur(undefined); return; }
    if (open) put(cur!, between(one, d));
    else { put(all.length, { date: dayOf(book.year, i, d), label: "" }); setCur(all.length); }
    // Straight on to what it is. Not on a phone, where the keyboard would cover the days, or from the keys, which are still choosing.
    if (byPointer) requestAnimationFrame(() => { if (byHand()) ink.current?.focus({ preventScroll: true }); else naming.current?.scrollIntoView({ block: "nearest" }); });
  };
  const waits = waiting(book);
  const say = (label: string) => { const { later, ...rest } = one!; put(cur!, { ...rest, label, ...(later && label.trim() && { later }) }); };
  const mark = (m: Mark, word: string) => {
    const own = one!.label.trim() && !MARKS.some(([, w]) => w === one!.label);
    put(cur!, { ...one!, mark: m, label: own ? one!.label : m === "flag" ? "" : word });
    if (byHand()) requestAnimationFrame(() => { ink.current?.focus({ preventScroll: true }); ink.current?.select(); });
  };
  // That one's done: the pen's back on the days.
  const back = () => { setCur(undefined); requestAnimationFrame(() => days.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true })); };
  const out = (at: number) => { put(at); back(); };
  const said = (d: Held) => { const { first, last } = span(d); return last > first ? `${first} to ${last} ${month}` : `${WEEKDAYS[new Date(book.year, i, first).getDay()]} ${first} ${month}`; };

  if (isDry(book, "c6.dates")) return (
    <div className="pl-line">
      <div className="pl-slipfor">{month}</div>
      {mine.map((d, j) => <div key={j} className="pl-dry">{heldDays(d)} {dateTitle(d)}</div>)}
      {!mine.length && <Note>Nothing of yours was marked in {month}.</Note>}
    </div>
  );
  const around = (printed(book)[i] ?? []).filter((p) => p.id);
  const drop = (p: Printed, to: boolean) => { update((b) => set(b, "c6.off", to ? [...list<string>(b, "c6.off"), p.id!] : list<string>(b, "c6.off").filter((x) => x !== p.id))); setGone(to ? p : undefined); };
  const room = one ? left(one.label, DAY) : 99;
  return (
    <>
      <div className="pl-line">
        <div className="pl-slipfor">What else is already fixed?</div>
        <MonthStrip label="Month" at={i} has={all.filter(inYear(book)).map(monthOf)} onPick={(m) => turnTo?.(`held.${m}`)} />
      </div>
      {!one && (mine.length > 0 || around.length > 0 || gone) && (
        <div className="pl-line" style={{ gap: 0 }}>
          {mine.map((d) => {
            const at = all.indexOf(d);
            return (
              <div key={at} className="pl-held-one">
                <button type="button" aria-label={`Change ${said(d)}${d.label ? `, ${dateTitle(d)}` : ""}`} onClick={() => { if (markOf(d) === "cake") { turnTo?.(`born.${i}`); return; } setGone(undefined); setCur(at); requestAnimationFrame(() => ink.current?.focus({ preventScroll: true })); }}><i>{heldDays(d)}</i>{dateTitle(d) || <span>Nothing written yet</span>}</button>
                <button type="button" className="pl-link" aria-label={`Take out ${said(d)}${d.label ? `, ${dateTitle(d)}` : ""}`} onClick={() => out(at)}>Take out</button>
              </div>
            );
          })}
          {around.map((p) => <div key={p.id} className="pl-held-one" data-printed><span><i>{p.day}</i>{p.name}</span><button type="button" className="pl-link" aria-label={`Take out ${p.name}`} onClick={() => drop(p, true)}>Take out</button></div>)}
          {gone && <div className="pl-held-one" data-printed role="status"><span>{gone.name} is taken out.</span><button type="button" className="pl-link" onClick={() => drop(gone, false)}>Put it back</button></div>}
        </div>
      )}
      <div ref={days} className="pl-line">
        <span className="pl-flabel">Press a day in {month}, or the first and last.</span>
        <DayGrid month={i} label={`The days in ${month}`} on={one && span(one)} taken={mine.filter((d) => d !== one).map(span)} onPress={press} />
      </div>
      {one ? (
        <div ref={naming} className="pl-line" style={{ scrollMarginBottom: 76 }}>
          <label className="pl-flabel" htmlFor="held-ink">What’s on, {said(one)}?</label>
          <div className="pl-heldink">
            <input ref={ink} id="held-ink" className="pl-ink" value={one.label} placeholder="A word or two" enterKeyHint="done" autoComplete="off" onChange={(e) => say(keepTo(e.target, one.label, (t) => left(t, DAY)))} onKeyDown={(e) => { if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); back(); } }} />
            <button type="button" className="pl-link" onClick={() => out(cur!)}>Take out</button>
          </div>
          {room < 7 && <Left n={room} />}
          <div className="pl-chips pl-marks" role="group" aria-label="What kind of day it is" onMouseDown={(e) => e.preventDefault()}>
            {waits && !one.label.trim() && <button type="button" className="pl-chip" onClick={() => { put(cur!, { ...one, label: forDay(waits), mark: "boot", later: true }); back(); }}><MarkArt mark="boot" />{forDay(waits)}</button>}
            {MARKS.map(([m, word]) => <button key={m} type="button" className="pl-chip" aria-pressed={one.mark === m} onClick={() => mark(m, word)}><MarkArt mark={m} />{word}</button>)}
          </div>
        </div>
      ) : waits && <Told on="On page 20 you didn’t want to leave this until later" lines={[waits]} />}
      {!one && (
        <label className="pl-country">
          <span>Holidays for</span>
          <select value={where?.id ?? "none"} onChange={(e) => { const to = e.target.value; update((b) => set(b, "c6.country", to)); }}>
            {COUNTRIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            <option value="none">nowhere</option>
          </select>
        </label>
      )}
    </>
  );
}

/** The year they've worked back, as days: each first step, and the three times the book opens again. */
function YearDates() {
  const { book } = useBook();
  const all = plannerDates(book);
  const own = all.filter((d) => d.kind === "date").length;
  return (
    <div className="pl-line">
      <dl className="pl-sofar">{all.filter((d) => d.kind !== "date").map((d) => <div key={d.key}><dt>{shortDay(d.date)}</dt><dd>{d.title}</dd></div>)}</dl>
      <button type="button" className="pl-btn pl-btn--ghost pl-slipbtn" onClick={() => { download(new Blob([icsFile(book)], { type: "text/calendar" }), `arbor-${book.year}.ics`); track({ name: "planner_output", params: { output: "calendar" } }); }}>Add these to my calendar</button>
      <Note>It downloads a file to open in your calendar{own ? `, with the ${own === 1 ? "date" : `${own} dates`} from pages 26 to 29 in it too` : ""}.</Note>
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
  if (ch === "c2") return <><Say path="c2.portrait" label="Right now, I am…" lines={3} ideas={["good at…", "learning to…", "tired of…", "ready for…"]} /><Said on="You see yourself" says="like this:" lines={[...wrote(book, "c2.self.wellSays"), ...aboutMe(book)]} /><Said on="Side by side," says="you noticed" lines={noticedBefore(book) ? wrote(book, "c2.self.notice") : [habit(book)].flatMap((h) => (h ? [habitSays(h)] : []))} /><Said on={theirName(book, "Someone close to you")} says="would thank you for" lines={wrote(book, "c2.others.thank")} /><Said on={theirName(book, "They")} says="said" lines={wrote(book, "c2.others.said")} /></>;
  if (ch === "c4") return <Say path="c4.sentence" label="So in five years, you want to be…" told={<Note>Would you still say so if nobody ever knew?</Note>} lines={2} ideas={["someone who…", "living…", "free to…"]} />;
  return null;
}

const InkNote = ({ num }: { num: string }) => <Note>Finishing Part {num} dries the ink on its pages. After that you can cross a line out and write beside it, but not rub it out.</Note>;

function FinishSlip({ ch }: { ch: ChapterId }) {
  const { book } = useBook();
  const { num, pages } = CHAPTER_BY_ID[ch];
  const d = book.dry[ch];
  const head = headLeft(book, ch);
  if (d && ch === "c2") return <div className="pl-night"><ConstellationMark /></div>;
  if (d && ch === "c7") return <><div className="pl-slipfor">That’s the year, worked back.</div><YearDates /></>;
  if (d) return <Note>The ink on pages {pages[0]} to {pages[1]} dried on {longDate(d)}. You can still cross a line out and write beside it.</Note>;
  return (
    <>
      {ch === "c7" && <><div className="pl-slipfor">That’s the year, worked back.</div><YearDates /></>}
      {head ? <Note>One thing left: {ch === "c1" ? `give ${pastYear(book)} a name` : `“${{ c2: "Right now, I am", c4: "In five years, I want to be" }[ch as "c2"]}…”`}, {ch === "c1" || ch === "c2" ? "at the front of this part" : "just above"}.</Note> : <InkNote num={num} />}
    </>
  );
}

// ---------- which slip goes with which place

export function SlipBody(p: { k: string }) {
  return <OnePen><Body {...p} /></OnePen>;
}

function Body({ k }: { k: string }) {
  const { book } = useBook();
  const [kind, at] = k.split(".");
  const i = Number(at);
  switch (kind) {
    case "name": return <Head ch="c1" />;
    case "month": return <MonthSlip i={i} />;
    case "remember": return <RememberSlip i={i} />;
    case "people": return <RowLines rowKey="c1.people" n={5} i={i} cols={[{ k: "name", label: "Who shaped your year?", ph: "Their name" }, { k: "line", label: "How?", ideas: ["Always there", "Made me laugh", "Told me the truth", "We drifted apart", "It was hard going"] }]} />;
    case "proud": return <ProudSlip i={i} />;
    case "proudSays": return <><SayThings path="c1.proudSays" label="What do these show you about yourself?" ideas={["I can…", "I’m happiest when…", "I keep going", "I’m braver than I think"]} /><Note>You’ll see this on page 11, and on page 35, for when it gets hard.</Note></>;
    case "lifted": return <LiftedSlip />;
    case "wore": return <WoreSlip />;
    case "hardest": return <><Say path={`c1.hard.${at}`} label={HARDEST[at].label} ideas={HARDEST[at].ideas} lines={HARDEST[at].lines} /><HardNote /></>;
    case "little": { const [part, good, bad, ph, ph2] = LITTLE_PARTS[i]; return <><Say path={`c1.little.${part}.better`} label={good} ph={ph} lines={2} /><Say path={`c1.little.${part}.worse`} label={bad} ph={ph2} lines={2} /></>; }
    case "hard": return <><Say path={`c1.hard.${at}`} label={HARD[at].label} ideas={HARD[at].ideas} lines={3} /><HardNote /></>;
    case "living": { if (!at) return <LivingSlip />; const a = AREAS5[i]; const [q, q2, ph, ph2] = LIVING_Q[a.id]; return <><Choose path={`c1.living.${a.id}.felt`} label={`${a.label}: how did it feel this year?`} options={FELT} /><Say path={`c1.living.${a.id}.a1`} label={q} ph={ph} /><Say path={`c1.living.${a.id}.a2`} label={q2} ph={ph2} /></>; }
    case "taught": return <><Say path={`c1.taught.${at}`} label={`What did ${pastYear(book)} teach you?`} lines={2} ideas={["I need…", "It’s fine to…", "Next time…"]} /><Said on="On page 8" says="you said this wore you down:" lines={things(current(book, "c1.wore.what"))} />{at === "1" && <Note>You’ll see this again when you choose what to leave, on page 31.</Note>}</>;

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
      if (at === "how") return <><Say path="c2.known.how" label={knownBefore(book) ? "For that to be true, what would you have to do differently?" : "What’s one thing you’d do differently?"} lines={3} ideas={["Stop…", "Start…", "Say…", "Make time for…"]} /></>;
      return <><Say path={`c2.known.${at}`} label={at === "close" ? "What do you want the people close to you to know you for?" : "And in your work?"} lines={3} ideas={["Always…", "Being…", "Never…"]} />{str(book, `c2.known.${at}Now`) && <Choose path={`c2.known.${at}Now`} label="Would they say so now?" options={NOW} />}</>;
    case "room": return <RoomSlip at={at} />;

    case "sentence": return <Head ch="c4" />;
    case "date": return <DateSlip />;
    case "later": return <LaterSlip />;
    case "list": return <ListSlip />;
    case "start": return <StartSlip />;
    case "scene": return <SceneSlip at={at as SceneId} />;
    case "weekday": return <DaySlip at={at} />;
    case "was": return <Say path={`c4.weekday.${at}.text`} label={WEEKDAY.find((w) => w.id === at)!.q} lines={4} ideas={DAY_IDEAS[at]} />;
    case "kind": return <Say path="c4.become.kind" label="What kind of person lives that life?" lines={2} ideas={["Calm, even when…", "Someone who…"]} />;
    case "someone": return <><RowLines rowKey="c4.become.someone" n={3} i={i} cols={[{ k: "t", label: "I’m someone who…", ideas: ["says what…", "makes time for…", "finishes…"] }]} /><Said on="On page 15" says="you wanted people to say" lines={saidOfMe(book)} /></>;
    case "work":
      if (at === "facts") return <WorkSlip />;
      return <><Say path={`c4.work.${at}`} lines={2} {...({ w1: { label: "What do you spend your days doing?", ideas: ["Making…", "Leading…", "Looking after…"] }, w2: { label: "Why that, and what do you get out of it?", ideas: ["I get to…", "It pays for…"] }, w3: { label: "What does it give other people?", ideas: ["Someone to…", "A place to…"] } } as Record<string, { label: string; ideas: string[] }>)[at]} />{at === "w3" && <Said on="On page 15" says="you wanted someone at work to say" lines={[saidAtWork(book)].filter(Boolean)} />}</>;
    case "around": return <Say path="c4.become.people" label="Who’s around you by then, and what do you bring them?" ph="What they’re like, rather than names" lines={2} />;
    case "inspires": return <Say path="c4.become.inspires" label="Who inspires you, and why?" ph="Someone you know, or someone you don’t" lines={2} />;
    case "rest": { const a = AREAS5[i]; const [q, q2, ph, ph2] = REST_Q[a.id].map((x) => x.replace("2031", String(book.year + 4))); return <><div className="pl-slipfor">{a.label}, {book.year + 4}</div><Say path={`c4.rest.${a.id}.a1`} label={q} ph={ph} lines={2} /><Say path={`c4.rest.${a.id}.a2`} label={q2} ph={ph2} lines={2} /></>; }
    case "letter": return <LetterSlip at={at} />;

    case "born": return <BornSlip />;
    case "held": return <HeldSlip i={i} />;
    case "three": return <PickSlip i={0} />;
    case "pick": return <PickSlip i={i} />;
    case "dec": return <DecSlip key={i} i={i} />;
    case "mine": return <MineSlip key={i} i={i} />;
    case "leave": return <LeaveSlip key={i} i={i} />;
    case "begin": return <BeginSlip />;
    case "went": return <WentSlip />;
    case "way": case "week": case "first": case "s1": case "s0": return <StopSlip key={k} i={i} s={kind} />;
    case "days": return <DaysSlip key={i} i={i} />;
    case "tues": return <TuesSlip />;
    case "least": return <LeastSlip key={i} i={i} />;
    case "who": return <Say path="c7.corner.name" label="Who’ll hold you accountable?" ph="A first name is enough" />;
    case "sign": return <SignSlip />;
    case "said": return <SaidSlip />;

    case "four": return <FourSlip />;
    case "find": return <FindSlip g={i} />;

    case "note": return <Say path={`notes.${at}`} label="Notes" lines={8} />;
    case "finish": return <FinishSlip ch={at as ChapterId} />;
    default: return null;
  }
}
