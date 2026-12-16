"use server";

import {
  consentStatusForApp,
  recordConsentBatch,
  saveYearPlan,
} from "@/lib/arbor-core";
import { blockingConsents, type ConsentItem } from "@/lib/app-consent";
import { APP_ORDER, APP_BRANDS, type AppId } from "@/lib/brand";
import { APP_ROADMAP } from "@/content/roadmap";
import { AREA_BY_ID, isAreaId } from "@/lib/year/areas";
import { acceptConsentsAndSave, saveFlow, type SaveDeps, type SaveOutcome } from "@/lib/year/saveFlow";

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

export type SaveResult = SaveOutcome<AppCard, ConsentItem>;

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

const deps: SaveDeps<AppCard, ConsentItem> = {
  saveYearPlan,
  async neededConsents(token) {
    const status = await consentStatusForApp(token, CONSENT_APP);
    return blockingConsents(status.filter((s) => s.scope === "account"));
  },
  async recordConsents(token, consents) {
    await recordConsentBatch(token, consents.map((c) => ({ key: c.key, accepted: true, version: c.version })));
  },
  appCards,
};

export async function saveYearAction(plan: unknown): Promise<SaveResult> {
  const s = await session();
  if (!s) return { status: "signin" };
  return saveFlow(deps, s.token, s.email, plan);
}

/** Record the account consents the person ticked, then save. Required ones are checked again here. */
export async function acceptConsentsAndSaveAction(plan: unknown, accepted: string[]): Promise<SaveResult> {
  const s = await session();
  if (!s) return { status: "signin" };
  return acceptConsentsAndSave(deps, s.token, s.email, plan, accepted);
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
