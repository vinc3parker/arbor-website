// What happens when someone taps "Save my year", kept apart from the server
// action so it can be tested without Supabase or Core (saveFlow.test.ts).
// The action in src/app/year/actions.ts passes in the real Core calls.

export type ConsentNeed = { key: string; version: string | null };

export type SaveOutcome<Card, Consent> =
  | { status: "signin" }
  | { status: "consent"; consents: Consent[] }
  | { status: "saved"; goals: number; signs: number; lifeShape: "set" | "kept"; cards: Card[]; email: string | null }
  | { status: "error"; message: string };

export interface SaveDeps<Card, Consent extends ConsentNeed> {
  saveYearPlan(token: string, plan: unknown): Promise<{ goals: unknown[]; signs: number; lifeShape: "set" | "kept" }>;
  /** The account's consents that still block it, already filtered by blockingConsents. */
  neededConsents(token: string): Promise<Consent[]>;
  recordConsents(token: string, consents: Consent[]): Promise<void>;
  appCards(areas: string[]): Promise<Card[]>;
}

export const NETWORK_MESSAGE = "We couldn't reach Arbor just now. Your year is still here, so try again in a moment.";
export const SAVE_MESSAGE = "We couldn't save your year just now. It's still here on this device, so try again in a moment.";
export const CONSENT_MESSAGE = "We couldn't save your choices just now. Please try again.";

function coreError(err: unknown): { status?: number; code?: string } | null {
  if (!err || typeof err !== "object") return null;
  const e = err as { status?: unknown; code?: unknown };
  return {
    status: typeof e.status === "number" ? e.status : undefined,
    code: typeof e.code === "string" ? e.code : undefined,
  };
}

/** The areas the save touches: every intention's area and every seeded area. */
export function areasIn(plan: unknown): string[] {
  const intentions = (plan as { intentions?: { area?: unknown }[] } | null)?.intentions;
  const seeds = (plan as { seeds?: Record<string, number> } | null)?.seeds ?? {};
  const fromIntentions = Array.isArray(intentions) ? intentions.map((i) => String(i.area)) : [];
  return [...new Set([...fromIntentions, ...Object.keys(seeds)])];
}

export async function saveFlow<Card, Consent extends ConsentNeed>(
  deps: SaveDeps<Card, Consent>,
  token: string,
  email: string | null,
  plan: unknown,
): Promise<SaveOutcome<Card, Consent>> {
  try {
    const saved = await deps.saveYearPlan(token, plan);
    return {
      status: "saved",
      goals: saved.goals.length,
      signs: saved.signs,
      lifeShape: saved.lifeShape,
      cards: await deps.appCards(areasIn(plan)),
      email,
    };
  } catch (err) {
    const e = coreError(err);
    if (e?.code === "CONSENT_REQUIRED") {
      try {
        return { status: "consent", consents: await deps.neededConsents(token) };
      } catch {
        return { status: "error", message: SAVE_MESSAGE };
      }
    }
    if (e?.status === 401) return { status: "signin" };
    return { status: "error", message: e?.code === "NETWORK" ? NETWORK_MESSAGE : SAVE_MESSAGE };
  }
}

/** Record the consents the person ticked, then save. Every required one must be ticked. */
export async function acceptConsentsAndSave<Card, Consent extends ConsentNeed>(
  deps: SaveDeps<Card, Consent>,
  token: string,
  email: string | null,
  plan: unknown,
  accepted: string[],
): Promise<SaveOutcome<Card, Consent>> {
  try {
    const needed = await deps.neededConsents(token);
    const ticked = new Set(accepted);
    if (needed.some((c) => !ticked.has(c.key))) return { status: "consent", consents: needed };
    if (needed.length) await deps.recordConsents(token, needed);
  } catch {
    return { status: "error", message: CONSENT_MESSAGE };
  }
  return saveFlow(deps, token, email, plan);
}
