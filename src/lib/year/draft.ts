import { AREA_IDS, isAreaId, type AreaId } from "./areas.ts";
import { SEASON_KEYS, periodFor, type SeasonKey, type YearPeriod } from "./calendar.ts";

// The Arbor Year draft: one object in localStorage, kept as the person goes,
// so a refresh or coming back later loses nothing. Nothing here leaves the
// browser until they choose to save (docs/arbor-year.md §6).

export const DRAFT_KEY = "arbor_year_draft_v1";
export const DRAFT_VERSION = 1;

export const TOTAL_SEEDS = 12;
export const MAX_SEEDS_PER_AREA = 5;

export type IntentionKind = "rhythm" | "trip" | "count" | "project";

export interface Intention {
  text: string;
  kind: IntentionKind | null;
  /** trip: 'YYYY-MM-DD'. */
  date?: string;
  /** count: the number to reach, and what it counts. */
  target?: number;
  unit?: string;
  /** rhythm: times a week. */
  timesPerWeek?: number;
  /** A rough cost in pounds, if they give one. */
  budget?: number;
}

export interface VisionPick {
  words: string[];
  images: string[];
}

export interface YearDraft {
  v: typeof DRAFT_VERSION;
  /** The year plan id: fixed for this draft, so saving twice updates one plan. */
  id: string;
  startedAt: string;
  updatedAt: string;
  /** Fixed when the draft starts, so the year doesn't move under someone mid-plan. */
  period: YearPeriod;
  /** Where they were, as a step key, so coming back resumes there. */
  at: string;
  scores: Partial<Record<AreaId, number>>;
  seeds: Partial<Record<AreaId, number>>;
  vision: Partial<Record<AreaId, VisionPick>>;
  intentions: Partial<Record<AreaId, Intention>>;
  signs: Partial<Record<AreaId, Partial<Record<SeasonKey, string>>>>;
  /** The person's own choice of what goes on a share card. */
  shareIntentions: boolean;
  /** Set when "Save my year" sent them to sign in, so the result page saves on return. */
  pendingSave?: boolean;
  savedAt?: string;
}

function uuid(): string {
  const c: Crypto = globalThis.crypto;
  if (typeof c.randomUUID === "function") return c.randomUUID();
  // Older in-app browsers: RFC 4122 v4 from getRandomValues.
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function newDraft(now: Date = new Date()): YearDraft {
  const stamp = now.toISOString();
  return {
    v: DRAFT_VERSION,
    id: uuid(),
    startedAt: stamp,
    updatedAt: stamp,
    period: periodFor(now),
    at: "scores",
    scores: {},
    seeds: {},
    vision: {},
    intentions: {},
    signs: {},
    shareIntentions: false,
  };
}

/** A stored draft, or null when there's none or it's from another schema version. */
export function parseDraft(raw: string | null): YearDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<YearDraft>;
    if (parsed?.v !== DRAFT_VERSION || typeof parsed.id !== "string" || !parsed.period) return null;
    return parsed as YearDraft;
  } catch {
    return null;
  }
}

function readStored(): YearDraft | null {
  try {
    return parseDraft(window.localStorage.getItem(DRAFT_KEY));
  } catch {
    return null;
  }
}

// One copy in memory, mirrored to localStorage, so React reads it through
// useSyncExternalStore (useDraft) and private browsing still works for the visit.
let memory: YearDraft | null | undefined;
const listeners = new Set<() => void>();

export function loadDraft(): YearDraft | null {
  if (typeof window === "undefined") return null;
  if (memory === undefined) memory = readStored();
  return memory;
}

export function storeDraft(draft: YearDraft): YearDraft {
  const next = { ...draft, updatedAt: new Date().toISOString() };
  memory = next;
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
  } catch {
    // Private browsing or full storage: the flow still works, it just won't survive a refresh.
  }
  listeners.forEach((l) => l());
  return next;
}

export function subscribeDraft(listener: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== DRAFT_KEY) return;
    memory = readStored();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function seedsUsed(draft: Pick<YearDraft, "seeds">): number {
  return Object.values(draft.seeds).reduce((sum, n) => sum + (n ?? 0), 0);
}

export function scoredAll(draft: Pick<YearDraft, "scores">): boolean {
  return AREA_IDS.every((id) => typeof draft.scores[id] === "number");
}

export function seedsReady(draft: Pick<YearDraft, "seeds">): boolean {
  return AREA_IDS.filter((id) => (draft.seeds[id] ?? 0) > 0).length >= 2;
}

/** Only what's still valid: known parts of life, numbers in range. */
export function intentionAreas(draft: Pick<YearDraft, "intentions">): AreaId[] {
  return AREA_IDS.filter((id) => isAreaId(id) && (draft.intentions[id]?.text ?? "").trim().length > 0);
}

export function signsFor(draft: YearDraft, area: AreaId): Partial<Record<SeasonKey, string>> {
  const out: Partial<Record<SeasonKey, string>> = {};
  for (const key of SEASON_KEYS) {
    const line = draft.signs[area]?.[key]?.trim();
    if (line) out[key] = line;
  }
  return out;
}
