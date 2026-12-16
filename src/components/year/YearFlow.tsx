"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDraft } from "@/lib/year/useDraft";
import { AREAS, AREA_BY_ID, type AreaId } from "@/lib/year/areas";
import { seasonOf } from "@/lib/year/calendar";
import {
  MAX_SEEDS_PER_AREA,
  TOTAL_SEEDS,
  loadDraft,
  newDraft,
  scoredAll,
  seedsUsed,
  storeDraft,
  type Intention,
  type IntentionKind,
  type YearDraft,
} from "@/lib/year/draft";
import { focusAreas } from "@/lib/year/result";
import { track, trackStep, type YearStep } from "@/lib/year/analytics";
import { cardDataFrom, fetchCard, shareOrSave } from "@/lib/year/share";
import { BranchProgress, GuideSays } from "./YearChrome";
import { Motif } from "./Motif";
import { YearTree } from "./YearTree";

// Steps 1 to 5 of Arbor Year (docs/arbor-year.md §3): one question a screen,
// the guide asking it, every answer kept in the browser as it's given.

type Screen =
  | { kind: "scores" }
  | { kind: "tree" }
  | { kind: "seeds" }
  | { kind: "vision"; area: AreaId }
  | { kind: "board" }
  | { kind: "intention"; area: AreaId }
  | { kind: "seasons"; area: AreaId };

function keyOf(s: Screen): string {
  return "area" in s ? `${s.kind}:${s.area}` : s.kind;
}

function screensFor(draft: YearDraft): Screen[] {
  const focus = focusAreas(draft.scores, draft.seeds);
  const withIntention = focus.filter((a) => (draft.intentions[a]?.text ?? "").trim());
  return [
    { kind: "scores" },
    { kind: "tree" },
    { kind: "seeds" },
    ...focus.map((area) => ({ kind: "vision" as const, area })),
    { kind: "board" },
    ...focus.map((area) => ({ kind: "intention" as const, area })),
    ...withIntention.map((area) => ({ kind: "seasons" as const, area })),
  ];
}

const SECTION: Record<Screen["kind"], number> = { scores: 0, tree: 0, seeds: 1, vision: 2, board: 2, intention: 3, seasons: 4 };

function guideName(area: AreaId): string {
  const a = AREA_BY_ID[area];
  return `${a.appName}, your ${a.guide.toLowerCase()}`;
}

const PLANNER: AreaId = "organisation";

const KINDS: { id: IntentionKind; label: string; hint: string }[] = [
  { id: "rhythm", label: "Something regular", hint: "Run three times a week" },
  { id: "trip", label: "Something with a date", hint: "A trip, a race, a wedding" },
  { id: "count", label: "A number to reach", hint: "Save £3,000, read 20 books" },
  { id: "project", label: "A piece of work", hint: "Launch my side project" },
];

const SCORE_WORDS = ["", "Needs care", "Needs care", "Room to grow", "Room to grow", "Getting there", "Getting there", "Good", "Good", "Thriving", "Thriving"];

export function YearFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const draft = useDraft();
  const [busy, setBusy] = useState(false);
  const headingRef = useRef<HTMLDivElement>(null);
  const lastStep = useRef<string>("");
  const started = useRef(false);
  const fresh = params.get("new") === "1";

  // Start a draft when there's none, or when ?new=1 asks to start again.
  useEffect(() => {
    if (draft === undefined) return;
    if (fresh) {
      storeDraft(newDraft());
      router.replace("/year/start");
      return;
    }
    if (draft === null) storeDraft(newDraft());
    if (!started.current) {
      started.current = true;
      track({ name: "year_start", params: { resumed: !!draft && draft.at !== "scores" } });
    }
  }, [draft, fresh, router]);

  const screens = useMemo(() => (draft ? screensFor(draft) : []), [draft]);
  // Where they are is part of the draft, so coming back resumes there.
  const found = draft ? screens.findIndex((s) => keyOf(s) === draft.at) : -1;
  // Back from the result ("Change something"): the last screen, so every answer is a Back away.
  const index = found >= 0 ? found : draft?.at === "result" ? Math.max(0, screens.length - 1) : 0;
  const screen = screens[index];

  const update = useCallback((fn: (d: YearDraft) => YearDraft) => {
    const d = loadDraft();
    if (d) storeDraft(fn(d));
  }, []);

  const go = useCallback(
    (i: number) => {
      const target = screens[i];
      if (target) update((d) => ({ ...d, at: keyOf(target) }));
    },
    [screens, update],
  );

  // Step analytics, and moving focus to the new question for screen readers.
  useEffect(() => {
    if (!screen) return;
    const key = keyOf(screen);
    if (lastStep.current === key) return;
    lastStep.current = key;
    trackStep(screen.kind as YearStep);
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [screen]);

  // Where people leave: when the page is hidden mid-flow.
  useEffect(() => {
    if (!screen) return;
    const onHide = () => {
      if (document.visibilityState === "hidden") track({ name: "year_leave", params: { step: screen.kind as YearStep } });
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [screen]);

  if (!draft || !screen || fresh) {
    return <div className="min-h-[100svh]" aria-busy="true" />;
  }

  const isLast = index >= screens.length - 1;
  const next = () => {
    if (isLast) {
      update((d) => ({ ...d, at: "result" }));
      router.push("/year/result");
      return;
    }
    go(index + 1);
  };
  const back = () => (index === 0 ? router.push("/year") : go(index - 1));
  const skip = () => {
    track({ name: "year_skip", params: { step: screen.kind as YearStep } });
    next();
  };

  const seededParts = AREAS.filter((a) => (draft.seeds[a.id] ?? 0) > 0).length;
  const canContinue = screen.kind === "scores" ? scoredAll(draft) : screen.kind === "seeds" ? seededParts !== 1 : true;
  const sectionScreens = screens.filter((s) => SECTION[s.kind] === SECTION[screen.kind]);
  const fraction = sectionScreens.findIndex((s) => keyOf(s) === keyOf(screen)) / Math.max(1, sectionScreens.length);

  return (
    <main className="mx-auto flex min-h-[100svh] w-full max-w-xl flex-col px-5 pb-28 pt-5 sm:px-6">
      <header className="flex items-center gap-4">
        <button type="button" onClick={back} className="year-icon-button" aria-label="Back">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div className="flex-1">
          <BranchProgress section={SECTION[screen.kind]} fraction={fraction} />
        </div>
        {screen.kind !== "scores" && (
          <button type="button" onClick={skip} className="min-h-11 px-2 text-sm font-medium text-fg-2 underline-offset-4 hover:underline">
            Skip
          </button>
        )}
      </header>

      <div ref={headingRef} tabIndex={-1} className="mt-7 outline-none" key={keyOf(screen)}>
        {screen.kind === "scores" && <ScoresScreen draft={draft} update={update} />}
        {screen.kind === "tree" && <TreeScreen draft={draft} />}
        {screen.kind === "seeds" && <SeedsScreen draft={draft} update={update} />}
        {screen.kind === "vision" && <VisionScreen draft={draft} area={screen.area} update={update} />}
        {screen.kind === "board" && <BoardScreen draft={draft} busy={busy} setBusy={setBusy} />}
        {screen.kind === "intention" && <IntentionScreen draft={draft} area={screen.area} update={update} />}
        {screen.kind === "seasons" && <SeasonsScreen draft={draft} area={screen.area} update={update} />}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-bg/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <button type="button" onClick={next} disabled={!canContinue} className="ui-primary year-primary w-full disabled:cursor-not-allowed">
            {isLast ? "See my year" : "Continue"}
          </button>
        </div>
        {!canContinue && (
          <p className="mx-auto mt-2 max-w-xl text-center text-xs text-fg-2">
            {screen.kind === "scores" ? "Move each slider to carry on. There are no wrong answers." : "Plant in one more part to carry on."}
          </p>
        )}
      </div>
    </main>
  );
}

type Update = (fn: (d: YearDraft) => YearDraft) => void;

// ── 1 · Where you are now ──────────────────────────────────────────────────

function ScoresScreen({ draft, update }: { draft: YearDraft; update: Update }) {
  return (
    <section aria-labelledby="q-scores">
      <GuideSays area={PLANNER} name={guideName(PLANNER)}>
        <span id="q-scores">How&apos;s each part of your life right now?</span>
      </GuideSays>
      <p className="mt-3 text-sm text-fg-2">1 is &ldquo;needs care&rdquo;, 10 is &ldquo;thriving&rdquo;. Go with your first feeling.</p>
      <ul className="mt-6 grid gap-3">
        {AREAS.map((area) => {
          const value = draft.scores[area.id];
          const id = `score-${area.id}`;
          return (
            <li key={area.id} className="rounded-2xl border border-line bg-surface/60 p-4" style={{ borderLeft: `6px solid ${area.colour}` }}>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={id} className="text-base font-semibold">{area.label}</label>
                <span className="text-sm font-medium text-fg-2" aria-hidden="true">
                  {value ? `${value} · ${SCORE_WORDS[value]}` : "Not yet"}
                </span>
              </div>
              <input
                id={id}
                type="range"
                min={1}
                max={10}
                step={1}
                value={value ?? 5}
                data-unset={value ? undefined : "true"}
                aria-valuetext={value ? `${value}, ${SCORE_WORDS[value]}` : "Not answered"}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  update((d) => ({ ...d, scores: { ...d.scores, [area.id]: n } }));
                }}
                onClick={(e) => {
                  // A tap on the middle (5) still counts as an answer.
                  const n = Number((e.target as HTMLInputElement).value);
                  update((d) => (d.scores[area.id] ? d : { ...d, scores: { ...d.scores, [area.id]: n } }));
                }}
                onKeyUp={(e) => {
                  const n = Number((e.target as HTMLInputElement).value);
                  update((d) => (d.scores[area.id] ? d : { ...d, scores: { ...d.scores, [area.id]: n } }));
                }}
                className="year-range mt-3 w-full"
                style={{ ["--range-colour" as string]: area.id === "health" ? "#9DBF00" : area.colour }}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function TreeScreen({ draft }: { draft: YearDraft }) {
  return (
    <section aria-labelledby="q-tree">
      <GuideSays area={PLANNER} name={guideName(PLANNER)} face="happy">
        <span id="q-tree">Here&apos;s your year, as it stands.</span>
      </GuideSays>
      <div className="year-grow mt-8 flex justify-center">
        <YearTree scores={draft.scores} size={300} labels />
      </div>
      <p className="mx-auto mt-4 max-w-sm text-center text-fg-2">
        Longer branches are the parts going well. The shorter ones are where there&apos;s room to grow. Next, you choose where to grow.
      </p>
    </section>
  );
}

// ── 2 · Plant your seeds ───────────────────────────────────────────────────

function SeedsScreen({ draft, update }: { draft: YearDraft; update: Update }) {
  const used = seedsUsed(draft);
  const left = TOTAL_SEEDS - used;
  // Each tap works from the latest draft, so quick taps never lose a seed.
  const plant = (id: AreaId, change: 1 | -1) =>
    update((d) => {
      const n = (d.seeds[id] ?? 0) + change;
      if (n < 0 || n > MAX_SEEDS_PER_AREA || (change > 0 && seedsUsed(d) >= TOTAL_SEEDS)) return d;
      return { ...d, seeds: { ...d.seeds, [id]: n } };
    });
  const parts = AREAS.filter((a) => (draft.seeds[a.id] ?? 0) > 0).length;
  return (
    <section aria-labelledby="q-seeds">
      <GuideSays area={PLANNER} name={guideName(PLANNER)}>
        <span id="q-seeds">You have 12 seeds. Plant them where you want this year to grow.</span>
      </GuideSays>
      <p className="mt-4 text-sm font-medium" aria-live="polite">
        {left === 0 ? "All 12 planted." : `${left} of 12 seeds left.`}{" "}
        <span className="text-fg-2">Up to 5 in one part, and at least 2 parts.</span>
      </p>
      <ul className="mt-5 grid grid-cols-2 gap-3">
        {AREAS.map((area) => {
          const n = draft.seeds[area.id] ?? 0;
          return (
            <li key={area.id} className="flex flex-col rounded-2xl border border-line bg-surface/60 p-3">
              <button
                type="button"
                onClick={() => plant(area.id, 1)}
                disabled={left === 0 || n >= MAX_SEEDS_PER_AREA}
                className="flex min-h-16 flex-1 flex-col items-start rounded-xl text-left disabled:cursor-default"
                aria-label={`Plant a seed in ${area.label}. ${n} planted.`}
              >
                <span className="font-semibold">{area.label}</span>
                <span className="mt-2 flex gap-1" aria-hidden="true">
                  {Array.from({ length: MAX_SEEDS_PER_AREA }).map((_, i) => (
                    <span key={i} className={`year-seed ${i < n ? "year-seed--planted" : ""}`} style={{ background: i < n ? area.colour : undefined, borderColor: i < n ? area.ink : undefined }} />
                  ))}
                </span>
              </button>
              {n > 0 && (
                <button type="button" onClick={() => plant(area.id, -1)} className="mt-2 min-h-11 self-start text-sm font-medium text-fg-2 underline underline-offset-4">
                  Take one back
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {used > 0 && parts < 2 && <p className="mt-4 text-sm text-fg-2">Plant in one more part too. A year is never only one thing.</p>}
    </section>
  );
}

// ── 3 · Vision board ───────────────────────────────────────────────────────

function VisionScreen({ draft, area, update }: { draft: YearDraft; area: AreaId; update: Update }) {
  const a = AREA_BY_ID[area];
  const pick = draft.vision[area] ?? { words: [], images: [] };
  const [own, setOwn] = useState("");
  // Every change works from the latest draft, so quick taps never lose a pick.
  const change = (fn: (p: typeof pick) => typeof pick) =>
    update((d) => ({ ...d, vision: { ...d.vision, [area]: fn(d.vision[area] ?? { words: [], images: [] }) } }));
  const toggle = (list: string[], item: string) =>
    list.includes(item) ? list.filter((x) => x !== item) : list.length < 3 ? [...list, item] : list;
  const toggleWord = (w: string) => change((p) => ({ ...p, words: toggle(p.words, w) }));
  const toggleImage = (id: string) => change((p) => ({ ...p, images: toggle(p.images, id) }));
  const words = [...a.words, ...pick.words.filter((w) => !a.words.includes(w))];

  return (
    <section aria-labelledby={`q-vision-${area}`}>
      <GuideSays area={area} name={guideName(area)}>
        <span id={`q-vision-${area}`}>What does {a.label.toLowerCase()} going well this year feel like?</span>
      </GuideSays>
      <h2 className="mt-6 text-sm font-semibold">Pick 3 words <span className="font-normal text-fg-2">({pick.words.length} of 3)</span></h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {words.map((w) => {
          const on = pick.words.includes(w);
          return (
            <button
              key={w}
              type="button"
              aria-pressed={on}
              onClick={() => toggleWord(w)}
              className="year-chip"
              style={on ? { background: a.colour, color: a.onColour, borderColor: a.colour } : undefined}
            >
              {w}
            </button>
          );
        })}
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const w = own.trim().slice(0, 32);
          if (!w) return;
          change((p) => (p.words.length >= 3 || p.words.includes(w) ? p : { ...p, words: [...p.words, w] }));
          setOwn("");
        }}
      >
        <label htmlFor={`own-${area}`} className="sr-only">Your own word</label>
        <input id={`own-${area}`} value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Or your own word" className="ui-field" maxLength={32} />
        <button type="submit" className="ui-secondary shrink-0" disabled={pick.words.length >= 3}>Add</button>
      </form>

      <h2 className="mt-7 text-sm font-semibold">And up to 3 pictures <span className="font-normal text-fg-2">({pick.images.length} of 3)</span></h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {a.motifs.map((m) => {
          const on = pick.images.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggleImage(m.id)}
              className="year-tile"
              style={on ? { outline: `3px solid ${a.ink}`, outlineOffset: 2 } : undefined}
            >
              <Motif shape={m.shape} colour={a.colour} ink={a.ink} className="aspect-[4/3] w-full" />
              <span className="flex items-center justify-between px-3 py-2 text-sm font-medium">
                {m.caption}
                {on && <span aria-hidden="true">✓</span>}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function BoardScreen({ draft, busy, setBusy }: { draft: YearDraft; busy: boolean; setBusy: (b: boolean) => void }) {
  const focus = focusAreas(draft.scores, draft.seeds);
  const tiles = focus.flatMap((area) => (draft.vision[area]?.images ?? []).map((id) => ({ area, id })));
  const words = focus.flatMap((area) => (draft.vision[area]?.words ?? []).map((w) => ({ area, w })));
  const [error, setError] = useState("");
  return (
    <section aria-labelledby="q-board">
      <GuideSays area={PLANNER} name={guideName(PLANNER)} face="happy">
        <span id="q-board">Here&apos;s your year, going well.</span>
      </GuideSays>
      {tiles.length + words.length === 0 ? (
        <p className="mt-6 text-fg-2">Nothing picked yet, and that&apos;s fine. You can go back and add some, or carry on.</p>
      ) : (
        <div className="mt-6 rounded-3xl border border-line bg-surface/60 p-3">
          <div className="grid grid-cols-3 gap-2">
            {tiles.map(({ area, id }) => {
              const a = AREA_BY_ID[area];
              const m = a.motifs.find((x) => x.id === id);
              return m ? <Motif key={id} shape={m.shape} colour={a.colour} ink={a.ink} className="aspect-square w-full rounded-xl" label={m.caption} /> : null;
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {words.map(({ area, w }) => (
              <span key={`${area}-${w}`} className="rounded-full px-3 py-1 text-sm font-medium" style={{ background: AREA_BY_ID[area].colour, color: AREA_BY_ID[area].onColour }}>{w}</span>
            ))}
          </div>
        </div>
      )}
      {tiles.length + words.length > 0 && (
        <button
          type="button"
          className="ui-secondary mt-4 w-full"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              const blob = await fetchCard(cardDataFrom(draft, "board"));
              const how = await shareOrSave(blob, "my-year-board.png");
              if (how !== "cancelled") track({ name: "year_share", params: { format: "board", method: how } });
            } catch {
              setError("We couldn't make the image just now. Try again in a moment.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Making your board…" : "Save my board as an image"}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </section>
  );
}

// ── 4 · One intention each ─────────────────────────────────────────────────

function IntentionScreen({ draft, area, update }: { draft: YearDraft; area: AreaId; update: Update }) {
  const a = AREA_BY_ID[area];
  const it: Intention = draft.intentions[area] ?? { text: "", kind: null };
  const set = (patch: Partial<Intention>) =>
    update((d) => ({ ...d, intentions: { ...d.intentions, [area]: { ...(d.intentions[area] ?? { text: "", kind: null }), ...patch } } }));
  const words = draft.vision[area]?.words ?? [];
  const id = `intention-${area}`;
  const { from, to } = draft.period;
  return (
    <section aria-labelledby={`q-${id}`}>
      <GuideSays area={area} name={guideName(area)}>
        <span id={`q-${id}`}>One thing for {a.label.toLowerCase()} this year. What would make it a good one?</span>
      </GuideSays>
      {words.length > 0 && <p className="mt-3 text-sm text-fg-2">You picked: {words.join(", ")}.</p>}
      <label htmlFor={id} className="ui-label mt-6 block">By {draft.period.endMonth}, I want to…</label>
      <textarea
        id={id}
        value={it.text}
        onChange={(e) => set({ text: e.target.value.slice(0, 200) })}
        rows={3}
        maxLength={200}
        className="ui-field mt-2 resize-none text-lg"
        placeholder={KINDS.find((k) => k.id === (it.kind ?? "project"))?.hint ?? ""}
      />

      <fieldset className="mt-6">
        <legend className="ui-label">Is this…</legend>
        <div className="mt-2 grid gap-2">
          {KINDS.map((k) => {
            const on = it.kind === k.id;
            return (
              <label key={k.id} className={`year-option ${on ? "year-option--on" : ""}`}>
                <input type="radio" name={`kind-${area}`} value={k.id} checked={on} onChange={() => set({ kind: k.id })} className="sr-only" />
                <span className="font-semibold">{k.label}</span>
                <span className="text-sm text-fg-2">{k.hint}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {it.kind === "trip" && (
        <div className="mt-5 grid gap-4">
          <div>
            <label htmlFor={`${id}-date`} className="ui-label">When is it?</label>
            <input id={`${id}-date`} type="date" min={from} max={to} value={it.date ?? ""} onChange={(e) => set({ date: e.target.value || undefined })} className="ui-field mt-2" />
          </div>
          <BudgetField id={id} value={it.budget} onChange={(budget) => set({ budget })} />
        </div>
      )}
      {it.kind === "count" && (
        <div className="mt-5 grid grid-cols-[1fr_1.4fr] gap-3">
          <div>
            <label htmlFor={`${id}-target`} className="ui-label">The number</label>
            <input id={`${id}-target`} inputMode="decimal" type="number" min={1} value={it.target ?? ""} onChange={(e) => set({ target: Number(e.target.value) || undefined })} className="ui-field mt-2" />
          </div>
          <div>
            <label htmlFor={`${id}-unit`} className="ui-label">Of what?</label>
            <input id={`${id}-unit`} value={it.unit ?? ""} onChange={(e) => set({ unit: e.target.value.slice(0, 24) })} placeholder="books, £, km" className="ui-field mt-2" />
          </div>
        </div>
      )}
      {it.kind === "rhythm" && (
        <div className="mt-5">
          <p className="ui-label" id={`${id}-times`}>How many times a week?</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-labelledby={`${id}-times`}>
            {[1, 2, 3, 4, 5, 7].map((n) => (
              <button key={n} type="button" aria-pressed={it.timesPerWeek === n} onClick={() => set({ timesPerWeek: n })} className="year-chip min-w-12">
                {n === 7 ? "Every day" : n}
              </button>
            ))}
          </div>
        </div>
      )}
      {it.kind === "project" && (
        <div className="mt-5">
          <BudgetField id={id} value={it.budget} onChange={(budget) => set({ budget })} />
        </div>
      )}
      <p className="mt-6 text-xs text-fg-2">This stays on this device unless you save your year. It&apos;s never shown to anyone else.</p>
    </section>
  );
}

function BudgetField({ id, value, onChange }: { id: string; value?: number; onChange: (n?: number) => void }) {
  return (
    <div>
      <label htmlFor={`${id}-budget`} className="ui-label">Rough cost, if you know it <span className="font-normal">(optional)</span></label>
      <div className="relative mt-2">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-2" aria-hidden="true">£</span>
        <input id={`${id}-budget`} inputMode="decimal" type="number" min={0} value={value ?? ""} onChange={(e) => onChange(Number(e.target.value) || undefined)} className="ui-field pl-8" />
      </div>
    </div>
  );
}

// ── 5 · Your twelve months ─────────────────────────────────────────────────

function SeasonsScreen({ draft, area, update }: { draft: YearDraft; area: AreaId; update: Update }) {
  const it = draft.intentions[area];
  const date = it?.kind === "trip" ? it.date : undefined;
  const dateSeason = date ? seasonOf(draft.period, date) : null;
  return (
    <section aria-labelledby={`q-seasons-${area}`}>
      <GuideSays area={area} name={guideName(area)}>
        <span id={`q-seasons-${area}`}>What would be a good sign by the end of each season?</span>
      </GuideSays>
      <p className="mt-3 rounded-xl bg-surface px-4 py-3 text-base font-medium">{it?.text}</p>
      <ol className="mt-5 grid gap-4">
        {draft.period.seasons.map((s) => {
          const id = `sign-${area}-${s.key}`;
          return (
            <li key={s.key}>
              <label htmlFor={id} className="ui-label flex items-baseline justify-between">
                <span>{s.label}</span>
                {dateSeason?.key === s.key && (
                  <span className="text-xs font-semibold" style={{ color: AREA_BY_ID[area].ink }}>
                    Your date: {new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
                  </span>
                )}
              </label>
              <input
                id={id}
                value={draft.signs[area]?.[s.key] ?? ""}
                onChange={(e) => {
                  const v = e.target.value.slice(0, 120);
                  update((d) => ({ ...d, signs: { ...d.signs, [area]: { ...d.signs[area], [s.key]: v } } }));
                }}
                placeholder="Optional"
                className="ui-field mt-2"
                maxLength={120}
              />
            </li>
          );
        })}
      </ol>
    </section>
  );
}
