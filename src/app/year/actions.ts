"use server";

import {
  ArborCoreError,
  consentStatusForApp,
  recordConsentBatch,
  saveYearPlan,
} from "@/lib/arbor-core";
import { blockingConsents, type ConsentItem } from "@/lib/app-consent";
import { APP_ORDER, APP_BRANDS, type AppId } from "@/lib/brand";
import { APP_ROADMAP } from "@/content/roadmap";
import { AREA_BY_ID, isAreaId } from "@/lib/year/areas";

// Saving an Arbor Year plan (docs/arbor-year.md §3.7, §5). The draft lives in
// the browser; this sends it to Core with the person's token, which comes from
// the website's own sign-in and never reaches the browser.

export type AppCard = {
  area: string;
  app: AppId;
  name: string;
  /** ready: there's a download or test link; later: not out yet. */
  state: "ready" | "later";
  href: string | null;
  stage: string;
};

export type SaveResult =
  | { status: "signin" }
  | { status: "consent"; consents: ConsentItem[] }
  | { status: "saved"; goals: number; signs: number; lifeShape: "set" | "kept"; cards: AppCard[]; email: string | null }
  | { status: "error"; message: string };

/** The consent keys Core asks for on the account, not for one app. Any app id reads them. */
const CONSENT_APP = "thrive";

async function session(): Promise<{ token: string; email: string | null } | null> {
  try {
    const { createClient } = await import("@/lib/supabase-server");
    const supabase = await createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token ? { token: session.access_token, email: session.user?.email ?? null } : null;
  } catch {
    return null;
  }
}

async function downloadLinks(): Promise<Partial<Record<AppId, string | null>>> {
  try {
    const { getDownloadLinks } = await import("@/lib/app-states");
    return await getDownloadLinks();
  } catch {
    return {};
  }
}

async function appCards(areas: string[]): Promise<AppCard[]> {
  const links = await downloadLinks();
  return areas.filter(isAreaId).map((areaId) => {
    const area = AREA_BY_ID[areaId];
    const roadmap = APP_ROADMAP[area.app];
    const href = links[area.app] ?? null;
    const state: AppCard["state"] = roadmap.stage === "testing" && href ? "ready" : "later";
    return {
      area: areaId,
      app: area.app,
      name: APP_BRANDS[area.app].name,
      state,
      href: state === "later" ? `/${area.app}` : href,
      stage: roadmap.label,
    };
  }).sort((a, b) => APP_ORDER.indexOf(a.app) - APP_ORDER.indexOf(b.app));
}

function areasIn(plan: unknown): string[] {
  const intentions = (plan as { intentions?: { area?: unknown }[] } | null)?.intentions;
  const seeds = (plan as { seeds?: Record<string, number> } | null)?.seeds ?? {};
  const fromIntentions = Array.isArray(intentions) ? intentions.map((i) => String(i.area)) : [];
  return [...new Set([...fromIntentions, ...Object.keys(seeds)])];
}

async function save(token: string, email: string | null, plan: unknown): Promise<SaveResult> {
  try {
    const saved = await saveYearPlan(token, plan);
    return {
      status: "saved",
      goals: saved.goals.length,
      signs: saved.signs,
      lifeShape: saved.lifeShape,
      cards: await appCards(areasIn(plan)),
      email,
    };
  } catch (err) {
    if (err instanceof ArborCoreError && err.code === "CONSENT_REQUIRED") {
      const status = await consentStatusForApp(token, CONSENT_APP);
      return { status: "consent", consents: blockingConsents(status.filter((s) => s.scope === "account")) };
    }
    if (err instanceof ArborCoreError && err.status === 401) return { status: "signin" };
    return {
      status: "error",
      message:
        err instanceof ArborCoreError && err.code === "NETWORK"
          ? "We couldn't reach Arbor just now. Your year is still here, so try again in a moment."
          : "We couldn't save your year just now. It's still here on this device, so try again in a moment.",
    };
  }
}

export async function saveYearAction(plan: unknown): Promise<SaveResult> {
  const s = await session();
  if (!s) return { status: "signin" };
  return save(s.token, s.email, plan);
}

/** Record the account consents the person ticked, then save. Required ones are checked again here. */
export async function acceptConsentsAndSaveAction(plan: unknown, accepted: string[]): Promise<SaveResult> {
  const s = await session();
  if (!s) return { status: "signin" };
  try {
    const status = await consentStatusForApp(s.token, CONSENT_APP);
    const needed = blockingConsents(status.filter((c) => c.scope === "account"));
    const ticked = new Set(accepted);
    if (needed.some((c) => !ticked.has(c.key))) {
      return { status: "consent", consents: needed };
    }
    if (needed.length) {
      await recordConsentBatch(s.token, needed.map((c) => ({ key: c.key, accepted: true, version: c.version })));
    }
  } catch {
    return { status: "error", message: "We couldn't save your choices just now. Please try again." };
  }
  return save(s.token, s.email, plan);
}

/** One tap: "Tell me when it opens", using the signed-in person's email. */
export async function earlyAccessAction(app: string): Promise<{ ok: boolean }> {
  if (!(APP_ORDER as string[]).includes(app)) return { ok: false };
  const s = await session();
  if (!s?.email) return { ok: false };
  try {
    const { supabase } = await import("@/lib/supabase");
    const { error } = await supabase.from("waitlist").insert({ email: s.email, source: `arbor_year:${app}` });
    return { ok: !error || error.code === "23505" };
  } catch {
    return { ok: false };
  }
}
