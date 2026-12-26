"use client";

import { Fragment, createContext, useContext, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { canSeal, current, isDry, list, longDate, set, str, type Book, type ChapterId } from "@/lib/planner/book";
import { track } from "@/lib/planner/analytics";
import { AREAS5, ASKS, CHAPTER_BY_ID, DAYS, FELT, GLAD, LITTLE_PARTS, LIVING_Q, MAP, NOW, REST_Q, WEEKDAY, WORK_Q } from "@/lib/planner/content";
import { icsFile, plannerDates, seasonMonths } from "@/lib/planner/dates";
import { COUNTRIES, countryOf, holidays } from "@/lib/planner/holidays";
import {
  LIFE, MONTH_NAMES, MONTH_SHORT, aboutMe, acrossLife, addIdea, branchOf, capital, chooseFive, chooseThree, doneBy, doneLines, five, goalFrom, goals, held, heldDays, heldIn, hopes, knownBefore, leaving, littleWorse, months, moreOf, notChosen, pastYear, remembered, roomy, saidAtWork, saidOfMe, sentences,
  shortLabel, things, valueOptions, values, withMoment, type Held, type Leaving, type Month, type Remembered,
} from "@/lib/planner/derive";
import { MOST_WORDS, wordsLeft } from "@/lib/planner/board";
import { PLACES, chapterOfPage, finishes, headLeft } from "@/lib/planner/places";
import { HELD, LEAVE, PERSON, VALUE, clip, heldLeft, left, leftAt, spaceFor, type Space } from "@/lib/planner/room";
import { LETTERS, NameRing, daysIn, lead } from "./book/Calendar";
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
  const people = list<{ name: string; age: string; rel?: string }>(book, "c4.date.people");
  if (isDry(book, "c4.date.myAge")) return <Note>The ink is dry here. Everyone’s five years older, as you wrote it.</Note>;
  const age = (v: string) => v.replace(/\D/g, "").slice(0, 3);
  const room = (t: string) => left(`${t}, 100`, PERSON);
  return (
    <div className="pl-line">
      <span className="pl-flabel">How old are you all now?</span>
      <div className="pl-ages"><span>You</span><input className="pl-ink" inputMode="numeric" aria-label="Your age now" placeholder="Age" value={str(book, "c4.date.myAge")} onChange={(e) => update((b) => set(b, "c4.date.myAge", age(e.target.value)))} /></div>
      {[0, 1, 2, 3].map((i) => (
        <Fragment key={i}>
        <div className="pl-ages pl-ages--who">
          <input className="pl-ink" aria-label={`Person ${i + 1}`} placeholder={i ? "And…" : "Someone close to you"} value={people[i]?.name ?? ""} onChange={(e) => { const name = keepTo(e.target, people[i]?.name ?? "", room); update((b) => putRow(b, "c4.date.people", 4, i, { name })); }} />
          <input className="pl-ink" aria-label={`Who person ${i + 1} is to you`} placeholder={i ? "" : "Who to you"} maxLength={22} value={people[i]?.rel ?? ""} onChange={(e) => { const rel = e.target.value; update((b) => putRow(b, "c4.date.people", 4, i, { rel })); }} />
          <input className="pl-ink" inputMode="numeric" aria-label={`Their age now, person ${i + 1}`} placeholder="Age" value={people[i]?.age ?? ""} onChange={(e) => update((b) => putRow(b, "c4.date.people", 4, i, { age: age(e.target.value) }))} />
        </div>
        {people[i]?.name && <Left n={room(people[i].name)} />}
        </Fragment>
      ))}
      <Note>Their name, who they are to you, and their age now. The page adds the five years.</Note>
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
      <Say path="c4.later" label={`What don’t you want to leave until later with ${ages.length ? "them" : "the people closest to you"}?`} lines={3} ideas={["Ask…", "Tell…", "Go to…", "See more of…"]} />
      {ages.length > 0 && <Note>In {book.year + 4}: {ages.join(" · ")}.</Note>}
    </>
  );
}

/** One branch of the map of their life: whatever they hope for there, a line each. */
function LifeSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const m = MAP[i];
  if (!m) return null;
  const path = `c3.life.${m.id}`;
  const text = str(book, path);
  const put = (v: string) => update((b) => set(b, path, v));
  return (
    <>
      <div className="pl-slipfor">{m.name}</div>
      {isDry(book, path) ? <Line path={path} label={m.q} value={text} lines={4} onChange={put} /> : <Things label={m.q} text={text} lines={4} room={(t) => leftAt(book, path, t)} ideas={[...m.ideas]} onChange={put} />}
      <Note>Big or small, likely or not. Nothing here needs a date, and a part can stay empty.</Note>
    </>
  );
}

/** Five of the map's hopes, at most, go on to {year + 4}. Asking whether they'd want it unseen is how they tell theirs from someone else's. */
function FiveSlip() {
  const { book, update } = useBook();
  const chosen = five(book);
  if (isDry(book, "c4.five")) return <div className="pl-line"><span className="pl-flabel">Your five</span>{chosen.map((r) => <div key={`${r.i}.${r.hope}`} className="pl-dry">{r.hope}</div>)}</div>;
  const all = hopes(book);
  if (!all.some((h) => h.length)) return <Note>These come from your map. Write a hope or two on pages 18 and 19 first.</Note>;
  const has = (i: number, hope: string) => chosen.some((r) => r.i === i && r.hope === hope);
  return (
    <div className="pl-line">
      <span className="pl-flabel">{chosen.length < 5 ? `Which of these do you want to be real by ${book.year + 4}? Five at most.` : "That’s your five."}</span>
      {MAP.map((m, i) => all[i].length > 0 && (
        <Fragment key={m.id}>
          <div style={{ fontSize: 12.5, color: "#8a4f1c", marginTop: 8 }}>{m.name}</div>
          <div className="pl-goals" role="group" aria-label={m.name}>
            {all[i].map((hope) => <button key={hope} type="button" className="pl-chip" aria-pressed={has(i, hope)} disabled={!has(i, hope) && chosen.length >= 5} onClick={() => update((b) => chooseFive(b, i, hope))}>{hope}</button>)}
          </div>
        </Fragment>
      ))}
      <Note>A way to tell: would you still want it if nobody ever knew? The rest stay on your map.</Note>
    </div>
  );
}

/** One of the five, made specific: what's true of it by then. */
function RealSlip({ j }: { j: number }) {
  const { book, update } = useBook();
  const r = five(book)[j];
  if (!r) return <Note>Choose from your map first.</Note>;
  return (
    <>
      <Said on={`${MAP[r.i]?.name ?? "Your map"}:`} says="" lines={[r.hope]} />
      <Line path={`c4.five.${j}.t`} label={`By December ${book.year + 4}, what’s real? I’ve…`} lines={2} value={r.t ?? ""} ideas={["done…", "got…", "been … for a year", "made it normal to…"]} onChange={(v) => update((b) => putRow(b, "c4.five", five(b).length, j, { t: v }))} />
      <Note>Make it something you could photograph.</Note>
    </>
  );
}

/** An ordinary day in five years, before any goals: what they'd be glad to wake up to. */
function TuesdaySlip({ at }: { at: string }) {
  return <Say path={`c4.weekday.${at}.text`} label={WEEKDAY.find((w) => w.id === at)!.q} lines={4} ideas={TUESDAY[at]} />;
}

function GladSlip() {
  const { book } = useBook();
  const glad = str(book, "c4.glad");
  return (
    <>
      <Choose path="c4.glad" label="Would you be glad to live this day?" options={GLAD} />
      {(glad === "Mostly" || glad === "No") && !isDry(book, "c4.glad") && <Note>{glad === "No" ? "Then change the day until you would be. It’s yours to write." : "What spoils it? You can still change the day."}</Note>}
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

// ---------- Part IV

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Their three for this year, from the five. They're asked for one at a time, so the first is the one that matters most. */
function ThreeSlip() {
  const { book, update } = useBook();
  const three = goals(book);
  const [was] = useState(() => new Set(three.map((g) => g.title)));
  if (isDry(book, "c6.three")) return <div className="pl-line"><span className="pl-flabel">Your three</span>{three.map((g) => <div key={g.title} className="pl-dry">{g.title}</div>)}</div>;
  const all = doneBy(book);
  if (!all.length) return <Note>These come from your five. Choose those on page 21 first.</Note>;
  const at = (hope: string) => three.findIndex((g) => g.title === hope);
  const rooms = roomy(book).length;
  const waiting = notChosen(book).length;
  const full = three.length >= 3 || !waiting && three.length > 0;
  const ask = full ? `That’s your ${COUNT[three.length]}.${waiting ? ` The other ${waiting > 1 ? `${COUNT[waiting]} ` : ""}can wait.` : ""}`
    : [`If only one of these moved in ${book.year}, which would you want it to be?`, "And after that, which would you pick next?", `A third, if there’s room.${rooms ? ` You ringed ${COUNT[rooms]} ${rooms > 1 ? "months that have" : "month that has"} some.` : ""}`][three.length];
  return (
    <>
      <div className="pl-line">
        <div className="pl-slipfor pl-asking" id="three-q" aria-live="polite">{ask}</div>
        <div role="group" aria-labelledby="three-q">
          {all.map((d) => {
            const n = at(d.hope);
            return (
              <button key={d.hope} type="button" className="pl-choice" aria-pressed={n >= 0} disabled={n < 0 && three.length >= 3} onClick={() => update((b) => { const now = goals(b); return chooseThree(b, now.some((g) => g.title === d.hope) ? now.filter((g) => g.title !== d.hope) : [...now, goalFrom(d)]); })}>
                <b>{n >= 0 ? n + 1 : ""}</b>
                <span><i>{d.hope}{n >= 0 && <NameRing fresh={!was.has(d.hope)} style={{ height: "calc(100% + 5px)" }} />}</i>{d.t && <em>By {book.year + 4}, I’ve {d.t}</em>}</span>
              </button>
            );
          })}
        </div>
      </div>
      {!full && <Said on="On page 15" says="you said you’d do this differently:" lines={wrote(book, "c2.known.how")} />}
    </>
  );
}

/** One of their three: why it can't wait a year, and the month it starts in. The months they gave room to come first. */
function MineSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const [more, setMore] = useState(false);
  const three = goals(book);
  const path = `c6.plan.${i}.start`;
  const start = str(book, path);
  const rooms = roomy(book).map((m) => MONTH_NAMES[m]);
  const every = more || !rooms.length || (!!start && !rooms.includes(start));
  const dry = isDry(book, path);
  const from = branchOf(book, three[i]);
  const too = start ? three.find((_, j) => j !== i && str(book, `c6.plan.${j}.start`) === start) : undefined;
  const on = start ? heldIn(book, MONTH_NAMES.indexOf(start)).map((d) => `${heldDays(d)} ${d.label}`.trim()) : [];
  return (
    <NeedsGoal i={i}>
      {from?.t && <Note>By {book.year + 4}, I’ve {from.t}</Note>}
      <Say path={`c6.plan.${i}.why`} label="Why this year, and not next?" lines={2} ideas={["I keep saying…", "By next year…", "It can’t wait, because…"]} />
      <div className="pl-line">
        <span className="pl-flabel">When does it start?{!dry && !every && ` You said there’s room in ${rooms.length > 1 ? "these" : "this one"}.`}</span>
        {dry ? <div className="pl-dry">{start}</div> : (
          <>
            <Chips label="The month it starts in" options={every ? MONTH_NAMES : rooms} value={start} onChange={(v) => update((b) => set(b, path, v))} />
            {!every && <button type="button" className="pl-link" style={{ alignSelf: "flex-start", padding: "6px 0" }} onClick={() => setMore(true)}>Another month</button>}
            <p className="pl-slipnote" aria-live="polite" style={{ minHeight: "1.5em" }}>{!start ? "" : too ? `${too.title} starts in ${start} too. Is there room for both?` : on.length ? `Already in ${start}: ${on.join(", ")}.` : `Nothing’s in ${start} yet.`}</p>
          </>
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
  const other = all[1 - i]?.t;
  const worse = littleWorse(book).map((l) => l.t).filter((t) => t !== other);
  const put = (patch: Partial<Leaving>) => update((b) => putRow(b, "c6.leave", Math.max(2, list(b, "c6.leave").length), i, patch)); // an older book can hold a third: it isn't shown, but it's kept
  const choose = (t: string) => {
    if (one?.t) dropped.current[one.t] = one;
    const was = dropped.current[t];
    put({ t, gave: was?.gave ?? "", instead: was?.instead ?? "" });
    if (t && window.matchMedia("(pointer: fine)").matches) requestAnimationFrame(() => box.current?.querySelector("textarea")?.focus({ preventScroll: true }));
  };
  const room = three.length > 1 ? `Your ${COUNT[three.length]} need room. ` : three.length ? `“${three[0].title}” needs room. ` : "";
  const p = `c6.leave.${i}`;
  return (
    <>
      <div className="pl-line">
        <div className="pl-slipfor">{isDry(book, p) ? one.t : i ? "And one more, if there is one." : `${room}What stays in ${last}?`}</div>
        {!isDry(book, p) && (
          <>
            {i ? <Note>One is enough.</Note> : worse.length > 0 && <Note>On page 8 you said {worse.length > 1 ? "these" : "this"} wore you down.</Note>}
            {(worse.length > 0 || one?.t) && <Chips label={`What stays in ${last}`} options={[...new Set([...worse, ...(one?.t ? [one.t] : [])])]} value={one?.t ?? ""} onChange={(v) => choose(v as string)} />}
            {!one?.t && <AddOwn label="Something else to leave" ph={worse.length ? "Something else" : "e.g. scrolling in bed"} space={LEAVE} onAdd={choose} />}
          </>
        )}
      </div>
      {one?.t && (
        <div ref={box} key={one.t} style={{ display: "contents" }}>
          <Line path={`${p}.gave`} label="What did it give you?" value={one.gave ?? ""} ideas={["A rest from…", "Feeling…", "Not having to…"]} onChange={(v) => put({ gave: v })} />
          <Line path={`${p}.instead`} label="So instead, you’ll…" value={one.instead ?? ""} onChange={(v) => put({ instead: v })} />
          {!isDry(book, p) && <Note>Something that gives you the same, and costs you less.</Note>}
        </div>
      )}
    </>
  );
}

/** What the year is for, with what they've decided in front of them. */
function YearForSlip() {
  const { book } = useBook();
  const out = leaving(book).map((l) => l.t).filter(Boolean);
  const past = pastYear(book);
  const back: [string, string[]][] = [[`Your ${COUNT[goals(book).length]}`, goals(book).map((g) => g.title)], ["Leaving", out], [`${past} taught you`, ["1", "2"].map((n) => current(book, `c1.taught.${n}`).trim()).filter(Boolean).slice(0, 1)]];
  return (
    <>
      {back.some(([, lines]) => lines.length) && (
        <div className="pl-line">
          <div className="pl-slipfor">What you’ve decided so far</div>
          <dl className="pl-sofar">{back.map(([q, lines]) => lines.length > 0 && <div key={q}><dt>{q}</dt><dd>{lines.map((x) => <span key={x}>{x}</span>)}</dd></div>)}</dl>
        </div>
      )}
      <Say path="c6.yearFor" label={`So what is ${book.year} for?`} lines={2} ideas={["making room for…", "getting back to…", "finishing…"]} />
    </>
  );
}

/** Some places are about one of their three. */
function NeedsGoal({ i, children }: { i: number; children: ReactNode }) {
  const { book } = useBook();
  const g = goals(book)[i];
  if (!g) return <Note>{i && goals(book).length ? "This is here if you choose another. Fewer than three is fine." : "This is for one of your three. Choose them on page 30 first."}</Note>;
  return <><div className="pl-slipfor">{g.title}</div>{children}</>;
}

/** One of their three, worked back from the map: the end of this year first, then each stop before it, then an ordinary week. */
function GoalSlip({ i }: { i: number }) {
  const { book } = useBook();
  const p = (k: string) => `c7.plan.${i}.${k}`;
  const [first, second] = seasonMonths(book.year);
  const from = branchOf(book, goals(book)[i]);
  return (
    <NeedsGoal i={i}>
      <Said on={`By ${book.year + 4}:`} says="" lines={from?.t ? [`I’ve ${from.t}`] : []} />
      {str(book, `c6.plan.${i}.start`) && <Note>It starts in {str(book, `c6.plan.${i}.start`)}.</Note>}
      <Say path={p("dec")} label={`So by December ${book.year}, what’s true?`} lines={2} ideas={["I’ve…", "I can…", "It’s normal that…"]} />
      <Say path={p("s1")} label={`For that, by ${second} you’ve…`} lines={2} />
      <Say path={p("s0")} label={`And for that, by ${first} you’ve…`} lines={2} ph="A first version, or a count" />
      <Say path={p("week")} label="Which means, most weeks, you’ll…" lines={2} ideas={from?.does ? [capital(from.does)] : ["One evening, I’ll…", "Every morning…", "Twice a week…"]} />
      <Note>The book opens again in {first}, {second} and December, so you’ll see how it’s going.</Note>
    </NeedsGoal>
  );
}

/** Where one of their three goes in an ordinary week. */
function WeekSlip({ i }: { i: number }) {
  const { book } = useBook();
  const p = (k: string) => `c7.plan.${i}.${k}`;
  return (
    <NeedsGoal i={i}>
      <Said on="Most weeks, you’ll" says="" lines={wrote(book, p("week"))} />
      <Choose path={p("days")} label="On which days?" options={DAYS} multi />
      <Said on="To make room, you’re leaving" says="" lines={leaving(book).map((l) => l.t).filter(Boolean)} />
    </NeedsGoal>
  );
}

function StuckSlip({ i }: { i: number }) {
  const { book } = useBook();
  const p = (k: string) => `c7.plan.${i}.${k}`;
  return (
    <NeedsGoal i={i}>
      <Say path={p("stop")} label="What in you is most likely to stop you?" ideas={["Being tired", "Putting it off", "Wanting it perfect"]} />
      <Said on="On page 12," says="you said this kept you from more of what you value:" lines={wrote(book, "c2.moreKept")} />
      <Said on="On page 13" says="you noticed" lines={wrote(book, "c2.self.notice")} />
      <Said on="In your letter," says="you said this nearly got in the way:" lines={wrote(book, "c4.letter.nearly")} />
      <Say path={p("ill")} label="When it does, you’ll…" ideas={["do ten minutes", "put my shoes on", "message…"]} />
      <Said on="On page 7" says="you said this about yourself:" lines={aboutMe(book).slice(0, 1)} />
    </NeedsGoal>
  );
}

// ---------- Part V

function WordsSlip() {
  const { book, update } = useBook();
  const text = str(book, "c5.words");
  const put = (v: string) => update((b) => set(b, "c5.words", v));
  const mine = values(book);
  return (
    <>
      {isDry(book, "c5.words")
        ? <Line path="c5.words" label="What matters to you? One word each." value={text} lines={MOST_WORDS} onChange={put} />
        : <Things label="What matters to you? One word each." text={text} lines={MOST_WORDS} room={wordsLeft} ideas={[...mine, ...["Body", "Mind", "Freedom", "Family", "Home", "Work", "Play", "Calm"].filter((w) => !mine.includes(w))]} onChange={put} />}
      <Note>Three or four. Each one gets a place on your board, to gather pictures round.</Note>
    </>
  );
}

// ---------- Part VI

function CornerSlip() {
  const { book, update } = useBook();
  const none = book.answers["c7.corner.none"] === true;
  const dry = isDry(book, "c7.corner");
  return (
    <>
      {none ? <Say path="c7.corner.findBy" label="You’ll think of someone by…" ideas={["the end of January", "my birthday"]} /> : (
        <>
          <Say path="c7.corner.name" label="Who will ask how it’s going, and mean it?" ph="A first name is enough" />
          <Choose path="c7.corner.asks" label="What will you ask them to do?" options={ASKS} multi />
          <Say path="c7.corner.when" label="When will you tell them?" ideas={["This weekend", "At Sunday lunch", "On a walk"]} />
        </>
      )}
      {!dry && <button type="button" className="pl-link pl-use" onClick={() => update((b) => set(b, "c7.corner.none", none ? undefined : true))}>{none ? "I do have someone" : "Nobody comes to mind yet"}</button>}
      {!none && <Note>You tell them yourself. Arbor never contacts anyone.</Note>}
    </>
  );
}

type Days = { first: number; last: number };

/** Their own words to begin with. One that starts with "…" leaves the pen in front of it, for a name. */
const HELD_IDEAS = ["…’s birthday", "Away in…", "A wedding", "Work:…"];

/**
 * What a month already holds. Pressing a day rings it on the page at once, and pressing another before anything is written
 * makes it the first and last. Then what's on, and then whether there's room in the month for anything new.
 */
function HeldSlip({ i }: { i: number }) {
  const { book, update } = useBook();
  const month = MONTH_NAMES[i];
  const start = `${book.year}-${String(i + 1).padStart(2, "0")}-`;
  const all = held(book);
  const mine = heldIn(book, i, all);
  // The one they're on, by its place among all their dates.
  const [cur, setCur] = useState<number>();
  const [key, setKey] = useState(1);
  const grid = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLInputElement>(null);
  const where = countryOf(book);
  const off = (where ? holidays(where.id, book.year)[i] : undefined) ?? [];
  const dry = isDry(book, "c6.dates");
  const room = roomy(book).includes(i);
  const one = cur === undefined ? undefined : all[cur];
  const full = mine.length >= HELD.rows;
  const span = (d: Held): Days => ({ first: Number(d.date.slice(8)), last: Number((d.to ?? d.date).slice(8)) });
  const made = ({ first, last }: Days, label: string): Held => ({ date: start + String(first).padStart(2, "0"), ...(last > first && { to: start + String(last).padStart(2, "0") }), label });
  const put = (at: number, d?: Held) => update((b) => set(b, "c6.dates", d ? Object.assign([...held(b)], { [at]: d }) : held(b).filter((_, j) => j !== at)));

  const press = (d: number, byHand: boolean) => {
    setKey(d);
    const s = one && !one.label.trim() ? span(one) : undefined;
    if (s && s.first === s.last) {
      if (s.first === d) { put(cur!); setCur(undefined); return; }
      put(cur!, made({ first: Math.min(s.first, d), last: Math.max(s.first, d) }, ""));
    } else {
      if (full) return;
      put(all.length, made({ first: d, last: d }, ""));
      setCur(all.length);
    }
    // Straight on to what it is. Not on a phone, where the keyboard would cover the days, or from the keys, which are still choosing.
    if (byHand) requestAnimationFrame(() => { if (window.matchMedia("(pointer: fine)").matches) ink.current?.focus({ preventScroll: true }); else ink.current?.scrollIntoView({ block: "nearest" }); });
  };
  const say = (label: string) => put(cur!, made(span(one!), label));
  const begin = (idea: string) => {
    const front = idea.startsWith("…");
    say(front ? idea.slice(1) : idea.replace("…", " "));
    requestAnimationFrame(() => { const el = ink.current; if (!el) return; el.focus({ preventScroll: true }); const at = front ? 0 : el.value.length; el.setSelectionRange(at, at); });
  };
  // That one's done: the pen's back on the days.
  const back = () => { setCur(undefined); requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true })); };
  const out = (at: number) => { put(at); back(); };
  const move = (e: ReactKeyboardEvent) => {
    const by = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    if (!by || key + by < 1 || key + by > daysIn(book.year, i)) return;
    e.preventDefault();
    setKey(key + by);
    grid.current?.querySelector<HTMLElement>(`[data-day="${key + by}"]`)?.focus();
  };
  const said = (d: Held) => { const { first, last } = span(d); return last > first ? `${first} to ${last} ${month}` : `${first} ${month}`; };

  if (dry) return (
    <div className="pl-line">
      <div className="pl-slipfor">{month}</div>
      {mine.map((d, j) => <div key={j} className="pl-dry">{heldDays(d)} {d.label}</div>)}
      {!mine.length && <Note>Nothing was ringed in {month}.</Note>}
      {room && <Note>You said there was room in it.</Note>}
    </div>
  );
  return (
    <>
      <div className="pl-line">
        <div className="pl-slipfor">{month}</div>
        {mine.filter((d) => d !== one).map((d) => {
          const at = all.indexOf(d);
          return (
            <div key={at} className="pl-held-one">
              <button type="button" aria-label={`Change ${said(d)}${d.label ? `, ${d.label}` : ""}`} onClick={() => { setCur(at); setKey(span(d).first); requestAnimationFrame(() => ink.current?.focus({ preventScroll: true })); }}><i>{heldDays(d)}</i>{d.label || <span>Nothing written yet</span>}</button>
              <button type="button" className="pl-link" aria-label={`Take out ${said(d)}${d.label ? `, ${d.label}` : ""}`} onClick={() => out(at)}>Take out</button>
            </div>
          );
        })}
      </div>
      <div className="pl-line">
        <span className="pl-flabel" id="held-q">{full && !one ? `That’s all there’s room for in ${month}.` : `What’s already in ${month}? Press a day, or the first and last.`}</span>
        <div ref={grid} className="pl-days" role="group" aria-labelledby="held-q" onKeyDown={move}>
          {LETTERS.map((x, j) => <span key={j} aria-hidden="true">{x}</span>)}
          {Array.from({ length: daysIn(book.year, i) }, (_, j) => {
            const d = j + 1;
            const s = one && span(one);
            const on = !!s && d >= s.first && d <= s.last;
            const taken = mine.some((x) => x !== one && d >= span(x).first && d <= span(x).last);
            return (
              <button
                key={d} type="button" data-day={d} style={j ? undefined : { gridColumnStart: lead(book.year, i) + 1 }} tabIndex={d === Math.min(key, daysIn(book.year, i)) ? 0 : -1}
                aria-pressed={on} aria-label={`${d} ${month}${off.includes(d) ? ", a holiday" : ""}${taken ? ", taken" : ""}`}
                data-on={!on ? undefined : d === s!.first || d === s!.last ? "end" : "in"} data-off={off.includes(d) || undefined} data-taken={taken || undefined}
                onClick={(e) => press(d, e.detail > 0)}
              ><b>{d}</b></button>
            );
          })}
        </div>
      </div>
      {one ? (
        <div className="pl-line">
          <label className="pl-flabel" htmlFor="held-ink">What’s on, {said(one)}?</label>
          <div className="pl-heldink">
            <input ref={ink} id="held-ink" className="pl-ink" value={one.label} enterKeyHint="done" autoComplete="off" onChange={(e) => say(keepTo(e.target, one.label, (t) => heldLeft(heldDays(one), t)))} onKeyDown={(e) => { if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); back(); } }} />
            <button type="button" className="pl-link" onClick={() => out(cur!)}>Take out</button>
          </div>
          {/* It's a short line, so it only counts down near the end of it. */}
          {heldLeft(heldDays(one), one.label) < 7 && <Left n={heldLeft(heldDays(one), one.label)} />}
          {!one.label.trim() && <div className="pl-chips" role="group" aria-label="Ways to begin" onMouseDown={(e) => e.preventDefault()}>{HELD_IDEAS.map((x) => <button key={x} type="button" className="pl-chip" onClick={() => begin(x)}>{x}</button>)}</div>}
        </div>
      ) : (
        <div className="pl-line">
          <span className="pl-flabel">Is there room in {month} for something new?</span>
          <div className="pl-chips"><button type="button" className="pl-chip" aria-pressed={room} onClick={() => update((b) => set(b, "c6.room", room ? roomy(b).filter((m) => m !== i) : [...roomy(b), i].sort((x, y) => x - y)))}>There’s room</button></div>
        </div>
      )}
      {!one && (
        <label className="pl-country">
          <span>{where ? `${where.called} in brown, for` : "Holidays for"}</span>
          <select value={where?.id ?? "none"} onChange={(e) => { const to = e.target.value; update((b) => set(b, "c6.country", to)); }}>
            {COUNTRIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            <option value="none">nowhere</option>
          </select>
        </label>
      )}
    </>
  );
}

function CalendarSlip() {
  const { book, update } = useBook();
  const ds = plannerDates(book);
  const seasons = book.answers["c7.dates.seasons"] !== false;
  return (
    <>
      {!isDry(book, "c7.dates.seasons") && (
        <div className="pl-line"><span className="pl-flabel">Open your book again three times in the year?</span>
          <div className="pl-chips"><button type="button" className="pl-chip" aria-pressed={seasons} onClick={() => update((b) => set(b, "c7.dates.seasons", seasons ? false : undefined))}>March, September and December</button></div>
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
  const tell = list<string>(book, "c7.tellMe");
  const rows = acrossLife(book).filter((r) => r.star);
  if (!rows.length || isDry(book, "c7.tellMe")) return null;
  return (
    <div className="pl-line">
      <span className="pl-flabel">Arbor is making a guide for each part of life. Which would you want?</span>
      <div className="pl-chips">
        {rows.map((r) => {
          const app = LIFE.find((l) => l.id === r.id)!.app;
          const on = tell.includes(app);
          return <button key={r.id} type="button" className="pl-chip" aria-pressed={on} onClick={() => { update((b) => set(b, "c7.tellMe", on ? tell.filter((x) => x !== app) : [...tell, app])); if (!on) track({ name: "planner_tell_me", params: { app } }); }}>{app}, for {r.name.toLowerCase()}</button>;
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
  if (ch === "c4") return <><Say path="c4.sentence" label="In five years, I want to be…" lines={3} ideas={["someone who…", "living…", "free to…"]} /><Said on={`By ${book.year + 4}:`} says="" lines={doneLines(book)} /></>;
  if (ch === "c6") return <YearForSlip />;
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
      {ch === "c7" && <Further />}
      {head ? <Note>One thing left: {ch === "c1" ? `give ${pastYear(book)} a name` : `“${{ c2: "Right now, I am", c4: "In five years, I want to be", c6: "This year is for" }[ch as "c2"]}…”`}, at the front of this part.</Note> : <InkNote num={num} />}
    </>
  );
}

function SealSlip({ onSeal }: { onSeal: () => void }) {
  const { book } = useBook();
  const [p, setP] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const done = useRef(false);
  if (book.sealedAt) return <Note>Sealed on {longDate(book.sealedAt)}.</Note>;
  if (!canSeal(book)) return <Note>Come back to this once all seven parts are written.</Note>;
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
    case "proudSays": return <><SayThings path="c1.proudSays" label="What do these show you about yourself?" ideas={["I can…", "I’m happiest when…", "I keep going", "I’m braver than I think"]} /><Note>You’ll see this on page 11, and on page 34 when a goal gets hard.</Note></>;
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
      if (at === "how") return <><Say path="c2.known.how" label={knownBefore(book) ? "For that to be true, what would you have to do differently?" : "What’s one thing you’d do differently?"} lines={3} ideas={["Stop…", "Start…", "Say…", "Make time for…"]} /><Note>It’ll be there when you choose your three on page 30.</Note></>;
      return <><Say path={`c2.known.${at}`} label={at === "close" ? "What do you want the people close to you to know you for?" : "And in your work?"} lines={3} ideas={["Always…", "Being…", "Never…"]} />{str(book, `c2.known.${at}Now`) && <Choose path={`c2.known.${at}Now`} label="Would they say so now?" options={NOW} />}</>;
    case "room": return <RoomSlip at={at} />;

    case "sentence": return <Head ch="c4" />;
    case "date": return <DateSlip />;
    case "later": return <LaterSlip />;
    case "life": return <LifeSlip i={i} />;
    case "five": return <FiveSlip />;
    case "real": return <RealSlip j={i} />;
    case "weekday": return <TuesdaySlip at={at} />;
    case "glad": return <GladSlip />;
    case "was": return <Say path={`c4.weekday.${at}.text`} label={WEEKDAY.find((w) => w.id === at)!.q} lines={4} ideas={TUESDAY[at]} />;
    case "kind": return <Say path="c4.become.kind" label="What kind of person lives that life?" lines={2} ideas={["Calm, even when…", "Someone who…"]} />;
    case "someone": return <><RowLines rowKey="c4.become.someone" n={3} i={i} cols={[{ k: "t", label: "I’m someone who…", ideas: ["says what…", "makes time for…", "finishes…"] }]} /><Said on="On page 15" says="you wanted people to say" lines={saidOfMe(book)} /></>;
    case "work":
      if (at === "facts") return <WorkSlip />;
      return <><Say path={`c4.work.${at}`} lines={2} {...({ w1: { label: "What do you spend your days doing?", ideas: ["Making…", "Leading…", "Looking after…"] }, w2: { label: "Why that, and what do you get out of it?", ideas: ["I get to…", "It pays for…"] }, w3: { label: "What does it give other people?", ideas: ["Someone to…", "A place to…"] } } as Record<string, { label: string; ideas: string[] }>)[at]} />{at === "w3" && <Said on="On page 15" says="you wanted someone at work to say" lines={[saidAtWork(book)].filter(Boolean)} />}</>;
    case "around": return <Say path="c4.become.people" label="Who’s around you by then, and what do you bring them?" ph="What they’re like, rather than names" lines={2} />;
    case "inspires": return <Say path="c4.become.inspires" label="Who inspires you, and why?" ph="Someone you know, or someone you don’t" lines={2} />;
    case "rest": { const a = AREAS5[i]; const [q, q2, ph, ph2] = REST_Q[a.id].map((x) => x.replace("2031", String(book.year + 4))); return <><div className="pl-slipfor">{a.label}, {book.year + 4}</div><Say path={`c4.rest.${a.id}.a1`} label={q} ph={ph} lines={2} /><Say path={`c4.rest.${a.id}.a2`} label={q2} ph={ph2} lines={2} /></>; }
    case "letter": return <><Say path="c4.letter.place" label="Where are you writing from?" ph="e.g. the kitchen table" /><Say path="c4.letter.body" label="Dear me," lines={8} ph="What it’s like, what you’re proud of, what you stopped worrying about" /></>;
    case "nearly": return <Say path="c4.letter.nearly" label="What nearly got in the way, and how did you get past it?" lines={3} />;

    case "yearFor": return <Head ch="c6" />;
    case "held": return <HeldSlip i={i} />;
    case "three": return <ThreeSlip />;
    case "mine": return <MineSlip key={i} i={i} />;
    case "leave": return <LeaveSlip key={i} i={i} />;
    case "goal": return <GoalSlip i={i} />;
    case "week": return <WeekSlip i={i} />;
    case "stuck": return <StuckSlip i={i} />;

    case "words": return <WordsSlip />;

    case "first": return <NeedsGoal i={i}><Say path={`c7.first.${i}.step`} label="What’s the first small step?" ph="Something you could do in under an hour" lines={2} ideas={["Book…", "Message…", "Put out…"]} /><Choose path={`c7.first.${i}.day`} label="Which day?" options={DAYS} /><Say path={`c7.first.${i}.after`} label="Right after what?" ideas={["Breakfast", "Work", "The school run"]} /></NeedsGoal>;
    case "corner": return <CornerSlip />;
    case "calendar": return <CalendarSlip />;
    case "pull": return <Say path="c7.pull" label="Is anything pulling against something else? What will you do about it?" lines={3} />;
    case "note": return <Say path={`notes.${at}`} label="Notes" lines={8} />;
    case "finish": return <FinishSlip ch={at as ChapterId} />;
    default: return <SealSlip onSeal={onSeal} />;
  }
}
