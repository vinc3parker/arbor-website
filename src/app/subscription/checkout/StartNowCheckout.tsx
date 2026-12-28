"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StartNow } from "@/lib/arbor-core";
import type { PaidPlan } from "@/lib/subscription";
import { openCardForm } from "../actions";
import { EmbeddedCheckoutForm } from "./EmbeddedCheckoutForm";
import { MembershipTerms } from "./MembershipTerms";

export interface PlanShown {
  name: string;
  summary: string;
  price: string;
  /** What cancelling on day 5 gives back. */
  day5: string;
}

/**
 * The card form opens once someone has ticked that they want to start now and
 * would pay for the days they've had. Core won't take a payment without it, and
 * keeps when they ticked it and the words.
 */
export function StartNowCheckout({
  plans,
  offered,
  startNow,
  email,
  publishableKey,
  app,
  state,
}: {
  plans: Record<PaidPlan, PlanShown>;
  offered: PaidPlan;
  startNow: StartNow;
  email: string;
  publishableKey: string;
  app?: string;
  state?: string;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState(offered);
  const [ticked, setTicked] = useState(false);
  const [form, setForm] = useState<{ clientSecret: string; plan: PaidPlan } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  const [opening, start] = useTransition();
  const shown = plans[plan];

  function open() {
    setProblem(null);
    start(async () => {
      const answer = await openCardForm({ app, state, startNow: startNow.version }).catch(() => null);
      if (!answer) {
        setProblem("We couldn’t reach the payment service. Nothing has been charged.");
      } else if ("goTo" in answer) {
        router.push(answer.goTo);
      } else if ("problem" in answer) {
        setProblem(answer.problem);
      } else {
        setForm(answer);
        // The price they ticked beside isn't the one they'd pay, so ask again.
        if (answer.plan !== plan) {
          setPlan(answer.plan);
          setTicked(false);
          setChanged(true);
        }
      }
    });
  }

  function tick(on: boolean) {
    setTicked(on);
    setProblem(null);
    if (on) {
      setChanged(false);
      if (!form) open();
    }
  }

  return (
    <>
      <MembershipTerms {...shown} email={email} keepDaysUsed />

      <label
        className={`mt-4 flex cursor-pointer items-start gap-4 rounded-2xl border p-5 transition-colors sm:px-6 ${
          ticked ? "border-fg" : "border-fg-3 hover:border-fg-2"
        } has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg`}
      >
        <span className="relative mt-0.5 h-6 w-6 shrink-0">
          <input
            type="checkbox"
            checked={ticked}
            disabled={opening}
            onChange={(event) => tick(event.target.checked)}
            className="peer h-6 w-6 cursor-pointer appearance-none rounded-md border-[1.5px] border-fg bg-bg outline-none transition-colors checked:bg-fg"
          />
          <svg viewBox="0 0 20 20" fill="none" aria-hidden className="pointer-events-none absolute inset-0 m-1 text-bg opacity-0 peer-checked:opacity-100">
            <path d="M4 10.5 8 14.5 16 5.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span>
          <span className="block">{startNow.words}</span>
          <span className="mt-1 block type-caption text-fg-2">
            Cancel on day 5, for example, and you’d get {shown.day5} of your {shown.price} back.
          </span>
        </span>
      </label>

      {changed && (
        <p role="status" className="mt-4 text-fg-2">
          The price is now {shown.price} a month. Have a look, and tick the box again if you’d still like to join.
        </p>
      )}

      {problem ? (
        <div role="alert" className="mt-4 rounded-2xl border border-danger/40 bg-danger/10 p-5">
          <p className="type-label text-danger">We couldn’t open the payment form</p>
          <p className="mt-2 text-danger">{problem}</p>
          <button type="button" className="ui-primary mt-5" onClick={() => (ticked ? open() : setProblem(null))}>
            Try again
          </button>
        </div>
      ) : ticked && form ? (
        <>
          <p className="mt-6 type-caption text-fg-2">Secure payment by Stripe.</p>
          <EmbeddedCheckoutForm publishableKey={publishableKey} clientSecret={form.clientSecret} />
        </>
      ) : (
        <p
          aria-live="polite"
          className="mt-4 flex min-h-24 items-center justify-center rounded-2xl border border-dashed border-fg-3 px-5 text-center text-fg-2"
        >
          {opening ? "Opening the card form…" : "Tick the box and the card form opens here."}
        </p>
      )}
    </>
  );
}
