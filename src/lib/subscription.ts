import { APP_BRANDS, type AppId } from "./brand.ts";

// How paying for Arbor works:
//
// - Every Arbor account is free. Free opens a limited version of the Arbor
//   apps. Arbor Core reports this as tier "free" on /api/me/entitlement.
// - Membership opens the full guide in every Arbor app. One membership, every
//   app (tier "member").
// - Membership is bought here by card (Stripe), or inside an app through the
//   App Store or Google Play. A store membership is managed in the store, so
//   the website never offers Stripe checkout or the Stripe portal for it.
// - The first 100 members are founding members and pay a lower thank-you
//   price. After that, the standard price applies. Arbor Core
//   decides which price someone gets (GET /api/billing/offer, and at checkout).
// - A 14-day free trial (no card, one per account) or an access code can
//   stand in for paying.

/** Legacy column on arbor_users; entitlement now comes from Arbor Core. */
export type SubscriptionTier = "free" | "beta_tester";

export type PaidPlan = "founder" | "standard";

export const PLANS: Record<
  PaidPlan,
  { name: string; price: string; cadence: string; summary: string }
> = {
  founder: {
    name: "Founding member",
    price: "£4.99",
    cadence: "per month",
    summary:
      "A thank-you price for Arbor’s first 100 members.",
  },
  standard: {
    name: "Membership",
    price: "£11.99",
    cadence: "per month",
    summary: "The full guide in every Arbor app, on one membership.",
  },
};

/** How many founding places there are (Core's STRIPE_FOUNDER_LIMIT). */
export const FOUNDING_PLACES = 100;

/** What membership includes, whichever price applies. */
export const SUBSCRIPTION_INCLUDES = [
  "The full guide in every Arbor app",
  "Guides that learn from each other across your apps",
  "Every new Arbor app as it opens",
];

/** What every Arbor account gets without a membership. */
export const FREE_TIER = {
  name: "Free",
  price: "£0",
  summary: "A limited version of the Arbor apps. No card, no end date.",
  includes: [
    "A limited version of every Arbor app",
  ],
};

/** The no-card trial Arbor Core offers once per account. */
export const TRIAL = {
  days: 14,
  summary: "Try the full guide in every Arbor app for 14 days. No card, and nothing renews.",
};

export type MembershipSource = "stripe" | "trial" | "comp" | "app_store" | "play_store";

/** Where a store membership is managed. */
export const STORES = {
  app_store: {
    name: "the App Store",
    manageLabel: "Manage in the App Store",
    manageUrl: "https://apps.apple.com/account/subscriptions",
    /** Where to look when the link can't open the list (Windows, Android). */
    onDevice: "On your iPhone: Settings › your name › Subscriptions.",
  },
  play_store: {
    name: "Google Play",
    manageLabel: "Manage in Google Play",
    manageUrl: "https://play.google.com/store/account/subscriptions",
    onDevice: "On your Android phone: Google Play › your profile › Payments & subscriptions › Subscriptions.",
  },
} as const;

/**
 * The one line under a membership that says where it was bought, so someone
 * who joined in one app knows where to cancel from another (Membership and
 * payments §6). `boughtIn` is the app id Core reports for a store membership;
 * older Cores leave it out. `currentApp` is the app that sent the person here:
 * bought in that same app, there's no need to say where to cancel. Trials,
 * access codes and no membership get no line.
 */
export function membershipOrigin(
  source: string | null | undefined,
  boughtIn?: string | null,
  currentApp?: string | null
): string | null {
  if (source === "stripe") {
    return "Paid by card on the Arbor website. It covers every Arbor app.";
  }
  if (!isStoreSource(source)) return null;
  const store = STORES[source].name;
  const app =
    boughtIn && Object.hasOwn(APP_BRANDS, boughtIn)
      ? APP_BRANDS[boughtIn as AppId].name
      : null;
  if (app && currentApp === boughtIn) {
    return `Bought in ${app}, through ${store}. It covers every Arbor app.`;
  }
  return app
    ? `Bought in ${app}, through ${store}. It covers every Arbor app. To cancel, choose ${app} in your subscriptions.`
    : `Bought through ${store}. It covers every Arbor app.`;
}

export function isStoreSource(
  source: string | null | undefined
): source is "app_store" | "play_store" {
  return source === "app_store" || source === "play_store";
}

// Comp grants with no expiry surface as this far-future sentinel from Core.
export const FAR_FUTURE = 4102444800;

/**
 * Mirrors Arbor Core's checkoutRefusal: whether this person may start a
 * Stripe checkout. A store member is refused while the store still reports the
 * membership; anyone else entitled is refused unless they're on a trial or a
 * timed access code and adding payment before it ends.
 */
export function canStartCheckout(
  view: {
    source: string | null;
    entitlement: { status: string; currentPeriodEnd: number | null };
  },
  nowSeconds: number = Math.floor(Date.now() / 1000)
): boolean {
  const { status, currentPeriodEnd } = view.entitlement;
  if (isStoreSource(view.source)) {
    return !(status === "active" || status === "trialing" || status === "past_due");
  }
  if (!hasAccess(status, currentPeriodEnd, nowSeconds)) return true;
  if (view.source === "trial") return true;
  if (view.source === "comp" && currentPeriodEnd != null && currentPeriodEnd < FAR_FUTURE) {
    return true;
  }
  return false;
}

/** Subscription statuses (from Arbor Core) that give access to the apps. */
export function hasAccess(
  status: string,
  currentPeriodEnd: number | null = null,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): boolean {
  if (status === "active" || status === "trialing") return true;
  // Stripe can allow a short grace period after a failed payment. Core supplies
  // the end of that period; once it has passed, access is no longer active.
  return status === "past_due" && currentPeriodEnd != null && nowSeconds < currentPeriodEnd;
}

/** Friendly name for the plan Core reports. */
export function planName(plan: string | null): string {
  if (plan === "founder") return PLANS.founder.name;
  if (plan === "standard") return PLANS.standard.name;
  // Temporary access is a way of receiving the Founding membership, not a
  // separate membership tier.
  if (plan === "trial" || plan === "comp") return PLANS.founder.name;
  return "Arbor subscription";
}
