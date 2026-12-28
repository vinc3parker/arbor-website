"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { ArborCoreError, cancelMembership, keepMembership } from "@/lib/arbor-core";

const HERE = "/subscription/cancel";

async function accessToken(): Promise<string> {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) redirect(`/login?redirect=${encodeURIComponent(HERE)}`);
  return session.access_token;
}

/** Cancels exactly what the page showed. If that has changed, they see the new version first. */
export async function cancelMembershipAction(formData: FormData): Promise<void> {
  const token = await accessToken();
  const kind = String(formData.get("kind") ?? "");
  const refund = formData.has("refund") ? Number(formData.get("refund")) : undefined;

  let dest = `/subscription?billing=${kind === "first-14-days" ? "cancelled-refund" : kind === "later" ? "cancelled-later" : "cancelled"}`;
  try {
    await cancelMembership(token, { kind, refund });
  } catch (err) {
    dest = `${HERE}?problem=${err instanceof ArborCoreError && err.code === "CHANGED" ? "changed" : "failed"}`;
  }
  redirect(dest);
}

export async function keepMembershipAction(): Promise<void> {
  const token = await accessToken();
  let dest = `${HERE}?problem=failed`;
  try {
    const { ok } = await keepMembership(token);
    dest = ok ? "/subscription?billing=kept" : `${HERE}?problem=changed`;
  } catch {
    // The page says it didn't work, and how things stand.
  }
  redirect(dest);
}
