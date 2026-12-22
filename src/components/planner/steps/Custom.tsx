"use client";

import { useState } from "react";
import { current, isDry, list, set, str } from "@/lib/planner/book";
import { ASKS, LIFE_APPS_NOTE, WORK_Q, type Custom } from "@/lib/planner/content";
import { plannerDates, icsFile } from "@/lib/planner/dates";
import {
  LIFE, MONTH_NAMES, MONTH_SHORT, acrossLife, chooseThree, goals, littleBetter, littleWorse, months, quietThisYear,
  sceneOptions, scenes, sentences, shortLabel, takeSmaller, threeOptions, valueOptions, withMoment, workTiles, yearMoments,
  type Goal, type Month, type Remembered, type Scene, type Tile,
} from "@/lib/planner/derive";
import { track } from "@/lib/planner/analytics";
import { boardCells, TileFace } from "../book/Pages";
import { Chips, DryLine, Field, Ink, Paper, download, useBook } from "../ui";

// The steps with screens of their own.

function useAnswer<T>(path: string): [T[], (v: T[]) => void, boolean] {
  const { book, update } = useBook();
  return [list<T>(book, path), (v) => update((b) => set(b, path, v)), isDry(book, path)];
}

// ---------------------------------------------------------------- Chapter I

function Months() {
  const { book, update, photos, addPhoto } = useBook();
  const ms = months(book);
  const dry = isDry(book, "c1.months");
  const put = (i: number, m: Partial<Month>) =>
    update((b) => {
      const next = months(b).map((x) => ({ ...x }));
      next[i] = { ...next[i], ...m };
      if (!next[i].text) delete (next[i] as Partial<Month>).text;
      return set(b, "c1.months", next.some((x) => x.text || x.quiet || x.photo) ? next : []);
    });
  return (
    <Paper>
      {ms.map((m, i) => (
        <div key={i} className={i ? "pl-rowsep" : undefined} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <span className="serif" style={{ width: 82, flex: "none", fontSize: 16, lineHeight: "28px" }}>{MONTH_NAMES[i]}</span>
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
            {dry ? (m.text ? <DryLine path={`c1.months.${i}.text`} label={MONTH_NAMES[i]} lines={2} /> : <div className="pl-dry">{m.quiet ? "A quiet month." : ""}</div>) : (
              <Ink label={MONTH_NAMES[i]} value={m.text ?? ""} lines={2} placeholder={m.quiet ? "A quiet month." : "What happened?"} onChange={(v) => put(i, { text: v })} />
            )}
            {!dry && (
              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <button type="button" className="pl-link" style={{ fontWeight: 400, fontSize: 12 }} aria-pressed={!!m.quiet} onClick={() => put(i, { quiet: !m.quiet })}>{m.quiet ? "✓ A quiet month" : "A quiet month"}</button>
                <label className="pl-link" style={{ fontWeight: 400, fontSize: 12 }}>
                  {m.photo ? "Change photo" : "Add a photo"}
                  <input type="file" accept="image/*" className="pl-sr" onChange={async (e) => { const f = e.target.files?.[0]; if (f) put(i, { photo: await addPhoto(f) }); }} />
                </label>
                {m.photo && <button type="button" className="pl-link" style={{ fontWeight: 400, fontSize: 12, color: "var(--ink-3)" }} onClick={() => put(i, { photo: undefined })}>Remove photo</button>}
              </div>
            )}
          </div>
          {m.photo && photos[m.photo] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photos[m.photo]} alt={`Your photo for ${MONTH_NAMES[i]}`} style={{ width: 64, height: 52, objectFit: "cover", borderRadius: 2, flex: "none" }} />
          )}
        </div>
      ))}
    </Paper>
  );
}

function Remember() {
  const { book } = useBook();
  const [rem, setRem, dry] = useAnswer<Remembered>("c1.remember");
  const ms = months(book);
  const written = ms.map((m, i) => ({ i, m })).filter((x) => x.m.text);
  const put = (i: number, r: Partial<Remembered>) => setRem(withMoment(rem, i, r));
  if (dry) return (
    <Paper>
      {rem.map((r, i) => r?.text ? (
        <div key={i} className={i ? "pl-rowsep" : undefined} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {r.month != null && <span className="pl-sub">{MONTH_NAMES[r.month]}</span>}
          <DryLine path={`c1.remember.${i}.text`} label={`Moment ${i + 1}`} />
        </div>
      ) : null)}
    </Paper>
  );
  return (
    <Paper>
      {[0, 1, 2].map((i) => {
        const r = rem[i];
        const ideas = r?.month != null ? sentences(ms[r.month].text) : [];
        return (
          <div key={i} className={i ? "pl-rowsep" : undefined} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span className="pl-lbl">{["First", "Second", "Third"][i]}</span>
            {written.length > 0 && (
              <Chips label="Which month" options={written.map((x) => MONTH_SHORT[x.i])} value={r?.month != null ? MONTH_SHORT[r.month] : ""} onChange={(v) => put(i, { month: v ? MONTH_SHORT.indexOf(v as string) : null })} />
            )}
            {ideas.length > 1 && (
              <div className="pl-chips">{ideas.map((s) => <button key={s} type="button" className="pl-chip" style={{ fontSize: 12 }} onClick={() => put(i, { text: s })}>{shortLabel(s)}</button>)}</div>
            )}
            <Ink label={`Moment ${i + 1}`} value={r?.text ?? ""} placeholder="What happened" onChange={(v) => put(i, { text: v })} />
          </div>
        );
      })}
      {!written.length && <p className="pl-sub" style={{ margin: 0 }}>Your months are empty, so write the moments here directly.</p>}
    </Paper>
  );
}

function Whys() {
  const { book } = useBook();
  const [rem, setRem, dry] = useAnswer<Remembered>("c1.remember");
  const filled = rem.filter((r) => r?.text);
  if (!filled.length) return <Paper><p className="pl-sub" style={{ margin: 0 }}>Choose what you’ll remember in the step before, then come back.</p></Paper>;
  return (
    <Paper>
      {rem.map((r, i) => r?.text ? (
        <div key={i} className={i ? "pl-rowsep" : undefined} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="pl-quote">{r.month != null ? `${MONTH_SHORT[r.month]} · ` : ""}{current(book, `c1.remember.${i}.text`)}</span>
          {dry ? <DryLine path={`c1.remember.${i}.why`} label={`Why ${r.text} mattered`} lines={2} /> : <Ink label={`Why ${r.text} mattered`} value={r.why ?? ""} lines={2} placeholder="It mattered because…" onChange={(v) => setRem(rem.map((x, j) => (j === i ? { ...x, why: v } : x)))} />}
        </div>
      ) : null)}
    </Paper>
  );
}

// ---------------------------------------------------------------- Chapter II

function Values() {
  const { book } = useBook();
  const [vals, setVals, dry] = useAnswer<string>("c2.values");
  const [own, setOwn] = useAnswer<string>("c2.ownValues");
  const [adding, setAdding] = useState("");
  const moments = yearMoments(book);
  return (
    <Paper>
      {moments.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="pl-sub">From your year</span>
          <span className="pl-quote">{moments.join(" · ")}</span>
        </div>
      )}
      <span className="pl-flabel">Choose three to five, most important first ({vals.length} chosen)</span>
      <div className="pl-chips" role="group" aria-label="Values">
        {valueOptions(book).map((v) => {
          const n = vals.indexOf(v);
          return (
            <button key={v} type="button" className="pl-chip" aria-pressed={n >= 0} disabled={dry} onClick={() => setVals(n >= 0 ? vals.filter((x) => x !== v) : vals.length < 5 ? [...vals, v] : vals)}>
              {n >= 0 ? `${n + 1}  ` : ""}{v}
            </button>
          );
        })}
      </div>
      {!dry && (
        <form style={{ display: "flex", gap: 10, alignItems: "flex-end" }} onSubmit={(e) => { e.preventDefault(); const v = adding.trim(); if (v && !valueOptions(book).includes(v)) { setOwn([...own, v]); if (vals.length < 5) setVals([...vals, v]); } setAdding(""); }}>
          <div style={{ flex: 1 }}><Ink label="Add your own value" value={adding} onChange={(v) => setAdding(v.replace(/\n/g, ""))} placeholder="Add your own" /></div>
          <button type="submit" className="pl-link">Add</button>
        </form>
      )}
      {vals.length > 0 && vals.length < 3 && <p className="pl-sub" style={{ margin: 0 }}>Choose at least three.</p>}
    </Paper>
  );
}

// ---------------------------------------------------------------- Chapter III

function Work() {
  const { book, update } = useBook();
  const p = (k: string) => `c3.work.${k}`;
  const where = str(book, p("where"));
  const wi = WORK_Q.where.options.indexOf(where);
  const branch = wi >= 0 ? WORK_Q.byWhere[wi] : null;
  const matters = wi === 4 ? WORK_Q.mattersNotWorking : WORK_Q.matters;
  const dry = isDry(book, p("where"));
  const chip = (k: string, q: { q: string; options: string[] }, multi?: boolean, max?: number) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span className="pl-flabel">{q.q}</span>
      <Chips label={q.q} options={q.options} multi={multi} max={max} value={multi ? list<string>(book, p(k)) : str(book, p(k))} onChange={(v) => !dry && update((b) => set(b, p(k), v))} />
    </div>
  );
  return (
    <Paper>
      {chip("heading", WORK_Q.heading)}
      {chip("where", WORK_Q.where)}
      {branch && chip("changed", branch, true)}
      {where && chip("matters", matters, true, 2)}
      <Field path={p("w1")} label={wi === 4 ? "What fills your days" : "What do you spend your days doing?"} lines={2} />
      <Field path={p("w2")} label="Why that, and what do you get out of it?" lines={2} />
      <Field path={p("w3")} label="What does it give other people?" lines={2} />
    </Paper>
  );
}

// ---------------------------------------------------------------- Chapter IV

const TAGS = ["Work", "Moving", "Money", "Learning", "Home", "Spare time", "People", "Little things"];

function Three() {
  const { book, update } = useBook();
  const three = goals(book);
  const dry = isDry(book, "c4.three");
  const setThree = (v: Goal[]) => update((b) => chooseThree(b, v));
  const [own, setOwn] = useAnswer<Goal>("c4.own");
  const [title, setTitle] = useState("");
  const [tag, setTag] = useState("");
  const opts = threeOptions(book);
  const on = (g: Goal) => three.some((x) => x.title === g.title);
  const toggle = (g: Goal) => !dry && setThree(on(g) ? three.filter((x) => x.title !== g.title) : three.length < 3 ? [...three, g] : three);
  return (
    <Paper>
      <span className="pl-flabel">From what you wrote ({three.length} of 3)</span>
      {opts.length === 0 && <p className="pl-sub" style={{ margin: 0 }}>Chapter III gives you options here. You can write your own below.</p>}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {opts.map((g) => (
          <button key={g.title} type="button" aria-pressed={on(g)} onClick={() => toggle(g)} className="pl-chip" style={{ borderRadius: 8, display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 12px", whiteSpace: "normal" }}>
            <span className="serif" style={{ fontStyle: "italic", fontSize: 15.5 }}>{on(g) ? `${three.findIndex((x) => x.title === g.title) + 1}. ` : ""}{g.title}</span>
            <span style={{ fontSize: 11.5, opacity: 0.8, flex: "none" }}>{g.tag}</span>
          </button>
        ))}
      </div>
      {!dry && (
        <div className="pl-rowsep" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="pl-flabel">Or write your own</span>
          <Ink label="Your own goal" value={title} onChange={(v) => setTitle(v.replace(/\n/g, ""))} placeholder="e.g. Run a 10k by October" />
          <Chips label="Which part of life" options={TAGS} value={tag} onChange={(v) => setTag(v as string)} />
          <button type="button" className="pl-link" style={{ alignSelf: "flex-start" }} onClick={() => { const t = title.trim(); if (!t) return; const g = { title: t, tag: tag || "Purpose" }; setOwn([...own, g]); if (three.length < 3) setThree([...three, g]); setTitle(""); setTag(""); }}>Add it</button>
        </div>
      )}
      <p className="pl-sub" style={{ margin: 0 }}>Anything you don’t choose goes on page 19 as “Not this year”, for later.</p>
    </Paper>
  );
}

function KeepLeave() {
  const { book } = useBook();
  const [keep, setKeep, dry] = useAnswer<string>("c4.keep");
  const [leave, setLeave] = useAnswer<{ t: string; instead: string }>("c4.leave");
  const better = littleBetter(book);
  const worse = littleWorse(book);
  return (
    <Paper>
      <span className="pl-lbl">Keep doing</span>
      {better.length ? (
        <Chips label="Keep doing" multi options={better.map((l) => l.t)} value={keep} onChange={(v) => !dry && setKeep(v as string[])} />
      ) : <p className="pl-sub" style={{ margin: 0 }}>Nothing from the little things yet.</p>}
      <span className="pl-lbl" style={{ marginTop: 6 }}>Leave in 2026</span>
      {worse.length ? (
        <>
          <Chips label="Leave behind" multi max={3} options={worse.map((l) => l.t)} value={leave.map((l) => l.t)} onChange={(v) => !dry && setLeave((v as string[]).map((t) => leave.find((l) => l.t === t) ?? { t, instead: "" }))} />
          {leave.map((l, i) => (
            <div key={l.t} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span className="pl-sub pl-struck">{l.t}</span>
              {dry ? <div className="pl-dry">Instead, I’ll {l.instead}</div> : <Ink label={`Instead of ${l.t}, I’ll`} value={l.instead} placeholder="Instead, I’ll…" onChange={(v) => setLeave(leave.map((x, j) => (j === i ? { ...x, instead: v } : x)))} />}
            </div>
          ))}
        </>
      ) : <p className="pl-sub" style={{ margin: 0 }}>Nothing from the little things yet.</p>}
    </Paper>
  );
}

function Honest() {
  const { book, update } = useBook();
  const gs = goals(book);
  if (!gs.length) return <Paper><p className="pl-sub" style={{ margin: 0 }}>Choose your three first.</p></Paper>;
  return (
    <Paper>
      {gs.map((g, i) => {
        const score = Number(str(book, `c4.honest.${i}.score`));
        return (
          <div key={i} className={i ? "pl-rowsep" : undefined} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span className="serif" style={{ fontSize: 17 }}>{i + 1}. {g.title}</span>
            <Chips label={`How sure, out of 10: ${g.title}`} options={["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]} value={score ? String(score) : ""} onChange={(v) => !isDry(book, "c4.honest") && update((b) => set(b, `c4.honest.${i}.score`, v))} />
            {score > 0 && score < 7 && (
              <>
                <Field path={`c4.honest.${i}.smaller`} label="Below 7? Make it smaller, so it fits your real year" ph="e.g. Run twice a week, not every day" />
                {current(book, `c4.honest.${i}.smaller`).trim() && !isDry(book, "c4.three") && (
                  <button type="button" className="pl-link" style={{ alignSelf: "flex-start" }} onClick={() => update((b) => takeSmaller(b, i, current(b, `c4.honest.${i}.smaller`).trim()))}>
                    Use the smaller one
                  </button>
                )}
              </>
            )}
          </div>
        );
      })}
    </Paper>
  );
}

// ---------------------------------------------------------------- Chapter V

function Scenes() {
  const { book } = useBook();
  const [sc, setSc, dry] = useAnswer<Scene>("c5.scenes");
  const [own, setOwn] = useState("");
  const opts = sceneOptions(book);
  const groups = [...new Set(opts.map((o) => o.group))];
  const on = (s: Scene) => sc.some((x) => x.full === s.full);
  return (
    <Paper>
      <span className="pl-flabel">{sc.length} of 6 chosen</span>
      {groups.map((g) => (
        <div key={g} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="pl-sub">{g}</span>
          <div className="pl-chips">
            {opts.filter((o) => o.group === g).map((o) => (
              <button key={o.full} type="button" className="pl-chip" aria-pressed={on(o)} title={o.full} disabled={dry} onClick={() => setSc(on(o) ? sc.filter((x) => x.full !== o.full) : sc.length < 6 ? [...sc, o] : sc)}>{o.words}</button>
            ))}
          </div>
        </div>
      ))}
      {!opts.length && <p className="pl-sub" style={{ margin: 0 }}>Your weekday and the rest of your life in Chapter III give you scenes here. You can write your own below.</p>}
      {!dry && (
        <div className="pl-rowsep" style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
          <div style={{ flex: 1 }}><Ink label="A scene of your own" value={own} onChange={(v) => setOwn(v.replace(/\n/g, ""))} placeholder="A scene of your own" /></div>
          <button type="button" className="pl-link" onClick={() => { const t = own.trim(); if (t && sc.length < 6) setSc([...sc, { words: shortLabel(t), full: t, group: "Your own" }]); setOwn(""); }}>Add</button>
        </div>
      )}
      {sc.length > 0 && (
        <div className="pl-rowsep" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="pl-flabel">The words on each tile (keep them short)</span>
          {sc.map((s, i) => (
            dry ? <div key={i} className="pl-dry">{s.words}</div> :
            <Ink key={i} label={`Tile ${i + 1} words`} value={s.words} onChange={(v) => setSc(sc.map((x, j) => (j === i ? { ...x, words: v.replace(/\n/g, "").slice(0, 48) } : x)))} />
          ))}
        </div>
      )}
    </Paper>
  );
}

function WorkTiles() {
  const { book } = useBook();
  const [wk, setWk, dry] = useAnswer<{ words: string; goal: number }>("c5.work");
  const gs = goals(book);
  if (!gs.length) return <Paper><p className="pl-sub" style={{ margin: 0 }}>Choose your three in Chapter IV first.</p></Paper>;
  return (
    <Paper>
      {[0, 1].map((i) => {
        const w = wk[i];
        return (
          <div key={i} className={i ? "pl-rowsep" : undefined} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span className="pl-lbl">Work tile {i + 1}</span>
            <Chips label={`Which of your three, tile ${i + 1}`} options={gs.map((g) => g.title)} value={w ? gs[w.goal]?.title ?? "" : ""} onChange={(v) => {
              if (dry) return;
              const goal = gs.findIndex((g) => g.title === v);
              const next = [0, 1].map((j) => wk[j] ?? { words: "", goal: -1 });
              next[i] = { goal, words: next[i].words || shortLabel(current(book, `c4.plan.${goal}.week`)) };
              setWk(next.filter((x) => x.goal >= 0 || x.words));
            }} />
            {w && (dry ? <div className="pl-dry">{w.words}</div> : <Ink label={`Work tile ${i + 1} words`} value={w.words} placeholder="Me, doing the ordinary weekly bit" onChange={(v) => setWk(wk.map((x, j) => (j === i ? { ...x, words: v.replace(/\n/g, "").slice(0, 48) } : x)))} />)}
          </div>
        );
      })}
    </Paper>
  );
}

const COLOURS = [{ id: "paper", label: "Paper" }, { id: "sage", label: "Sage" }, { id: "amber", label: "Amber" }, { id: "dark", label: "Cocoa" }];

function Tiles() {
  const { book, photos, addPhoto } = useBook();
  const [ts, setTs, dry] = useAnswer<Tile>("c5.tiles");
  const cells = [...scenes(book).map((s) => s.words), ...workTiles(book).map((w) => w.words)];
  const put = (i: number, t: Tile) => {
    const next = Array.from({ length: Math.max(ts.length, i + 1) }, (_, j) => ts[j] ?? { kind: "words", colour: "paper" });
    next[i] = t;
    setTs(next);
  };
  if (!cells.length) return <Paper><p className="pl-sub" style={{ margin: 0 }}>Pick your scenes first.</p></Paper>;
  return (
    <Paper>
      {cells.map((words, i) => {
        const t = ts[i] ?? { kind: "words", colour: "paper" };
        return (
          <div key={i} className={i ? "pl-rowsep" : undefined} style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <TileFace tile={t} words={words} photoUrl={t.photo ? photos[t.photo] : undefined} size={92} />
            {!dry && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
                <Chips label={`Colour for ${words}`} options={COLOURS.map((c) => c.label)} value={t.kind === "words" ? COLOURS.find((c) => c.id === t.colour)?.label ?? "" : ""} onChange={(v) => put(i, { kind: "words", colour: COLOURS.find((c) => c.label === v)?.id ?? "paper" })} />
                <label className="pl-link" style={{ fontSize: 12.5 }}>
                  {t.kind === "own" ? "Change your photo" : "Use a photo of your own"}
                  <input type="file" accept="image/*" className="pl-sr" onChange={async (e) => { const f = e.target.files?.[0]; if (f) put(i, { kind: "own", photo: await addPhoto(f) }); }} />
                </label>
              </div>
            )}
          </div>
        );
      })}
      <p className="pl-sub" style={{ margin: 0 }}>Photos stay on this device, made smaller first. Use your own, not ones from the internet.</p>
    </Paper>
  );
}

function Backs() {
  const { book } = useBook();
  const cells = boardCells(book).filter((c): c is NonNullable<typeof c> => !!c && !!c.words);
  if (!cells.length) return <Paper><p className="pl-sub" style={{ margin: 0 }}>Pick your scenes first.</p></Paper>;
  return (
    <Paper>
      {cells.map((c, i) => (
        <div key={i} className={i ? "pl-rowsep" : undefined} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="serif" style={{ fontSize: 16 }}>{c.words}</span>
          <span className="pl-sub">On the back: “{c.full}”</span>
          {c.goal != null && c.goal >= 0 && (
            <span className="pl-quote">When {current(book, `c4.plan.${c.goal}.when`) || "…"}, I’ll {current(book, `c4.plan.${c.goal}.ill`) || "…"}</span>
          )}
        </div>
      ))}
      <p className="pl-sub" style={{ margin: 0 }}>Page 24 prints the backs mirrored, so each sits behind its tile.</p>
    </Paper>
  );
}

export function Board({ size }: { size?: "small" }) {
  const { book, photos } = useBook();
  const cells = boardCells(book);
  return (
    <div className="pl-board" style={size ? { maxWidth: 300 } : undefined}>
      {cells.map((c, i) =>
        c === null ? (
          <div key={i} className="pl-tile pl-tile--year"><p>{book.year}</p></div>
        ) : c.words ? (
          <div key={i} className="pl-tile" data-photo={c.tile?.kind === "own" && c.tile.photo && photos[c.tile.photo] ? "true" : undefined} style={{ background: c.tile?.kind === "own" && c.tile.photo && photos[c.tile.photo] ? `#5a4632 url(${photos[c.tile.photo]}) center/cover` : ({ sage: "#74876a", amber: "#c98a4b", dark: "#3b2a22" } as Record<string, string>)[c.tile?.colour ?? ""] ?? "#efe6d3", color: c.tile?.colour === "dark" || c.tile?.colour === "sage" ? "#f6efe0" : "#1f1a14" }}>
            <p>{c.words}</p>
          </div>
        ) : (
          <div key={i} className="pl-tile" style={{ border: "1px dashed rgba(240,226,200,.3)", boxShadow: "none" }} />
        ),
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Chapter VI

function Corner() {
  const { book, update } = useBook();
  const none = book.answers["c6.corner.none"] === true;
  const dry = isDry(book, "c6.corner");
  return (
    <Paper>
      {!none ? (
        <>
          <Field path="c6.corner.name" label="Who" ph="A first name is enough" />
          <span className="pl-flabel">What you’ll ask them</span>
          <Chips label="What you’ll ask them" multi options={ASKS} value={list<string>(book, "c6.corner.asks")} onChange={(v) => !dry && update((b) => set(b, "c6.corner.asks", v))} />
          <Field path="c6.corner.when" label="When you’ll tell them" ph="e.g. at Sunday lunch" />
          <p className="pl-sub" style={{ margin: 0 }}>Tell them yourself. Arbor never contacts anyone.</p>
        </>
      ) : (
        <Field path="c6.corner.findBy" label="Nobody comes to mind yet. I’ll think of someone by" ph="e.g. the end of January" />
      )}
      {!dry && (
        <button type="button" className="pl-link" style={{ alignSelf: "flex-start", fontWeight: 400 }} onClick={() => update((b) => set(b, "c6.corner.none", none ? undefined : true))}>
          {none ? "I do have someone" : "Nobody comes to mind yet"}
        </button>
      )}
    </Paper>
  );
}

function Dates() {
  const { book, update } = useBook();
  const ds = plannerDates(book);
  const [extra, setExtra] = useAnswer<{ date: string; label: string }>("c6.dates.extra");
  const toggle = (k: string, label: string) => (
    <label style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14, color: "var(--ink-2)" }}>
      <input type="checkbox" checked={book.answers[k] !== false} onChange={(e) => update((b) => set(b, k, e.target.checked ? undefined : false))} />
      {label}
    </label>
  );
  return (
    <Paper>
      <span className="pl-lbl">Your check-ins</span>
      {toggle("c6.dates.seasons", "Season check-ins: March, September, December")}
      <span className="pl-lbl" style={{ marginTop: 6 }}>Dates that matter to you</span>
      {[...extra, { date: "", label: "" }].slice(0, 8).map((d, i) => (
        <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
          <input type="date" aria-label={`Date ${i + 1}`} value={d.date} min={`${book.year}-01-01`} max={`${book.year}-12-31`} onChange={(e) => { const n = [...extra]; n[i] = { ...d, date: e.target.value }; setExtra(n.filter((x) => x.date || x.label)); }} style={{ font: "inherit", fontSize: 13, padding: "4px 6px", border: "1px solid rgba(60,45,30,.3)", borderRadius: 6, background: "transparent", color: "var(--ink)" }} />
          <div style={{ flex: 1 }}><Ink label={`What’s on date ${i + 1}`} value={d.label} placeholder="e.g. Mum’s birthday" onChange={(v) => { const n = [...extra]; n[i] = { ...d, label: v.replace(/\n/g, "") }; setExtra(n.filter((x) => x.date || x.label)); }} /></div>
        </div>
      ))}
      <div className="pl-rowsep" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span className="pl-flabel">{ds.length} dates go in your calendar</span>
        {ds.slice(0, 12).map((d) => <span key={d.key} className="pl-sub">{d.date.split("-").reverse().join("/")} · {d.title}</span>)}
      </div>
      <button type="button" className="pl-btn pl-btn--main pl-btn--small" style={{ alignSelf: "flex-start", background: "var(--rust)", color: "var(--page)" }} onClick={() => { download(new Blob([icsFile(book)], { type: "text/calendar" }), `arbor-${book.year}.ics`); track({ name: "planner_output", params: { output: "calendar" } }); }}>
        Add to my calendar
      </button>
      <p className="pl-sub" style={{ margin: 0 }}>A calendar file made on this device. Adding it again updates the same dates.</p>
    </Paper>
  );
}

function Across() {
  const { book } = useBook();
  const rows = acrossLife(book);
  return (
    <Paper>
      {rows.map((r) => (
        <div key={r.id} style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
          <span style={{ width: 104, flex: "none", fontSize: 13, color: "var(--ink-2)" }}>{r.name}{r.star ? " ★" : ""}<br /><span style={{ color: "var(--rust)", letterSpacing: 2, fontSize: 11 }}>{"●".repeat(r.weight)}{"○".repeat(4 - r.weight)}</span></span>
          <span className="serif" style={{ fontStyle: "italic", fontSize: 14.5, lineHeight: 1.45 }}>{r.line}</span>
        </div>
      ))}
      {quietThisYear(rows) && <p className="pl-sub" style={{ margin: 0 }}>{quietThisYear(rows)}</p>}
      <Field path="c6.pull" label="Is anything pulling against each other? How will you handle it?" lines={2} />
    </Paper>
  );
}

function Further() {
  const { book, update } = useBook();
  const gs = goals(book);
  const tell = list<string>(book, "c6.tellMe");
  const rows = acrossLife(book).filter((r) => r.star);
  const apps = rows.length ? rows : LIFE.slice(0, 3).map((l) => ({ id: l.id, name: l.name, goal: undefined }));
  return (
    <Paper>
      {apps.map((r) => {
        const app = LIFE.find((l) => l.id === r.id)!.app;
        const on = tell.includes(app);
        return (
          <div key={r.id} style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 14, fontWeight: 500 }}>{app}, for {r.name.toLowerCase()}</span>
              {r.goal && <span className="pl-sub">For “{r.goal}”</span>}
            </span>
            <button type="button" className="pl-chip" aria-pressed={on} onClick={() => { update((b) => set(b, "c6.tellMe", on ? tell.filter((x) => x !== app) : [...tell, app])); if (!on) track({ name: "planner_tell_me", params: { app } }); }}>{on ? "✓ Tell me" : "Tell me"}</button>
          </div>
        );
      })}
      {!gs.length && <p className="pl-sub" style={{ margin: 0 }}>Choose your three in Chapter IV to see which guides fit.</p>}
      <p className="pl-sub" style={{ margin: 0 }}>{LIFE_APPS_NOTE}</p>
    </Paper>
  );
}

export function CustomStep({ kind }: { kind: Custom }) {
  switch (kind) {
    case "months": return <Months />;
    case "remember": return <Remember />;
    case "whys": return <Whys />;
    case "values": return <Values />;
    case "work": return <Work />;
    case "three": return <Three />;
    case "keepLeave": return <KeepLeave />;
    case "honest": return <Honest />;
    case "scenes": return <Scenes />;
    case "workTiles": return <WorkTiles />;
    case "tiles": return <Tiles />;
    case "backs": return <Backs />;
    case "board": return <Board />;
    case "corner": return <Corner />;
    case "dates": return <Dates />;
    case "across": return <Across />;
    case "further": return <Further />;
  }
}

