"use client";

import Link from "next/link";
import { FOUNDING_PLACES, PLANS } from "@/lib/subscription";
import { membershipOpen } from "@/content/roadmap";
import { useOpenPlan } from "@/lib/use-open-plan";
import styles from "./HomeLanding.module.css";

/** Membership on the home page: the founding thank-you while places are open, the standard price after that. */
export function FoundingOffer() {
  const founder = useOpenPlan() === "founder";
  const plan = founder ? PLANS.founder : PLANS.standard;

  return (
    <section className={styles.offer} aria-labelledby="offer-heading">
      <div className={`site-container ${styles.offerInner}`}>
        <div>
          <h2 id="offer-heading" className="type-h1">
            {founder ? <>A thank-you to our first {FOUNDING_PLACES} members</> : <>One membership opens every guide</>}
          </h2>
          <p className={styles.offerText}>
            {founder
              ? `Join early and you keep the ${PLANS.founder.price} price. After that, membership is ${PLANS.standard.price} a month. Either way, it opens the full guide in every Arbor app.`
              : "The full guide in every Arbor app, and every new one as it opens."}
          </p>
        </div>
        <div className={styles.offerPrice}>
          <p><strong>{plan.price}</strong> a month</p>
          <Link href="/subscription" className="ui-primary">See membership</Link>
          <p className={styles.offerNote}>{membershipOpen(false) ? "" : "Membership opens with Aevo. "}An Arbor account is free, with a limited version of every app.</p>
        </div>
      </div>
    </section>
  );
}
