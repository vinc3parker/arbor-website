import { AREAS, AREA_BY_ID, withArticle, type AreaId } from "./areas.ts";

// How the result is chosen (docs/arbor-year.md §4). Each part scores
// seeds × 2 + room to grow, where room to grow is (10 − now) ÷ 3. The highest
// is the year's guide, the second is the one in your corner. Ties go to more
// seeds, then to the order of the spec's table.

const TIE_ORDER: AreaId[] = [
  "health",
  "finance",
  "wellbeing",
  "connections",
  "organisation",
  "purpose",
  "adventure",
  "growth",
];

export interface YearResult {
  lead: AreaId;
  corner: AreaId;
}

export function areaScore(seeds: number, now: number | undefined): number {
  const roomToGrow = (10 - (now ?? 5)) / 3;
  return seeds * 2 + roomToGrow;
}

export function rankAreas(
  scores: Partial<Record<AreaId, number>>,
  seeds: Partial<Record<AreaId, number>>,
): AreaId[] {
  return [...TIE_ORDER].sort((a, b) => {
    const diff = areaScore(seeds[b] ?? 0, scores[b]) - areaScore(seeds[a] ?? 0, scores[a]);
    if (Math.abs(diff) > 1e-9) return diff;
    const bySeeds = (seeds[b] ?? 0) - (seeds[a] ?? 0);
    if (bySeeds !== 0) return bySeeds;
    return TIE_ORDER.indexOf(a) - TIE_ORDER.indexOf(b);
  });
}

export function resultFor(
  scores: Partial<Record<AreaId, number>>,
  seeds: Partial<Record<AreaId, number>>,
): YearResult {
  const [lead, corner] = rankAreas(scores, seeds);
  return { lead, corner };
}

/**
 * The parts this year is about: those with seeds, or when seeds were
 * skipped, the three that rank highest (most room to grow).
 */
export function focusAreas(
  scores: Partial<Record<AreaId, number>>,
  seeds: Partial<Record<AreaId, number>>,
): AreaId[] {
  const seeded = AREAS.map((a) => a.id).filter((id) => (seeds[id] ?? 0) > 0);
  if (seeded.length) return seeded.sort((a, b) => (seeds[b] ?? 0) - (seeds[a] ?? 0));
  return rankAreas(scores, seeds).slice(0, 3);
}

// ── The words ──────────────────────────────────────────────────────────────
// Written in each guide's own voice: plain, warm, British. No part of life
// fails; a low score is room to grow. Every lead reads with every corner line.

/** The one-line reason under "Your 2027 is an Explorer year." */
export const LEAD_TEXT: Record<AreaId, string> = {
  health:
    "You want to feel at home in your body this year. We'll build it steadily, week by week, around the life you already have.",
  finance:
    "This is the year your money starts working for the life you want. Clear numbers, a plan you can keep, and less time worrying about it.",
  wellbeing:
    "You want a calmer, kinder year inside your own head. We'll make room for rest and notice what helps, one week at a time.",
  adventure:
    "You've put your seeds where the new things are. This is a year for going, seeing and saying yes, and I'll help you make the time for it.",
  organisation:
    "You want your days to feel like yours again. We'll give your time a shape, so what matters gets done and the rest can wait.",
  purpose:
    "This year is about work that means something to you. We'll find the next step and take it, then the one after that.",
  connections:
    "Your people come first this year. We'll keep the ones who matter close, and leave room for a few new ones.",
  growth:
    "You're ready to learn something properly this year. We'll keep it curious, regular and yours.",
};

/** The line after "…with a Coach in your corner." */
export const CORNER_TEXT: Record<AreaId, string> = {
  health: "Your coach keeps your energy up for everything else.",
  finance: "Your money manager makes sure the plan is paid for.",
  wellbeing: "Your companion keeps you steady when it gets busy.",
  adventure: "Your explorer makes sure there's something to look forward to.",
  organisation: "Your assistant finds the time for all of it.",
  purpose: "Your mentor keeps your work pointing the right way.",
  connections: "Your connector keeps your people close along the way.",
  growth: "Your tutor turns it into something you've learned.",
};

/** Salus's line, kept wherever Mind is part of the result. */
export const MIND_NOTE = "Salus is a companion, not therapy or a crisis service.";

export function headline(subject: string, lead: AreaId): string {
  return `${subject} is ${withArticle(AREA_BY_ID[lead].guide)} year.`;
}

export function cornerLine(corner: AreaId): string {
  return `…with ${withArticle(AREA_BY_ID[corner].guide)} in your corner.`;
}
