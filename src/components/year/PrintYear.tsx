"use client";

import Link from "next/link";
import { AREA_BY_ID } from "@/lib/year/areas";
import { signsFor } from "@/lib/year/draft";
import { useDraft } from "@/lib/year/useDraft";
import { CORNER_TEXT, LEAD_TEXT, MIND_NOTE, cornerLine, focusAreas, headline, resultFor } from "@/lib/year/result";
import { GuideBust } from "./GuideBust";
import { Motif } from "./Motif";
import { YearTree } from "./YearTree";

// "Print my year": one A5 page with the tree, the vision board, the
// intentions and the seasons (docs/arbor-year.md §3.6). Printed by the
// browser from A5 print CSS (year.css), not made by a PDF library.

export function PrintYear() {
  const draft = useDraft();

  if (draft === undefined) return null;
  if (!draft) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24">
        <p>There&apos;s no year on this device yet.</p>
        <Link href="/year/start" className="ui-primary mt-4">Start my year</Link>
      </main>
    );
  }

  const { lead, corner } = resultFor(draft.scores, draft.seeds);
  const focus = focusAreas(draft.scores, draft.seeds);
  const images = focus.flatMap((a) => (draft.vision[a]?.images ?? []).map((id) => ({ a, id }))).slice(0, 6);
  const words = focus.flatMap((a) => (draft.vision[a]?.words ?? []).map((w) => ({ a, w })));
  const intentions = focus.filter((a) => draft.intentions[a]?.text?.trim());

  return (
    <>
      <div className="year-print-bar mx-auto flex max-w-[148mm] items-center justify-between gap-3 px-4 py-4">
        <Link href="/year/result" className="text-sm font-medium text-fg-2 underline underline-offset-4">Back to my year</Link>
        <button type="button" className="ui-primary" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <div className="year-a5-frame">
      <main className="year-a5 mx-auto">
        <header className="flex items-start gap-3">
          <GuideBust area={lead} size={46} face="happy" />
          <div>
            <h1 className="text-[17pt] font-semibold leading-tight tracking-tight">{headline(draft.period.subject, lead)}</h1>
            <p className="text-[9pt] text-fg-2">{cornerLine(corner)}</p>
          </div>
        </header>
        <p className="mt-2 text-[8.5pt] leading-snug">{LEAD_TEXT[lead]} {CORNER_TEXT[corner]}</p>
        {(lead === "wellbeing" || corner === "wellbeing") && <p className="text-[7pt] text-fg-2">{MIND_NOTE}</p>}

        <div className="mt-2 grid grid-cols-[38mm_1fr] gap-3">
          <YearTree scores={draft.scores} seeds={draft.seeds} size={140} labels />
          <div>
            <div className="grid grid-cols-3 gap-1">
              {images.map(({ a, id }) => {
                const area = AREA_BY_ID[a];
                const m = area.motifs.find((x) => x.id === id);
                return m ? <Motif key={id} shape={m.shape} colour={area.colour} ink={area.ink} className="aspect-square w-full rounded" label={m.caption} /> : null;
              })}
            </div>
            <p className="mt-1.5 text-[8pt] leading-snug">
              {words.map(({ a, w }, i) => (
                <span key={`${a}-${w}`}>
                  <span style={{ color: AREA_BY_ID[a].ink }} className="font-semibold">{w}</span>
                  {i < words.length - 1 ? " · " : ""}
                </span>
              ))}
            </p>
          </div>
        </div>

        <h2 className="mt-3 text-[10pt] font-semibold">By {draft.period.endMonth}, I want to…</h2>
        <table className="mt-1 w-full border-collapse text-[7.5pt]">
          <thead>
            <tr>
              <th className="w-[30%] border-b border-line py-1 pr-2 text-left font-semibold">Intention</th>
              {draft.period.seasons.map((s) => (
                <th key={s.key} className="border-b border-line px-1 py-1 text-left font-semibold">{s.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {intentions.map((a) => {
              const signs = signsFor(draft, a);
              return (
                <tr key={a} className="align-top">
                  <td className="border-b border-line py-1 pr-2">
                    <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: AREA_BY_ID[a].colour, boxShadow: "inset 0 0 0 0.5px #0A0A0A33" }} />
                    {draft.intentions[a]!.text}
                  </td>
                  {draft.period.seasons.map((s) => (
                    <td key={s.key} className="border-b border-line px-1 py-1 text-fg-2">{signs[s.key] ?? ""}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        <footer className="mt-auto flex items-center justify-between pt-2 text-[7pt] text-fg-2">
          <span>Arbor Year</span>
          <span>arborapps.co/year</span>
        </footer>
      </main>
      </div>
    </>
  );
}
