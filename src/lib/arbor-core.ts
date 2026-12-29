import type { ArborProfileFields } from "@/lib/arbor-profile-fields";
import type { MyUsername, NameCheck } from "@/lib/username";

// Server-side client for Arbor Core's auth API. The hosted sign-in flow at
// /app-auth authenticates through these endpoints (rather than the website's
// own Supabase server actions) for two reasons:
//   1. It reuses the exact account logic the apps already use — email
//      normalisation, duplicate-account prevention — so a person can never end
//      up with two accounts.
//   2. It never sets a website session cookie, keeping the app flow fully
//      separate from the normal on-site login.
//
// After authenticating we call /authorize to mint the one-time code that gets
// handed back to the app. The code store lives inside Arbor Core, so the app
// must redeem it there too (/exchange) — which is why minting has to happen
// against Core, not locally.
//
// Consent: after authenticating we also read/record consent against Core's
// authenticated /api/consent/* endpoints, using the freshly-minted access token
// as a Bearer credential (the consent routes are guarded by requireAuth). This
// is what lets the website capture the right consents for whichever app opened
// the flow before it hands the session back.

const ARBOR_CORE_URL = (
  process.env.ARBOR_CORE_URL ?? "http://localhost:4000"
).replace(/\/$/, "");

export interface Session {
  user: { id: string; email: string | null };
  accessToken: string;
  refreshToken: string;
  expiresAt: number | null;
}

export class ArborCoreError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "ArborCoreError";
  }
}

/** Shared response envelope + error handling for every Core call. */
async function handle<T>(res: Response): Promise<T> {
  const json = (await res.json().catch(() => null)) as
    | { data?: T; error?: { code?: string; message?: string } }
    | null;

  if (!res.ok || json?.error) {
    throw new ArborCoreError(
      json?.error?.code ?? "AUTH_ERROR",
      json?.error?.message ?? "Something went wrong. Please try again.",
      res.status
    );
  }
  return json!.data as T;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${ARBOR_CORE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ArborCoreError(
      "NETWORK",
      "Couldn't reach Arbor. Please try again.",
      502
    );
  }
  return handle<T>(res);
}

/** One more for a step of the planner, in today's total. Nothing about who. */
export async function countPlannerStep(step: string): Promise<void> {
  const res = await fetch(`${ARBOR_CORE_URL}/api/planner-counts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ step }),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new ArborCoreError("COUNT_FAILED", `Core answered ${res.status}`, res.status);
}

/** GET against Core with the user's access token as a Bearer credential. */
async function authedGet<T>(path: string, accessToken: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${ARBOR_CORE_URL}${path}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
  } catch {
    throw new ArborCoreError(
      "NETWORK",
      "Couldn't reach Arbor. Please try again.",
      502
    );
  }
  return handle<T>(res);
}

/** POST against Core with the user's access token as a Bearer credential. */
async function authedPost<T>(
  path: string,
  accessToken: string,
  body: unknown
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${ARBOR_CORE_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ArborCoreError(
      "NETWORK",
      "Couldn't reach Arbor. Please try again.",
      502
    );
  }
  return handle<T>(res);
}

async function authedDelete<T>(path: string, accessToken: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${ARBOR_CORE_URL}${path}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
  } catch {
    throw new ArborCoreError(
      "NETWORK",
      "Couldn't reach Arbor. Please try again.",
      502
    );
  }
  return handle<T>(res);
}

/** Does an Arbor account already exist for this email? */
export function checkEmail(email: string): Promise<{ exists: boolean }> {
  return post("/api/auth/check-email", { email });
}

function toSession(d: {
  user: { id: string; email: string | null };
  session: { accessToken: string; refreshToken: string; expiresAt: number | null };
}): Session {
  return {
    user: d.user,
    accessToken: d.session.accessToken,
    refreshToken: d.session.refreshToken,
    expiresAt: d.session.expiresAt,
  };
}

export async function signin(email: string, password: string): Promise<Session> {
  return toSession(await post("/api/auth/signin", { email, password }));
}

export async function signup(
  email: string,
  password: string,
  hosted: { app: string; state: string | null; profile: ArborProfileFields }
): Promise<{ confirmationRequired: true }> {
  return post("/api/auth/signup", { email, password, ...hosted });
}

export function resendSignupConfirmation(
  email: string,
  app: string,
  state: string | null
): Promise<{ confirmationRequired: true }> {
  return post("/api/auth/resend-confirmation", { email, app, state });
}

/** Mint the one-time code the app will exchange for this session. */
export async function authorize(session: Session): Promise<{ code: string }> {
  return post("/api/auth/authorize", {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    expiresAt: session.expiresAt,
  });
}

export function deleteAccount(accessToken: string): Promise<{ deleted: boolean }> {
  return authedDelete("/api/account", accessToken);
}

// ── Consent ────────────────────────────────────────────────────────────────

/**
 * Current consent stance for the signed-in user, mirrors Arbor Core's
 * ConsentStatus (src/modules/consent/consent.service.ts). `needsConsent` is the
 * flag the gate keys off: true when a required consent was never accepted, is
 * declined, or was accepted at an older version than the one now in force.
 */
export interface ConsentStatus {
  key: string;
  required: boolean;
  scope: "account" | "app";
  app: string | null;
  accepted: boolean | null;
  acceptedVersion: string | null;
  currentVersion: string | null;
  needsConsent: boolean;
  decidedAt: string | null;
}

export interface ConsentDecision {
  key: string;
  accepted: boolean;
  /** Policy version to stamp; omit to let Core default to the version in force. */
  version?: string | null;
}

/**
 * The consent stance relevant to one app: the shared account-level consents
 * plus that app's own consents (Core filters this for us via ?app=). This is
 * what makes the gate app-aware — Salus sees the Salus consents, Nura sees Nura's.
 */
export function consentStatusForApp(
  accessToken: string,
  app: string
): Promise<ConsentStatus[]> {
  return authedGet(
    `/api/consent/status?app=${encodeURIComponent(app)}`,
    accessToken
  );
}

/** Record several consent decisions at once (the sign-in consent gate). */
export function recordConsentBatch(
  accessToken: string,
  decisions: ConsentDecision[]
): Promise<{ ids: string[] }> {
  // Core rejects a decision whose key has no version in force, so drop any
  // decision we couldn't resolve a version for (e.g. an unversioned optional
  // consent) rather than failing the whole batch.
  const clean = decisions
    .filter((d) => d.version !== null)
    .map((d) => ({
      key: d.key,
      accepted: d.accepted,
      ...(d.version ? { version: d.version } : {}),
    }));
  return authedPost("/api/consent/batch", accessToken, { decisions: clean });
}

// ── Usernames (Core's docs/usernames.md) ────────────────────────────────────

/**
 * These routes answer with the thing itself, and say no in `message`, beside a
 * `reason` when it's about the name. An error's code is that reason.
 */
async function usernames<T>(accessToken: string | null, method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${ARBOR_CORE_URL}/api/usernames${path}`, {
      method,
      headers: { ...(accessToken && { Authorization: `Bearer ${accessToken}` }), ...(body !== undefined && { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new ArborCoreError("NETWORK", "Couldn’t reach Arbor. Try again.", 502);
  }
  const json = (await res.json().catch(() => null)) as (T & { message?: string; reason?: string }) | null;
  if (!res.ok || !json) {
    throw new ArborCoreError(json?.reason ?? "USERNAME_ERROR", json?.message ?? "Something went wrong. Try again.", res.status);
  }
  return json;
}

export const fetchUsername = (accessToken: string) => usernames<MyUsername>(accessToken, "GET", "/me");
export const fetchUsernameIdeas = (accessToken: string) =>
  usernames<{ usernames: string[] }>(accessToken, "GET", "/ideas").then((r) => r.usernames);
export const checkUsername = (accessToken: string, username: string) =>
  usernames<NameCheck>(accessToken, "POST", "/check", { username });
/** Before there's an account, for the sign-up form. */
export const checkOpenUsername = (username: string) => usernames<NameCheck>(null, "POST", "/available", { username });
export const saveUsername = (accessToken: string, username: string) =>
  usernames<MyUsername>(accessToken, "PUT", "/me", { username });
export const setFindable = (accessToken: string, findable: boolean) =>
  usernames<MyUsername>(accessToken, "PATCH", "/me", { findable });

/** When someone was born, on their Arbor account: what Core checks before letting people find them. */
export async function saveBirthday(accessToken: string, dateOfBirth: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${ARBOR_CORE_URL}/api/users/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ dateOfBirth }),
      cache: "no-store",
    });
  } catch {
    throw new ArborCoreError("NETWORK", "Couldn’t reach Arbor. Try again.", 502);
  }
  await handle(res);
}

// ── Entitlement (subscription) ───────────────────────────────────────────────

export interface Entitlement {
  status: "active" | "trialing" | "past_due" | "canceled" | "none";
  plan: string | null;
  currentPeriodEnd: number | null;
}

/** Start the 14-day, one-per-user free trial (no card). */
export function startTrial(accessToken: string): Promise<{ entitlement: Entitlement }> {
  return authedPost("/api/me/trial", accessToken, {});
}

/** Redeem a comp code for free access. */
export function redeemCode(
  accessToken: string,
  code: string
): Promise<{ entitlement: Entitlement }> {
  return authedPost("/api/me/redeem", accessToken, { code });
}

export interface EntitlementView {
  entitlement: Entitlement;
  /**
   * Where the membership came from; null with no row. 'app_store' and
   * 'play_store' are managed in the store, never in the Stripe portal.
   */
  source: "stripe" | "trial" | "comp" | "app_store" | "play_store" | null;
  /**
   * Every consented account is at least 'free'; 'member' is an active
   * membership from any source. Optional while an older Core is deployed.
   */
  tier?: "free" | "member";
  /** Whether the paid subscription is scheduled to end after this billing period. */
  cancelAtPeriodEnd: boolean;
  /** Whether the user has ever started their one-time trial. */
  trialUsed: boolean;
}

/** The signed-in user's entitlement plus the extras a billing form needs. */
export function fetchEntitlement(accessToken: string): Promise<EntitlementView> {
  return authedGet("/api/me/entitlement", accessToken);
}

/** The box someone ticks to start straight away. Core has the words, and keeps them when it's ticked. */
export interface StartNow {
  version: string;
  words: string;
}

/**
 * Which price a new subscriber gets right now: "founder" while founding places
 * are open, otherwise "standard", and whether new card payments are paused
 * (Core's CARD_PAYMENTS_PAUSED). Public; never reserves a place.
 */
export async function fetchOffer({ fresh = false } = {}): Promise<{
  plan: "founder" | "standard";
  cardPayments?: "open" | "paused";
  /**
   * What cancelling in the first 14 days gives back. "off", or missing from an
   * older Core: it isn't automatic yet, so cancelling is on Stripe's page.
   */
  refunds?: "off" | "full" | "days-kept";
  /** The box to tick before paying, when refunds are "days-kept". */
  startNow?: StartNow | null;
}> {
  let res: Response;
  try {
    res = await fetch(
      `${ARBOR_CORE_URL}/api/billing/offer`,
      fresh ? { cache: "no-store" } : { next: { revalidate: 60 } }
    );
  } catch {
    throw new ArborCoreError("NETWORK", "Couldn't reach Arbor. Please try again.", 502);
  }
  return handle(res);
}

/**
 * Ask Core to create an embedded Stripe Checkout session; returns its client
 * secret and the plan it priced (founding places are reserved here).
 */
export function createCheckout(
  accessToken: string,
  opts: { app?: string; state?: string; startNow?: string } = {}
): Promise<{ clientSecret: string; plan?: "founder" | "standard" }> {
  return authedPost("/api/billing/checkout", accessToken, opts);
}

/** What cancelling a website membership would do right now. Days are YYYY-MM-DD, money is pence. */
export type CancelView =
  /** Nothing for Core to cancel: not a website member, or it isn't switched on. */
  | { kind: "none" }
  | { kind: "first-14-days"; paid: number; days: number; kept: number; refund: number }
  | { kind: "later"; ends: string; founder: boolean }
  /** The last payment failed, so it would end now. */
  | { kind: "unpaid" }
  /** Cancelled already, and still running. */
  | { kind: "ending"; ends: string; founder: boolean };

export function fetchCancelView(accessToken: string): Promise<CancelView> {
  return authedGet("/api/billing/cancel", accessToken);
}

/** Cancels, if it still does what they were shown. Otherwise Core answers CHANGED. */
export function cancelMembership(accessToken: string, shown: { kind: string; refund?: number }): Promise<CancelView> {
  return authedPost("/api/billing/cancel", accessToken, shown);
}

/** Undoes a cancellation, before the membership ends. */
export function keepMembership(accessToken: string): Promise<{ ok: boolean }> {
  return authedPost("/api/billing/keep", accessToken, {});
}

/** Ask Core to create a Stripe Billing Portal session; returns the URL. */
export function createPortal(
  accessToken: string,
  opts: { app?: string; state?: string } = {}
): Promise<{ url: string }> {
  return authedPost("/api/billing/portal", accessToken, opts);
}

// ── What Arbor knows (data rights) ───────────────────────────────────────────
// Mirrors Arbor Core's src/modules/account/dataOverview.service.ts.

/** Every category Core's overview can show, and so every one that can be removed. */
export const DATA_CATEGORY_IDS = [
  "memories",
  "feelings",
  "plans",
  "planner",
  "guide_suggestions",
  "places",
  "people",
  "connections",
  "health_checkups",
  "body_metrics",
  "renewals",
  "sleep_rhythm",
  "training",
  "money",
  "apps",
] as const;

export type DataCategoryId = (typeof DATA_CATEGORY_IDS)[number];

export function isDataCategoryId(value: string): value is DataCategoryId {
  return (DATA_CATEGORY_IDS as readonly string[]).includes(value);
}

export interface OverviewItem {
  id: string;
  text: string;
  /** App it came from, or null when Arbor pieced it together. */
  source: string | null;
  domains: string[];
  /** Stays in the app it came from: only that app's guide ever sees it. Arbor decides this, not the person. */
  locked: boolean;
  updatedAt: string | null;
}

export interface OverviewCategory {
  id: DataCategoryId;
  app: string;
  title: string;
  description: string;
  count: number;
  lastUpdated: string | null;
  items: OverviewItem[];
  facts: string[];
  removable: true;
  removeNote?: string;
}

export interface OverviewRecord {
  key: string;
  label: string;
  detail: string;
  at: string | null;
}

export interface DataOverview {
  apps: { app: string; firstSeenAt: string; lastSeenAt: string; platform: string | null }[];
  categories: OverviewCategory[];
  consents: OverviewRecord[];
  membership: OverviewRecord[];
}

/** Everything Arbor holds for the signed-in user, as a readable summary. */
export function fetchDataOverview(accessToken: string): Promise<DataOverview> {
  return authedGet("/api/account/overview", accessToken);
}

/** Every server-held record for the signed-in user (credentials excluded). */
export function exportAllData(accessToken: string): Promise<unknown> {
  return authedGet("/api/account/export/full", accessToken);
}

export function removeDataCategory(
  accessToken: string,
  category: DataCategoryId
): Promise<{ removed: boolean }> {
  return authedDelete(`/api/account/data/${encodeURIComponent(category)}`, accessToken);
}

export function removeMemory(accessToken: string, id: string): Promise<{ removed: boolean }> {
  return authedDelete(`/api/account/memories/${encodeURIComponent(id)}`, accessToken);
}

export function removeFeeling(accessToken: string, axisId: string): Promise<{ removed: boolean }> {
  return authedDelete(`/api/account/feelings/${encodeURIComponent(axisId)}`, accessToken);
}

// ── The life map: how things in your life connect ───────────────────────────
// Core's /api/life-links (arbor-core docs/life-graph.md). You always see all
// of your own connections; a locked one says which app it stays in.

export type LifeLinkRelation =
  | "drives"
  | "blocks"
  | "supports"
  | "drains"
  | "part_of"
  | "involves"
  | "competes_with";

export type LifeLinkEndKind = "entity" | "axis" | "life_entry" | "person" | "domain";

export interface LifeMapEnd {
  kind: LifeLinkEndKind;
  ref: string;
  label: string;
  areas: string[];
}

export interface LifeMapLink {
  id: string;
  from: LifeMapEnd;
  relation: LifeLinkRelation;
  to: LifeMapEnd;
  origin: "stated" | "inferred" | "confirmed";
  sourceApp: string;
  summary: string;
  timesSeen: number;
  firstSeenAt: string;
  lastSeenAt: string;
  keptIn: string | null;
}

export interface LifeMapChoice {
  kind: LifeLinkEndKind;
  ref: string;
  label: string;
  area: string | null;
}

export interface LifeMap {
  links: LifeMapLink[];
  choices: LifeMapChoice[];
  relations: LifeLinkRelation[];
}

export function fetchLifeMap(accessToken: string): Promise<LifeMap> {
  return authedGet("/api/life-links", accessToken);
}

export function addLifeConnection(
  accessToken: string,
  connection: {
    from: { kind: LifeLinkEndKind; ref: string };
    relation: LifeLinkRelation;
    to: { kind: LifeLinkEndKind; ref: string };
    summary?: string;
  }
): Promise<{ added: boolean }> {
  return authedPost("/api/life-links", accessToken, connection);
}

export function confirmLifeConnection(accessToken: string, id: string): Promise<{ confirmed: boolean }> {
  return authedPost(`/api/life-links/${encodeURIComponent(id)}/confirm`, accessToken, {});
}

export function removeLifeConnection(accessToken: string, id: string): Promise<{ removed: boolean }> {
  return authedDelete(`/api/life-links/${encodeURIComponent(id)}`, accessToken);
}

// ── Arbor Year ───────────────────────────────────────────────────────────────
// Mirrors Arbor Core's src/modules/year-plan (POST /api/year-plan).

export interface YearPlanSaved {
  yearPlanId: string;
  planEntryId: string;
  goals: { area: string; projectId: string; created: boolean }[];
  signs: number;
  lifeShape: "set" | "kept";
  archived: string[];
}

/** Save a year plan made on /year as the person's goals, signs and plan. Saving again updates it. */
export function saveYearPlan(accessToken: string, plan: unknown): Promise<YearPlanSaved> {
  return authedPost("/api/year-plan", accessToken, plan);
}

// ── Arbor Planner books (Core's docs/planner-books.md) ───────────────────────

/** A call about someone's planner books, as it stands: the planner reads Core's own answer. */
export async function plannerBooks(accessToken: string, method: string, path = "", body?: string): Promise<Response> {
  try {
    return await fetch(`${ARBOR_CORE_URL}/api/planner-books${path}`, {
      method,
      headers: { Authorization: `Bearer ${accessToken}`, ...(body !== undefined && { "Content-Type": "application/json" }) },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
  } catch {
    throw new ArborCoreError("NETWORK", "Couldn’t reach Arbor. Try again.", 502);
  }
}
