import { fetchEntitlement } from "@/lib/arbor-core";
import { canPayEarly, canStartCheckout, isStoreSource } from "@/lib/subscription";
import { membershipOpen } from "@/content/roadmap";

export type Refusal = "store" | "active" | "waiting" | "paused";

/**
 * Whether this person can pay or use a code here, and why not.
 *
 * Already a member? Nothing to buy or redeem: one membership, one payment. A
 * store member manages it in the store and must never reach Stripe. A trial or
 * timed code may add payment before it ends. Core applies the same rule at
 * POST /api/billing/checkout.
 */
export async function checkoutRefusal(token: string, fromApp: boolean): Promise<{ refusal: Refusal | null; open: boolean }> {
  let open = membershipOpen(fromApp);
  let refusal: Refusal | null = null;
  try {
    const view = await fetchEntitlement(token);
    open ||= canPayEarly(view);
    if (!canStartCheckout(view)) refusal = isStoreSource(view.source) ? "store" : "active";
  } catch {
    // ignore: Core refuses at checkout if this read was wrong
  }
  return { refusal, open };
}
