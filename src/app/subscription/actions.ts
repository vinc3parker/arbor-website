"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { ArborCoreError, createCheckout, redeemCode, startTrial } from "@/lib/arbor-core";
import type { PaidPlan } from "@/lib/subscription";
import { isRegisteredApp, sanitizeState } from "@/lib/app-auth";
import { membershipOpen } from "@/content/roadmap";
import { checkoutRefusal } from "./checkout/refusal";

// The signed-in user's Core access token, from the website's Supabase session.
async function accessToken(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

function query(params: Record<string, string | undefined | null>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
  return p.toString();
}

/**
 * Redeem an access code instead of paying. Success goes to the subscription
 * page; a problem goes back to the code form with the reason.
 */
export async function redeemCodeAction(formData: FormData): Promise<void> {
  const rawApp = formData.get("app");
  const app = typeof rawApp === "string" && isRegisteredApp(rawApp) ? rawApp : null;
  const rawState = formData.get("state");
  const state = sanitizeState(typeof rawState === "string" ? rawState : undefined);
  const codeForm = (error: string) =>
    `/subscription/checkout?${query({ app, state, method: "code", code_error: error })}`;

  const token = await accessToken();
  if (!token) redirect(`/login?redirect=${encodeURIComponent(`/subscription/checkout?${query({ app, state, method: "code" })}`)}`);

  const code = String(formData.get("code") ?? "").trim();
  if (!code) redirect(codeForm("empty"));

  let dest = `/subscription?${query({ code: "redeemed", app, state })}`;
  try {
    await redeemCode(token!, code);
  } catch (err) {
    dest = codeForm(err instanceof ArborCoreError ? err.code : "ERROR");
  }
  redirect(dest);
}

/**
 * Start the 14-day, no-card trial (one per account, from Arbor Core). Success
 * and any refusal both land back on the membership page. The page doesn't offer
 * it before it opens, but one left open in a tab still could.
 */
export async function startTrialAction(formData: FormData): Promise<void> {
  const rawApp = formData.get("app");
  const app = typeof rawApp === "string" && isRegisteredApp(rawApp) ? rawApp : null;
  const rawState = formData.get("state");
  const state = sanitizeState(typeof rawState === "string" ? rawState : undefined);

  if (!membershipOpen(app !== null)) redirect(`/subscription?${query({ trial_error: "NOT_OPEN", state })}`);

  const token = await accessToken();
  if (!token) redirect(`/login?redirect=${encodeURIComponent(`/subscription?${query({ app, state })}`)}`);

  let dest = `/subscription?${query({ trial: "started", app, state })}`;
  try {
    await startTrial(token!);
  } catch (err) {
    dest = `/subscription?${query({ trial_error: err instanceof ArborCoreError ? err.code : "ERROR", app, state })}`;
  }
  redirect(dest);
}

/** Opens the card form, once someone has ticked the box above it. */
export async function openCardForm(asked: {
  app?: string;
  state?: string;
  startNow: string;
}): Promise<{ clientSecret: string; plan: PaidPlan } | { problem: string } | { goTo: string }> {
  const app = asked.app && isRegisteredApp(asked.app) ? asked.app : undefined;
  const state = sanitizeState(asked.state) ?? undefined;
  const back = (billing: string) => ({ goTo: `/subscription?${query({ billing, app, state })}` });

  const token = await accessToken();
  if (!token) return { goTo: `/login?redirect=${encodeURIComponent(`/subscription/checkout?${query({ app, state })}`)}` };
  const { refusal, open } = await checkoutRefusal(token, app !== undefined);
  if (refusal) return back(refusal);
  if (!open) return back("waiting");

  try {
    const { clientSecret, plan } = await createCheckout(token, { app, state, startNow: String(asked.startNow) });
    return { clientSecret, plan: plan ?? "founder" };
  } catch (err) {
    const code = err instanceof ArborCoreError ? err.code : "";
    if (code === "PAYMENTS_PAUSED") return back("paused");
    if (code === "STORE_MEMBER") return back("store");
    if (code === "ALREADY_MEMBER") return back("active");
    if (code === "START_NOW_NEEDED") return { problem: "The words by the box have changed. Reload this page to see them." };
    return {
      problem: err instanceof ArborCoreError ? err.message : "We couldn’t reach the payment service. Nothing has been charged.",
    };
  }
}
