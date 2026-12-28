import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { createClient } from "@/lib/supabase-server";
import { fetchCancelView, fetchEntitlement, type CancelView } from "@/lib/arbor-core";
import { isStoreSource } from "@/lib/subscription";
import { LEGAL_META } from "@/content/legal";
import { SubmitButton } from "./SubmitButton";
import { cancelMembershipAction, keepMembershipAction } from "./actions";

export const metadata = {
  title: "Cancel your membership | Arbor",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const PROBLEMS: Record<string, string> = {
  changed: "This has changed since you opened the page, so nothing has happened yet. Here’s how it stands now.",
  failed: "We couldn’t do that just now. Check below to see how your membership stands, and try again.",
};

const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;
const longDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** What cancelling would do, in the words Vince agreed on 28 December 2026. */
function words(view: Exclude<CancelView, { kind: "none" }>): {
  title: string;
  lead: string;
  sum?: ReactNode;
  more: string;
  yes?: string;
} {
  const free = "Your account goes back to free, and everything you’ve made stays yours.";
  switch (view.kind) {
    case "first-14-days": {
      const back = pounds(view.refund);
      return {
        title: "Cancel your membership?",
        lead: "You’re in your first 14 days, so your membership would end now and you’d get money back.",
        sum: (
          <dl className="mt-7 rounded-2xl border border-line px-5 py-1.5 sm:px-6">
            {[
              ["You paid", pounds(view.paid)],
              ...(view.kept > 0
                ? [[view.days === 1 ? "The day you’ve had" : `The ${view.days} days you’ve had`, pounds(view.kept)]]
                : []),
              ["You get back", back],
            ].map(([label, amount], i, all) => (
              <div
                key={label}
                className={`flex justify-between gap-4 border-line py-4 [&:not(:first-child)]:border-t ${
                  i === all.length - 1 ? "font-semibold" : ""
                }`}
              >
                <dt className={i === all.length - 1 ? "" : "font-medium"}>{label}</dt>
                <dd className="tabular-nums">{amount}</dd>
              </div>
            ))}
          </dl>
        ),
        more: `It goes back the way you paid. Banks usually take 5 to 10 working days to show it. ${free}`,
        yes: `Cancel and get ${back} back`,
      };
    }
    case "later":
      return {
        title: "Cancel your membership?",
        lead: `You’d keep the full guide until ${longDate(view.ends)}, the end of the month you’ve paid for. You won’t be charged again.`,
        more: `After that your account goes back to free, and everything you’ve made stays yours.${
          view.founder ? " Your founding price ends with your membership." : ""
        }`,
        yes: "Cancel my membership",
      };
    case "unpaid":
      return {
        title: "Cancel your membership?",
        lead: "Your last payment didn’t go through, so your membership would end now. You won’t be charged again.",
        more: free,
        yes: "Cancel my membership",
      };
    case "ending":
      return {
        title: `Your membership ends on ${longDate(view.ends)}`,
        lead: "You’ve cancelled, so you won’t be charged again. You can use the full guide until then.",
        more: `Changed your mind? Keep it, and it renews on ${longDate(view.ends)} as before.${
          view.founder ? " You’d keep your founding price too." : ""
        }`,
      };
  }
}

export default async function CancelPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const token = user ? (await supabase.auth.getSession()).data.session?.access_token : null;
  if (!token) redirect(`/login?redirect=${encodeURIComponent("/subscription/cancel")}`);

  const { problem } = await searchParams;
  const view = await fetchCancelView(token).catch(() => null);
  if (view?.kind === "none") {
    const mine = await fetchEntitlement(token).catch(() => null);
    if (isStoreSource(mine?.source)) redirect("/subscription?billing=store");
    // A website member with nothing for Core to do: they cancel on Stripe's page, as before.
    const paying = mine?.source === "stripe" && ["active", "trialing", "past_due"].includes(mine.entitlement.status);
    if (paying) redirect("/billing/portal");
    redirect("/subscription");
  }

  const say = view ? words(view) : null;
  return (
    <main className="min-h-screen bg-bg text-fg">
      <Navbar />
      <section className="page-shell page-shell-narrow">
        {say && view ? (
          <div className="max-w-lg">
            <h1 className="ui-title">{say.title}</h1>
            {typeof problem === "string" && PROBLEMS[problem] && (
              <p role="alert" className="mt-5 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-warning">
                {PROBLEMS[problem]}
              </p>
            )}
            <p className="mt-3 text-lg text-fg-2">{say.lead}</p>
            {say.sum}
            <p className="mt-5 text-fg-2">{say.more}</p>
            <div className="mt-8 flex flex-col gap-3">
              {say.yes ? (
                <>
                  <form action={cancelMembershipAction}>
                    <input type="hidden" name="kind" value={view.kind} />
                    {view.kind === "first-14-days" && <input type="hidden" name="refund" value={view.refund} />}
                    <SubmitButton className="ui-primary w-full" busy="Cancelling…">{say.yes}</SubmitButton>
                  </form>
                  <Link href="/subscription" className="ui-secondary w-full">
                    Keep my membership
                  </Link>
                </>
              ) : (
                <>
                  <form action={keepMembershipAction}>
                    <SubmitButton className="ui-primary w-full" busy="One moment…">Keep my membership</SubmitButton>
                  </form>
                  <Link href="/subscription" className="ui-secondary w-full">
                    Leave it cancelled
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            <h1 className="ui-title">We couldn’t load your membership</h1>
            <p className="mt-3 text-lg text-fg-2">Nothing has changed. Try again in a moment, or email us and we’ll cancel it for you.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/subscription/cancel" className="ui-primary">Try again</Link>
              <a href={`mailto:${LEGAL_META.contactEmail}`} className="ui-secondary">Email us</a>
            </div>
          </>
        )}
      </section>
      <Footer />
    </main>
  );
}
