"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { acceptConsentsAndSaveAction, earlyAccessAction, saveYearAction, type SaveResult } from "@/app/year/actions";
import { AREA_BY_ID, type AreaId } from "@/lib/year/areas";
import { loadDraft, storeDraft, type YearDraft } from "@/lib/year/draft";
import { useDraft } from "@/lib/year/useDraft";
import { yearPlanBody } from "@/lib/year/payload";
import { CORNER_TEXT, LEAD_TEXT, MIND_NOTE, cornerLine, focusAreas, headline, resultFor } from "@/lib/year/result";
import { track, trackStep } from "@/lib/year/analytics";
import { cardDataFrom, fetchCard, shareOrSave } from "@/lib/year/share";
import type { CardFormat } from "@/lib/year/card";
import { GuideBust } from "./GuideBust";
import { YearTree } from "./YearTree";

// Step 6 (the result) and 7 (save it), docs/arbor-year.md §3.

const RESULT_PATH = "/year/result?save=1";

export function YearResult() {
  const router = useRouter();
  const params = useSearchParams();
  const draft = useDraft();
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<SaveResult | null>(null);
  const [ticked, setTicked] = useState<string[]>([]);
  const [sharing, setSharing] = useState<CardFormat | null>(null);
  const [shareError, setShareError] = useState("");
  const autoSaved = useRef(false);
  const saveRef = useRef<HTMLDivElement>(null);

  const hasDraft = !!draft;
  useEffect(() => {
    if (hasDraft) trackStep("result");
  }, [hasDraft]);

  const update = (fn: (d: YearDraft) => YearDraft) => {
    const d = loadDraft();
    if (d) storeDraft(fn(d));
  };

  async function save(consents?: string[]) {
    if (!draft) return;
    setSaving(true);
    try {
      const body = yearPlanBody(draft);
      const res = consents ? await acceptConsentsAndSaveAction(body, consents) : await saveYearAction(body);
      if (res.status === "signin") {
        track({ name: "year_save", params: { stage: "signin" } });
        update((d) => ({ ...d, pendingSave: true }));
        router.push(`/login?mode=signup&redirect=${encodeURIComponent(RESULT_PATH)}`);
        return;
      }
      if (res.status === "consent") track({ name: "year_save", params: { stage: "consent" } });
      if (res.status === "saved") {
        track({ name: "year_save", params: { stage: "saved" } });
        update((d) => ({ ...d, pendingSave: false, savedAt: new Date().toISOString() }));
      }
      if (res.status === "error") track({ name: "year_save", params: { stage: "failed" } });
      setResult(res);
      requestAnimationFrame(() => saveRef.current?.focus());
    } finally {
      setSaving(false);
    }
  }

  // Back from signing in: carry on saving without another tap.
  const resume = params.get("save") === "1" && !!draft?.pendingSave;
  useEffect(() => {
    if (!resume || autoSaved.current) return;
    const t = setTimeout(() => {
      autoSaved.current = true;
      void save();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume]);

  if (draft === undefined) return <div className="min-h-[100svh]" aria-busy="true" />;
  if (!draft) {
    return (
      <main className="mx-auto flex min-h-[100svh] max-w-xl flex-col items-start justify-center gap-5 px-6">
        <h1 className="type-h2">There&apos;s no year here yet.</h1>
        <p className="text-fg-2">Your plan is kept on the device you made it on. Start one here, it takes about 10 minutes.</p>
        <Link href="/year/start" className="ui-primary">Start my year</Link>
      </main>
    );
  }

  const { lead, corner } = resultFor(draft.scores, draft.seeds);
  const leadArea = AREA_BY_ID[lead];
  const focus = focusAreas(draft.scores, draft.seeds);
  const intentions = focus.map((a) => ({ area: a, text: draft.intentions[a]?.text?.trim() ?? "" })).filter((i) => i.text);
  const mind = lead === "wellbeing" || corner === "wellbeing";

  async function share(format: CardFormat) {
    if (!draft) return;
    setSharing(format);
    setShareError("");
    try {
      const blob = await fetchCard(cardDataFrom(draft, format));
      const how = await shareOrSave(blob, `my-year-${format}.png`);
      if (how !== "cancelled") track({ name: "year_share", params: { format, method: how } });
    } catch {
      setShareError("We couldn't make your card just now. Try again in a moment.");
    } finally {
      setSharing(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl px-5 pb-20 pt-8 sm:px-6">
      <div className="flex items-center justify-between">
        <Link href="/year" className="text-sm font-medium text-fg-2">Arbor Year</Link>
        <Link href="/year/start" className="min-h-11 content-center text-sm font-medium text-fg-2 underline underline-offset-4">Change something</Link>
      </div>

      <section className="year-result mt-6 text-center" aria-labelledby="year-headline">
        <div className="flex justify-center">
          <span className="rounded-full p-1" style={{ boxShadow: `0 0 0 4px ${leadArea.colour}` }}>
            <GuideBust area={lead} size={120} face="happy" className="year-pop" />
          </span>
        </div>
        <h1 id="year-headline" className="mt-6 text-[2.25rem] font-semibold leading-[1.08] tracking-tight sm:text-5xl">
          {headline(draft.period.subject, lead)}
        </h1>
        <p className="mt-3 flex items-center justify-center gap-2 text-lg text-fg-2">
          <GuideBust area={corner} size={36} />
          <em className="not-italic">{cornerLine(corner)}</em>
        </p>
        <blockquote className="mx-auto mt-6 max-w-md rounded-2xl border border-line bg-surface px-5 py-4 text-left">
          <p className="text-xs font-medium text-fg-2">{leadArea.appName}, your {leadArea.guide.toLowerCase()}</p>
          <p className="mt-1 text-base leading-relaxed">{LEAD_TEXT[lead]} {CORNER_TEXT[corner]}</p>
          {mind && <p className="mt-2 text-xs text-fg-2">{MIND_NOTE}</p>}
        </blockquote>
        <div className="mt-6 flex justify-center">
          <YearTree scores={draft.scores} seeds={draft.seeds} size={260} labels />
        </div>
      </section>

      {intentions.length > 0 && (
        <section className="mt-6" aria-labelledby="year-intentions">
          <h2 id="year-intentions" className="text-lg font-semibold">By {draft.period.endMonth}, I want to…</h2>
          <ul className="mt-3 grid gap-2">
            {intentions.map((it) => (
              <li key={it.area} className="flex items-start gap-3 rounded-xl border border-line px-4 py-3">
                <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full" style={{ background: AREA_BY_ID[it.area].colour, boxShadow: it.area === "health" ? "inset 0 0 0 1px #9DBF00" : undefined }} aria-hidden="true" />
                <span>
                  <span className="block text-xs font-medium text-fg-2">{AREA_BY_ID[it.area].label}</span>
                  {it.text}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8 rounded-2xl border border-line p-5" aria-labelledby="year-share">
        <h2 id="year-share" className="text-lg font-semibold">Share your year</h2>
        <p className="mt-1 text-sm text-fg-2">No account needed. Only what you choose goes on the card.</p>
        <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" checked={draft.shareIntentions} onChange={(e) => update((d) => ({ ...d, shareIntentions: e.target.checked }))} className="h-5 w-5 accent-[#0A0A0A]" />
          Show my intentions on the card
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button type="button" className="ui-secondary" disabled={!!sharing} onClick={() => share("portrait")}>{sharing === "portrait" ? "Making it…" : "Story card"}</button>
          <button type="button" className="ui-secondary" disabled={!!sharing} onClick={() => share("square")}>{sharing === "square" ? "Making it…" : "Square card"}</button>
        </div>
        {shareError && <p role="alert" className="mt-2 text-sm text-danger">{shareError}</p>}
        <Link href="/year/print" onClick={() => track({ name: "year_print" })} className="mt-3 flex min-h-11 items-center justify-center text-sm font-medium underline underline-offset-4">
          Print my year
        </Link>
      </section>

      <section className="mt-6 rounded-2xl bg-ink p-5 text-paper" aria-labelledby="year-save" ref={saveRef} tabIndex={-1}>
        <SavePanel
          draft={draft}
          result={result}
          saving={saving}
          ticked={ticked}
          setTicked={setTicked}
          onSave={() => {
            track({ name: "year_save", params: { stage: "tap" } });
            void save();
          }}
          onConsent={() => void save(ticked)}
        />
      </section>
    </main>
  );
}

function SavePanel({
  draft,
  result,
  saving,
  ticked,
  setTicked,
  onSave,
  onConsent,
}: {
  draft: YearDraft;
  result: SaveResult | null;
  saving: boolean;
  ticked: string[];
  setTicked: (k: string[]) => void;
  onSave: () => void;
  onConsent: () => void;
}) {
  if (result?.status === "saved") return <Saved result={result} />;

  if (result?.status === "consent") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConsent();
        }}
      >
        <h2 id="year-save" className="text-lg font-semibold">One last thing before we save</h2>
        <p className="mt-1 text-sm text-lichen">Your Arbor account needs these once. They cover every Arbor app.</p>
        <ul className="mt-4 grid gap-3">
          {result.consents.map((c) => (
            <li key={c.key}>
              <label className="flex gap-3">
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5 shrink-0 accent-[#F6F5F2]"
                  checked={ticked.includes(c.key)}
                  onChange={(e) => setTicked(e.target.checked ? [...ticked, c.key] : ticked.filter((k) => k !== c.key))}
                />
                <span>
                  <span className="block font-medium">{c.title}</span>
                  <span className="block text-sm text-lichen">{c.body}</span>
                  {c.links?.map((l) => (
                    <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="mr-3 text-sm underline underline-offset-4">
                      {l.label}
                    </a>
                  ))}
                </span>
              </label>
            </li>
          ))}
        </ul>
        <button type="submit" className="ui-primary year-on-ink mt-5 w-full" disabled={saving || result.consents.some((c) => !ticked.includes(c.key))}>
          {saving ? "Saving your year…" : "Agree and save my year"}
        </button>
      </form>
    );
  }

  return (
    <div>
      <h2 id="year-save" className="text-lg font-semibold">Keep your year and let your guides help with it.</h2>
      <p className="mt-1 text-sm text-lichen">
        Saving turns your intentions into goals your Arbor apps can plan around. It&apos;s free, and only you see it.
      </p>
      <button type="button" className="ui-primary year-on-ink mt-4 w-full" onClick={onSave} disabled={saving}>
        {saving ? "Saving your year…" : draft.savedAt ? "Save my changes" : "Save my year"}
      </button>
      {result?.status === "error" && <p role="alert" className="mt-3 text-sm text-[#F2B8B5]">{result.message}</p>}
      <p className="mt-3 text-xs text-lichen">You&apos;ll sign in or make an account first. Your year stays on this device until then.</p>
    </div>
  );
}

function Saved({ result }: { result: Extract<SaveResult, { status: "saved" }> }) {
  const [asked, setAsked] = useState<Record<string, "sent" | "failed">>({});
  return (
    <div>
      <h2 id="year-save" className="text-lg font-semibold" role="status">Saved. Your year starts in…</h2>
      <p className="mt-1 text-sm text-lichen">
        {result.goals === 1 ? "One goal is" : `${result.goals} goals are`} waiting in your Arbor account{result.signs ? `, with ${result.signs} signs along the way` : ""}.
      </p>
      <ul className="mt-4 grid gap-3">
        {result.cards.map((card) => {
          const area = AREA_BY_ID[card.area as AreaId];
          return (
            <li key={card.area} className="flex items-center gap-3 rounded-xl bg-[#161616] p-3">
              <GuideBust area={area.id} size={48} />
              <div className="min-w-0 flex-1">
                {card.state === "ready" ? (
                  <>
                    <p className="font-medium">Open in {card.name}, your plan is waiting</p>
                    <p className="text-sm text-lichen">{card.stage}</p>
                  </>
                ) : (
                  <>
                    <p className="font-medium">{card.name} isn&apos;t out yet</p>
                    <p className="text-sm text-lichen">Your {area.things} will be there when it opens.</p>
                  </>
                )}
              </div>
              {card.state === "ready" && card.href ? (
                <a
                  href={card.href}
                  className="ui-secondary year-on-ink-secondary shrink-0"
                  onClick={() => track({ name: "year_app_card", params: { app: card.app, action: "open" } })}
                >
                  Get {card.name}
                </a>
              ) : asked[card.app] === "sent" ? (
                <span className="shrink-0 text-sm text-fern">We&apos;ll tell you</span>
              ) : (
                <button
                  type="button"
                  className="ui-secondary year-on-ink-secondary shrink-0"
                  onClick={async () => {
                    track({ name: "year_app_card", params: { app: card.app, action: "early_access" } });
                    const res = await earlyAccessAction(card.app);
                    setAsked((a) => ({ ...a, [card.app]: res.ok ? "sent" : "failed" }));
                  }}
                >
                  {asked[card.app] === "failed" ? "Try again" : "Tell me"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {result.lifeShape === "set" && (
        <p className="mt-4 text-sm text-lichen">Your seeds are now a first guess at the week you want. Thrive will ask before treating it as yours.</p>
      )}
      <p className="mt-5 border-t border-[#2A2A2A] pt-4 text-sm text-lichen">
        Every Arbor app, one membership.{" "}
        <Link href="/subscription" className="font-medium text-paper underline underline-offset-4" onClick={() => track({ name: "year_offer" })}>
          See the founding offer
        </Link>
      </p>
    </div>
  );
}
