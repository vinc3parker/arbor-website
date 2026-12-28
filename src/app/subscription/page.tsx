import type { ReactNode } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { createClient } from "@/lib/supabase-server";
import {
  canPayEarly,
  FAR_FUTURE,
  FOUNDING_PLACES,
  FREE_TIER,
  PLANS,
  STORES,
  SUBSCRIPTION_INCLUDES,
  TRIAL,
  canStartCheckout,
  hasAccess,
  isStoreSource,
  type MembershipSource,
  type PaidPlan,
} from "@/lib/subscription";
import { fetchEntitlement, fetchOffer } from "@/lib/arbor-core";
import { isRegisteredApp, sanitizeState } from "@/lib/app-auth";
import { APP_ORDER } from "@/lib/brand";
import { apps } from "@/content/apps";
import { membershipOpen, plannedFor } from "@/content/roadmap";
import { getPageSocialMetadata } from "@/lib/seo";
import { startTrialAction } from "./actions";

const title = "Arbor membership | Start free, join when you're ready";
const description = `Every Arbor account is free, with a limited version of the apps. Membership opens the full guide in every Arbor app, from £11.99 a month, with ${membershipOpen(false) ? "a 14-day free trial and " : ""}100 founding places.`;

export const metadata = {
  title,
  description,
  alternates: { canonical: "https://arborapps.co/subscription" },
  ...getPageSocialMetadata(title, description, "/subscription"),
};

function Check() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className="mt-0.5 h-4 w-4 shrink-0 text-fg-2"
      aria-hidden
    >
      <path
        d="M4 10.5 8 14.5 16 5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function appSuffix(app: string | null, state: string | null): string {
  const params = new URLSearchParams();
  if (app) params.set("app", app);
  if (state) params.set("state", state);
  const query = params.toString();
  return query ? `?${query}` : "";
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function TierCard({
  name,
  price,
  wasPrice,
  cadence,
  offer,
  description,
  includes,
  active = false,
  status,
  children,
}: {
  name: string;
  price: string;
  /** The usual price, struck through beside a discounted one. */
  wasPrice?: string;
  cadence: string;
  /** A discount callout shown under the price. */
  offer?: ReactNode;
  description: ReactNode;
  includes: string[];
  active?: boolean;
  status?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article
      className={`flex min-h-[28rem] flex-col rounded-3xl border p-6 sm:p-7 ${
        active
          ? "border-fg bg-surface shadow-[0_16px_40px_rgb(0_0_0_/_0.08)]"
          : "border-line bg-surface"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[1.375rem] font-semibold">{name}</h2>
        {status}
      </div>
      <p className="mt-8 text-4xl font-semibold tracking-tight">
        {wasPrice && (
          <>
            <s className="mr-3 text-2xl font-normal text-fg-3">{wasPrice}</s>
            <span className="sr-only">now </span>
          </>
        )}
        {price}
        <span className="ml-2 text-base font-normal tracking-normal text-fg-2">
          {cadence}
        </span>
      </p>
      {offer}
      <p className="mt-5 min-h-14 text-fg-2">{description}</p>
      <ul className="mt-8 flex flex-col gap-3 text-sm text-fg">
        {includes.map((feature) => (
          <li key={feature} className="flex gap-3">
            <Check />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      {children && <div className="mt-auto pt-8">{children}</div>}
    </article>
  );
}

const TRIAL_ERRORS: Record<string, string> = {
  NOT_OPEN: "The free trial isn’t open yet. It opens with Aevo, and yours is still there to use.",
  TRIAL_ALREADY_USED: "This account has already used its free trial.",
  ALREADY_ENTITLED: "You’re already a member, so there’s no need for a trial.",
};

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Entitlement comes from Core (owns billing); so does the current price.
  const session = user
    ? (await supabase.auth.getSession()).data.session
    : null;
  const [view, offer] = await Promise.all([
    session?.access_token
      ? fetchEntitlement(session.access_token).catch(() => null)
      : Promise.resolve(null),
    fetchOffer().catch(() => null),
  ]);
  const entStatus = view?.entitlement.status ?? "none";
  const entPlan = view?.entitlement.plan ?? null;
  const source: MembershipSource | null = view?.source ?? null;
  const periodEnd = view?.entitlement.currentPeriodEnd ?? null;
  const cancelAtPeriodEnd = view?.cancelAtPeriodEnd ?? false;
  const trialUsed = view?.trialUsed ?? false;

  const offeredPlan = offer?.plan ?? "founder";
  const price = PLANS[offeredPlan];

  // "canceled" is not access: only these statuses unlock the apps.
  const entitled = hasAccess(entStatus, periodEnd);
  const store = isStoreSource(source) ? STORES[source] : null;
  // A store member stays a member through the store's billing-retry period.
  const isStoreMember =
    store != null && (entitled || entStatus === "past_due");
  const isStripeEntitled = entitled && source === "stripe";
  const isTrial = entitled && source === "trial";
  const isComp = entitled && source === "comp";
  // Core keeps the source after a timed tester grant ends so this page can
  // ask for payment rather than treat the person as a brand-new account.
  const testerPaymentDue = source === "comp" && entStatus === "past_due";
  const isMember = entitled || isStoreMember;

  const sp = (await searchParams) ?? {};
  const rawApp = first(sp.app);
  const app = rawApp && isRegisteredApp(rawApp) ? rawApp : null;
  const joinOpen = membershipOpen(app !== null || canPayEarly(view));
  // Neither the trial nor membership can be used before there's an app.
  const waiting = !isMember && !joinOpen;
  // Core has paused new card payments. Trials, codes and existing members carry on.
  const paused = offer?.cardPayments === "paused";
  const mayCheckout = joinOpen && (view ? canStartCheckout(view) : true);
  const state = sanitizeState(first(sp.state));
  const returnSuffix = appSuffix(app, state);
  const checkoutHref = `/subscription/checkout${returnSuffix}`;
  const subscribeHref = user
    ? checkoutHref
    : `/login?redirect=${encodeURIComponent(checkoutHref)}`;
  const codeHref = returnSuffix
    ? `/subscription/checkout${returnSuffix}&method=code`
    : "/subscription/checkout?method=code";
  const publicCodeHref = user
    ? codeHref
    : `/login?redirect=${encodeURIComponent(codeHref)}`;
  // After signing in or creating an account, come back ready to start the trial.
  const trialReturnParams = new URLSearchParams({ trial: "ready" });
  if (app) trialReturnParams.set("app", app);
  if (state) trialReturnParams.set("state", state);
  const trialLoginHref = `/login?mode=signup&redirect=${encodeURIComponent(
    `/subscription?${trialReturnParams.toString()}`
  )}#trial`;

  // ── Membership status line ─────────────────────────────────────────────────
  let chipLabel: string | null = null;
  let chipClass = "border-line bg-bg text-fg-2";
  let detail = price.summary;
  const warn = "border-warning/40 bg-warning/10 text-warning";
  const good = "border-success/40 bg-success/10 text-success";

  if (isStoreMember && store) {
    if (entStatus === "past_due") {
      chipLabel = "Payment due";
      chipClass = warn;
      detail = `${capitalise(store.name)} couldn’t take your last payment. Update it there to keep your membership.`;
    } else if (cancelAtPeriodEnd && periodEnd) {
      chipLabel = "Ending";
      chipClass = warn;
      detail = `Your membership ends on ${formatDate(periodEnd)}. You can use every Arbor app until then.`;
    } else {
      chipLabel = "Active";
      chipClass = good;
      detail = periodEnd
        ? `Billed through ${store.name}. It renews on ${formatDate(periodEnd)}.`
        : `Billed through ${store.name}.`;
    }
  } else if (testerPaymentDue) {
    chipLabel = "Payment due";
    chipClass = warn;
    detail =
      paused
        ? "Your two-week tester access has ended. You can carry on as a Founding member once card payments are back."
        : "Your two-week tester access has ended. Add payment details to continue as a Founding member.";
  } else if (isStripeEntitled) {
    if (cancelAtPeriodEnd && periodEnd) {
      chipLabel = "Ending";
      chipClass = warn;
      detail = `Your membership ends on ${formatDate(periodEnd)}. You can use every Arbor app until then.`;
    } else if (entStatus === "past_due") {
      chipLabel = "Payment due";
      chipClass = warn;
      detail = periodEnd
        ? `Your last payment didn’t go through. Access continues until ${formatDate(periodEnd)}. Update your card to keep it.`
        : "Your last payment didn’t go through. Update your card to keep access.";
    } else {
      chipLabel = "Active";
      chipClass = good;
      detail = periodEnd
        ? `Your membership renews on ${formatDate(periodEnd)}.`
        : "Your membership is active.";
    }
  } else if (isTrial) {
    chipLabel = "Free trial";
    chipClass = "border-info/40 bg-info/10 text-info";
    detail = periodEnd
      ? `Your free trial runs until ${formatDate(periodEnd)}.${paused ? "" : " Join any time to keep the full guide."}`
      : "Your free trial is active.";
  } else if (isComp) {
    chipLabel = "Active";
    chipClass = good;
    detail =
      periodEnd && periodEnd < FAR_FUTURE
        ? `Your Founding membership was granted with an access code and ends on ${formatDate(periodEnd)}.`
        : "Your Founding membership was granted with an access code and has no end date.";
  }

  const quietButtonClass =
    "inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 type-label text-fg-2 transition hover:bg-raised hover:text-fg";
  // Until Core looks after cancelling, it's on Stripe's page, under Manage billing.
  // Someone whose card failed can leave too: Stripe would keep trying it.
  const cancelHere =
    (offer?.refunds === "full" || offer?.refunds === "days-kept") &&
    (isStripeEntitled || (source === "stripe" && entStatus === "past_due"));

  // ── The one button on the membership card ──────────────────────────────────
  let membershipAction: ReactNode;
  if (isStoreMember && store) {
    membershipAction = (
      <a
        href={store.manageUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`${entStatus === "past_due" ? "ui-primary" : "ui-secondary"} w-full`}
      >
        {store.manageLabel}
      </a>
    );
  } else if (isStripeEntitled || (paused && source === "stripe" && entStatus === "past_due")) {
    // While payments are paused, a member whose card failed puts it right here, not at a new checkout.
    membershipAction = (
      <Link href={`/billing/portal${returnSuffix}`} className="ui-secondary w-full">
        Manage billing
      </Link>
    );
  } else if (mayCheckout && paused) {
    membershipAction = (
      <p className="flex min-h-11 items-center justify-center text-center type-label text-fg-2">
        Card payments are paused for now
      </p>
    );
  } else if (mayCheckout) {
    membershipAction = (
      <Link href={subscribeHref} className="ui-primary w-full">
        {testerPaymentDue
          ? "Add payment details"
          : isTrial
            ? "Join to keep the full guide"
            : isComp
              ? "Set up payment early"
              : `Join for ${price.price} a month`}
      </Link>
    );
  } else if (waiting) {
    membershipAction = (
      <p className="flex min-h-11 items-center justify-center type-label text-fg-2">Opens with Aevo</p>
    );
  } else {
    membershipAction = null;
  }

  // The trial is offered once per account, to anyone who isn't a member.
  const offerTrial = !isMember && !testerPaymentDue && !trialUsed && membershipOpen(app !== null);
  const aevoDay = plannedFor("aevo");
  const trialReady = Boolean(user) && offerTrial && sp.trial === "ready";

  // Which paid card a member's status belongs on. A trial converts at
  // whichever price is open; an access code is a Founding membership.
  const memberPlan: PaidPlan =
    entPlan === "standard" || entPlan === "founder"
      ? entPlan
      : entPlan === "comp"
        ? "founder"
        : offeredPlan;
  const statusChip = chipLabel ? (
    <span className={`shrink-0 rounded-full border px-3 py-1 text-sm ${chipClass}`}>
      {chipLabel}
    </span>
  ) : null;
  // One membership card: a member sees their own price; anyone else sees the
  // price that's open now (Core decides), with the founding discount if open.
  const hasMembership = isMember || testerPaymentDue;
  const cardPlan: PaidPlan = hasMembership ? memberPlan : offeredPlan;
  const foundingDiscount = Math.round(
    (1 - parseFloat(PLANS.founder.price.slice(1)) / parseFloat(PLANS.standard.price.slice(1))) * 100
  );

  const trialSecondary = user ? (
    <form action={startTrialAction} className="mt-3">
      {app && <input type="hidden" name="app" value={app} />}
      {state && <input type="hidden" name="state" value={state} />}
      <button type="submit" className={quietButtonClass}>
        Or try it free for {TRIAL.days} days
      </button>
    </form>
  ) : (
    <Link href={trialLoginHref} className={`mt-3 ${quietButtonClass}`}>
      Or try it free for {TRIAL.days} days
    </Link>
  );
  const trialPrimary = (label: string) =>
    user ? (
      <form action={startTrialAction}>
        {app && <input type="hidden" name="app" value={app} />}
        {state && <input type="hidden" name="state" value={state} />}
        <button type="submit" className="ui-primary w-full sm:w-auto">
          {label}
        </button>
      </form>
    ) : (
      <Link href={trialLoginHref} className="ui-primary w-full sm:w-auto">
        {label}
      </Link>
    );
  const trialError = first(sp.trial_error);
  const notice =
    sp.billing === "active"
      ? { kind: "ok", text: "You’re already a member. Thank you for being here." }
      : sp.billing === "waiting"
        ? { kind: "ok", text: "Membership isn’t open yet, so nothing has been charged. It opens with Aevo." }
      : sp.billing === "paused"
        ? { kind: "ok", text: "We’ve paused new card payments for a little while, so nothing has been charged. Everything you have now still works. Please come back soon." }
      : sp.billing === "cancelled-refund"
        ? { kind: "ok", text: "Your membership has ended, and your refund is going back the way you paid. We’ll email you the details." }
      : sp.billing === "cancelled-later"
        ? { kind: "ok", text: "Your membership is cancelled, and you won’t be charged again. You can use the full guide until it ends. We’ll email you the details." }
      : sp.billing === "cancelled"
        ? { kind: "ok", text: "Your membership has ended, and you won’t be charged again. We’ll email you the details." }
      : sp.billing === "kept"
        ? { kind: "ok", text: "You’re staying a member. It renews as before." }
      : sp.billing === "store" || sp.billing === "STORE_MANAGED" || sp.billing === "STORE_MEMBER"
        ? {
            kind: "ok",
            text: store
              ? `Your membership is billed through ${store.name}, so you manage it there.`
              : "Your membership is billed through the App Store or Google Play, so you manage it there.",
          }
        : sp.billing === "unavailable"
          ? { kind: "err", text: "Payments aren’t available right now. Nothing has been charged. Try again in a little while." }
          : sp.billing
            ? { kind: "err", text: "Something went wrong on our side. Nothing has been charged. Try again in a moment." }
            : sp.code === "redeemed"
              ? { kind: "ok", text: "Code accepted. You now have access to every Arbor app." }
              : sp.trial === "started"
                ? { kind: "ok", text: `Your ${TRIAL.days}-day free trial has started. Every Arbor guide is open to you.` }
                : trialError
                  ? { kind: "err", text: TRIAL_ERRORS[trialError] ?? "We couldn’t start your trial. Try again in a moment." }
                  : null;

  return (
    <main className="min-h-screen bg-bg text-fg">
      <Navbar />

      <section className="page-shell">
        <h1 className="ui-title">Start free. {waiting ? "Join when Aevo is out." : "Join when you’re ready."}</h1>
        <p className="mt-3 max-w-2xl text-lg text-fg-2">
          Every Arbor account is free, with a limited version of the apps. Membership opens
          the full guide in every Arbor app.
        </p>

        {notice && (
          <p
            role="status"
            className={`mt-5 rounded-xl border px-4 py-3 text-base ${
              notice.kind === "ok"
                ? "border-success/40 bg-success/10 text-success"
                : "border-danger/40 bg-danger/10 text-danger"
            }`}
          >
            {notice.text}
          </p>
        )}

        {offerTrial && (
          <div
            id="trial"
            className={`mt-8 flex scroll-mt-32 flex-col gap-5 rounded-3xl border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7 ${
              trialReady ? "border-fg bg-surface shadow-[0_16px_40px_rgb(0_0_0_/_0.08)]" : "border-line bg-raised"
            }`}
          >
            <div>
              <h2 className="text-[1.375rem] font-semibold">
                {trialReady ? "Your account is ready. " : ""}Try the full guide free for {TRIAL.days} days.
              </h2>
              <p className="mt-1 text-fg-2">
                Every Arbor app, every guide. No card, and nothing renews. When it ends you
                keep your free account.
              </p>
            </div>
            <div className="shrink-0">
              {trialPrimary(trialReady ? `Start my ${TRIAL.days}-day trial` : "Start free trial")}
            </div>
          </div>
        )}

        {waiting && (
          <div
            id="trial"
            className="mt-8 flex scroll-mt-32 flex-col gap-5 rounded-3xl border border-line bg-raised p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7"
          >
            <div>
              <h2 className="text-[1.375rem] font-semibold">Membership opens with Aevo</h2>
              <p className="mt-1 text-fg-2">
                {aevoDay ? `Aevo is planned for ${aevoDay}. ` : ""}Once it’s out, you can{" "}
                {trialUsed ? "" : `try the full guide free for ${TRIAL.days} days with no card, or `}join for {price.price} a month.
              </p>
            </div>
            <Link href="/early-access" className="ui-primary w-full shrink-0 sm:w-auto">
              Join the waitlist
            </Link>
          </div>
        )}

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <TierCard
            name={FREE_TIER.name}
            price={FREE_TIER.price}
            cadence="always"
            description={FREE_TIER.summary}
            includes={FREE_TIER.includes}
            active={Boolean(user) && !isMember && !testerPaymentDue}
            status={
              user && !isMember && !testerPaymentDue ? (
                <span className="shrink-0 rounded-full border border-line bg-bg px-3 py-1 text-sm text-fg-2">
                  Your account
                </span>
              ) : undefined
            }
          >
            {!user ? (
              <Link href="/login?mode=signup" className="ui-secondary w-full">
                Create a free account
              </Link>
            ) : !isMember ? (
              <Link href="/guides" className="ui-secondary w-full">
                Get the apps
              </Link>
            ) : null}
          </TierCard>

          <TierCard
            name={PLANS.standard.name}
            price={PLANS[cardPlan].price}
            wasPrice={cardPlan === "founder" ? PLANS.standard.price : undefined}
            cadence={PLANS[cardPlan].cadence}
            offer={
              cardPlan === "founder" ? (
                <p className="mt-4 inline-flex w-fit items-center gap-2 rounded-full border border-success/40 bg-success/10 px-3 py-1 text-sm font-medium text-success">
                  {hasMembership
                    ? "Your founding member price"
                    : `${foundingDiscount}% off for the first ${FOUNDING_PLACES} members`}
                </p>
              ) : undefined
            }
            description={
              chipLabel
                ? detail
                : cardPlan === "founder"
                  ? `${PLANS.standard.summary} Join as one of the first ${FOUNDING_PLACES} members and keep the ${PLANS.founder.price} price.`
                  : PLANS.standard.summary
            }
            includes={SUBSCRIPTION_INCLUDES}
            active={hasMembership || !user}
            status={statusChip ?? undefined}
          >
            {membershipAction}
            {cancelHere && (
              <Link href="/subscription/cancel" className={`mt-3 ${quietButtonClass}`}>
                {cancelAtPeriodEnd ? "Keep my membership" : "Cancel membership"}
              </Link>
            )}
            {offerTrial && trialSecondary}
          </TierCard>
        </div>

        {!isMember && (
          <p className="mt-6 text-center type-caption text-fg-2">
            Joined in an Arbor app? Sign in and your membership is here. Have an access code?{" "}
            <Link href={publicCodeHref} className="font-medium text-fg underline underline-offset-4">
              Use it instead
            </Link>
          </p>
        )}

        <section className="mt-20 border-t border-line pt-16" aria-labelledby="included-services">
          <h2 id="included-services" className="type-h1 max-w-3xl">
            Eight guides for the different parts of life.
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-fg-2">
            Your membership covers every Arbor guide as it becomes available. Each has
            its own focus, while Arbor helps them work from one shared understanding of you.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {APP_ORDER.map((id) => {
              const service = apps[id];
              return (
                <Link
                  key={id}
                  href={`/${id}`}
                  className="group rounded-2xl border border-line bg-surface p-5 transition hover:border-fg-3 hover:bg-raised"
                >
                  <p className="text-lg font-semibold">{service.name}</p>
                  <p className="mt-1 text-sm font-medium text-fg-2">{service.guide.role}</p>
                  <p className="mt-3 text-sm leading-relaxed text-fg-2">
                    {service.overviewTitle}
                  </p>
                  <span className="mt-4 inline-block text-sm font-medium text-fg underline-offset-4 group-hover:underline">
                    Explore {service.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <p className="mt-6 type-caption text-fg-2">
          <Link href={user ? "/account" : "/"} className="ui-back">
            {user ? "Back to your account" : "Back to Arbor"}
          </Link>
        </p>
      </section>

      <Footer />
    </main>
  );
}
