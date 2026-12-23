"use client";

import { useEffect, useState } from "react";
import type { PaidPlan } from "@/lib/subscription";

// One request per page view, shared by everything on the page that shows the price.
let pending: Promise<PaidPlan> | null = null;
function loadPlan(): Promise<PaidPlan> {
  pending ??= fetch("/billing/offer")
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { plan?: string } | null): PaidPlan => (data?.plan === "standard" ? "standard" : "founder"))
    .catch((): PaidPlan => "founder");
  return pending;
}

/** Which price a new member gets right now. Arbor Core decides; it's the founding price until we hear otherwise. */
export function useOpenPlan(): PaidPlan {
  const [plan, setPlan] = useState<PaidPlan>("founder");
  useEffect(() => {
    let live = true;
    loadPlan().then((open) => { if (live) setPlan(open); });
    return () => { live = false; };
  }, []);
  return plan;
}
