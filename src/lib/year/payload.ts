import { AREA_IDS } from "./areas.ts";
import { signsFor, type YearDraft } from "./draft.ts";
import { focusAreas, resultFor } from "./result.ts";

// The draft as Core's POST /api/year-plan takes it. Built in the browser and
// sent to the website's own server action, which adds the person's token.

export interface YearPlanBody {
  yearPlanId: string;
  title: string;
  range: { from: string; to: string };
  seasons: { key: string; label: string; endsOn: string }[];
  scores: Record<string, number>;
  seeds: Record<string, number>;
  vision: Record<string, { words: string[]; images: string[] }>;
  result: { lead: string; corner: string };
  intentions: {
    area: string;
    text: string;
    kind: string;
    date?: string;
    measure?: { target: number; unit: string };
    timesPerWeek?: number;
    cost?: { amount: number; currency: string };
    signs: Record<string, string>;
  }[];
}

export function yearPlanBody(draft: YearDraft): YearPlanBody {
  const result = resultFor(draft.scores, draft.seeds);
  const focus = new Set(focusAreas(draft.scores, draft.seeds));
  const scores: Record<string, number> = {};
  const seeds: Record<string, number> = {};
  const vision: YearPlanBody["vision"] = {};
  for (const id of AREA_IDS) {
    if (typeof draft.scores[id] === "number") scores[id] = draft.scores[id]!;
    if ((draft.seeds[id] ?? 0) > 0) seeds[id] = draft.seeds[id]!;
    const v = draft.vision[id];
    if (focus.has(id) && v && (v.words.length || v.images.length)) vision[id] = { words: v.words, images: v.images };
  }
  const intentions: YearPlanBody["intentions"] = [];
  for (const id of AREA_IDS) {
    const it = draft.intentions[id];
    if (!focus.has(id) || !it || !it.text.trim()) continue;
    const kind = it.kind ?? "project";
    intentions.push({
      area: id,
      text: it.text.trim(),
      kind,
      ...(kind === "trip" && it.date ? { date: it.date } : {}),
      ...(kind === "count" && it.target ? { measure: { target: it.target, unit: it.unit?.trim() || "times" } } : {}),
      ...(kind === "rhythm" && it.timesPerWeek ? { timesPerWeek: it.timesPerWeek } : {}),
      ...(it.budget && it.budget > 0 ? { cost: { amount: it.budget, currency: "GBP" } } : {}),
      signs: signsFor(draft, id),
    });
  }
  // Core takes seeds in two parts or more, or none (the step was skipped).
  const seededParts = Object.keys(seeds).length;
  if (seededParts < 2) for (const id of Object.keys(seeds)) delete seeds[id];
  return {
    yearPlanId: draft.id,
    title: draft.period.title,
    range: { from: draft.period.from, to: draft.period.to },
    seasons: draft.period.seasons.map((s) => ({ key: s.key, label: s.label, endsOn: s.endsOn })),
    scores,
    seeds,
    vision,
    result,
    intentions,
  };
}
