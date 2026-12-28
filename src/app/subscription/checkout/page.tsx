import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { createClient } from "@/lib/supabase-server";
import { ArborCoreError, createCheckout, fetchOffer, type StartNow } from "@/lib/arbor-core";
import { isRegisteredApp, sanitizeState } from "@/lib/app-auth";
import { PLANS, type PaidPlan } from "@/lib/subscription";
import { backOnDay5 } from "@/lib/refund-example";
import { LEGAL_META } from "@/content/legal";
import { MembershipTerms } from "./MembershipTerms";
import { EmbeddedCheckoutForm } from "./EmbeddedCheckoutForm";
import { StartNowCheckout } from "./StartNowCheckout";
import { checkoutRefusal } from "./refusal";
import { redeemCodeAction } from "../actions";

export const metadata = {
  title: "Join | Arbor",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

type SearchParams = { [k: string]: string | string[] | undefined };

function query(params: Record<string, string | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
  const q = p.toString();
  return q ? `?${q}` : "";
}

// Messages for Core's redeem error codes.
const CODE_ERRORS: Record<string, string> = {
  CODE_EXHAUSTED: "That code has already been used as many times as it allows.",
  CODE_ALREADY_REDEEMED:
    "You’ve already used that code. Your original tester access can’t be restarted.",
  CODE_EXPIRED: "That code has expired.",
  INVALID_CODE: "That code isn’t valid. Check it and try again.",
  ALREADY_MEMBER: "You already have a paid membership, so there’s no need for a code.",
  empty: "Enter your code to continue.",
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const sp = await searchParams;
  const appRaw = typeof sp.app === "string" ? sp.app : undefined;
  const app = appRaw && isRegisteredApp(appRaw) ? appRaw : undefined;
  const state = sanitizeState(typeof sp.state === "string" ? sp.state : undefined) ?? undefined;
  const method = sp.method === "code" ? "code" : "card";
  const promo = sp.promo === "BETA" ? "BETA" : undefined;
  const codeError = typeof sp.code_error === "string" ? sp.code_error : undefined;

  const here = `/subscription/checkout${query({ app, state, method: method === "code" ? "code" : undefined, promo })}`;
  const back = `/subscription${query({ app, state })}`;

  if (!user) redirect(`/login?redirect=${encodeURIComponent(here)}`);

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token ?? null;
  if (!token) redirect(`/login?redirect=${encodeURIComponent(here)}`);

  const allowed = await checkoutRefusal(token, app !== undefined);
  const open = allowed.open;
  let refusal = allowed.refusal;
  // Nobody pays before there's an app to use. An access code still works.
  if (!open && method === "card") refusal ??= "waiting";
  if (refusal) {
    redirect(`/subscription${query({ billing: refusal, app, state })}`);
  }

  // Card: create the Checkout Session server-side so failures are visible, not
  // blank. Skipped for codes — starting a session reserves a founding place.
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  let clientSecret: string | null = null;
  let plan: PaidPlan | undefined;
  // Core wants a box ticked before it opens the form, so that opens later, in the browser.
  let startNow: StartNow | null = null;
  let errorMsg: string | null = null;
  if (method === "card") {
    if (!publishableKey) {
      errorMsg = "Payments aren’t set up on the website yet.";
    } else {
      try {
        const offer = await fetchOffer({ fresh: true });
        if (offer.cardPayments === "paused") {
          refusal = "paused";
        } else if (offer.startNow) {
          startNow = offer.startNow;
          plan = offer.plan;
        } else {
          const result = await createCheckout(token, { app, state });
          clientSecret = result.clientSecret;
          plan = result.plan;
        }
      } catch (err) {
        if (err instanceof ArborCoreError && err.code === "PAYMENTS_PAUSED") {
          refusal = "paused";
        } else if (err instanceof ArborCoreError && (err.code === "STORE_MEMBER" || err.code === "ALREADY_MEMBER")) {
          refusal = err.code === "STORE_MEMBER" ? "store" : "active";
        } else {
          errorMsg =
            err instanceof ArborCoreError
              ? err.message
              : "We couldn’t reach the payment service. Nothing has been charged.";
        }
      }
    }
  }
  if (refusal) {
    redirect(`/subscription${query({ billing: refusal, app, state })}`);
  }
  const price = plan ? PLANS[plan] : null;
  // Only a code gets this far while card payments are paused: Core has refused a card above.
  const paused = method === "code" && (await fetchOffer().catch(() => null))?.cardPayments === "paused";
  const cardOpen = open && !paused;

  const tabClass = (active: boolean) =>
    `flex min-h-11 flex-1 items-center justify-center rounded-xl px-4 type-label transition ${
      active ? "bg-bg text-fg shadow-sm" : "text-fg-2 hover:text-fg"
    }`;

  return (
    <main className="min-h-screen bg-bg text-fg">
      <Navbar />
      <section className="page-shell page-shell-narrow">
        <h1 className="ui-title">Join Arbor</h1>
        <p className="mt-3 text-fg-2">
          One membership opens the full guide in every Arbor app.{" "}
          {!open
            ? "You can pay by card once Aevo is out."
            : paused
              ? "New card payments are paused for a little while, but a code still works."
              : "Pay by card, or use a code if you have one."}
        </p>

        {/* Pay or use a code */}
        {cardOpen && <nav aria-label="How to subscribe" className="mt-8 flex gap-1 rounded-2xl bg-surface p-1">
          <Link
            href={`/subscription/checkout${query({ app, state })}`}
            aria-current={method === "card" ? "page" : undefined}
            className={tabClass(method === "card")}
          >
            Pay by card
          </Link>
          <Link
            href={`/subscription/checkout${query({ app, state, method: "code", promo })}`}
            aria-current={method === "code" ? "page" : undefined}
            className={tabClass(method === "code")}
          >
            Use a code
          </Link>
        </nav>}

        {method === "card" && startNow && plan && publishableKey ? (
          <StartNowCheckout
            plans={{
              founder: { ...PLANS.founder, day5: backOnDay5(PLANS.founder.price) },
              standard: { ...PLANS.standard, day5: backOnDay5(PLANS.standard.price) },
            }}
            offered={plan}
            startNow={startNow}
            email={LEGAL_META.contactEmail}
            publishableKey={publishableKey}
            app={app}
            state={state}
          />
        ) : method === "card" ? (
          <>
            {price && (
              <MembershipTerms
                name={price.name}
                summary={price.summary}
                price={price.price}
                email={LEGAL_META.contactEmail}
              />
            )}

            {clientSecret && publishableKey ? (
              <>
                <p className="mt-6 type-caption text-fg-2">Secure payment by Stripe.</p>
                <EmbeddedCheckoutForm publishableKey={publishableKey} clientSecret={clientSecret} />
              </>
            ) : (
              <div role="alert" className="mt-6 rounded-2xl border border-danger/40 bg-danger/10 p-5">
                <p className="type-label text-danger">We couldn’t open the payment form</p>
                <p className="mt-2 text-danger">{errorMsg}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href={`/subscription/checkout${query({ app, state })}`} className="ui-primary">
                    Try again
                  </Link>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="ui-surface mt-6 p-6 sm:p-8">
            <h2 className="text-xl font-semibold">
              {promo ? "Start your 14-day beta access" : "Use a code"}
            </h2>
            <p className="mt-2 text-fg-2">
              {promo
                ? "Use BETA for full tester access. No card is required and nothing renews automatically."
                : "If you’ve been given an Arbor code, enter it here."}
            </p>
            <form action={redeemCodeAction} className="mt-6 flex flex-col gap-3 sm:flex-row">
              {app && <input type="hidden" name="app" value={app} />}
              {state && <input type="hidden" name="state" value={state} />}
              <label htmlFor="code" className="sr-only">
                Code
              </label>
              <input
                id="code"
                name="code"
                required
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                defaultValue={promo}
                placeholder="Enter your code"
                aria-invalid={codeError ? true : undefined}
                aria-describedby={codeError ? "code-error" : undefined}
                className="ui-field uppercase placeholder:normal-case"
              />
              <button type="submit" className="ui-primary shrink-0">
                Use code
              </button>
            </form>
            {codeError && (
              <p id="code-error" role="alert" className="mt-3 type-caption text-danger">
                {CODE_ERRORS[codeError] ??
                  "We couldn’t check that code just now. Try again in a moment."}
              </p>
            )}
          </div>
        )}

        <p className="mt-10 type-caption text-fg-2">
          <Link href={back} className="ui-back">
            Back to your subscription
          </Link>
        </p>
      </section>
      <Footer />
    </main>
  );
}
