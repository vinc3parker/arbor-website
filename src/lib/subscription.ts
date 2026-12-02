// How paying for Arbor works:
//
// - Every Arbor account is free. Free opens Salus: the journal, check-ins,
//   quizzes and on-device insights, plus a small monthly taste of the guide
//   (3 conversations and 1 weekly reflection). Arbor Core reports this as
//   tier "free" on /api/me/entitlement.
// - Membership opens the full guide in every Arbor app. One membership, every
//   app (tier "member").
// - Membership is bought here by card (Stripe), or inside an app through the
//   App Store or Google Play. A store membership is managed in the store, so
//   the website never offers Stripe checkout or the Stripe portal for it.
// - The first 100 members are founding members and pay only what it costs to
//   run their account. After that, the standard price applies. Arbor Core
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
    price: "£4",
    cadence: "per month",
    summary:
      "For Arbor’s first 100 members, Arbor costs only what it takes to run your account.",
  },
  standard: {
    name: "Arbor",
    price: "£9.99",
    cadence: "per month",
    summary: "One subscription for every Arbor app.",
  },
};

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
  summary: "Start with Salus. No card, no end date.",
  includes: [
    "Journal, check-ins, quizzes and on-device insights in Salus",
    "3 guide conversations and 1 weekly reflection a month",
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
  },
  play_store: {
    name: "Google Play",
    manageLabel: "Manage in Google Play",
    manageUrl: "https://play.google.com/store/account/subscriptions",
  },
} as const;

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
