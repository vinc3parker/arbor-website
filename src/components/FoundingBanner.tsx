"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { anyOut, comingOut, plannedFor } from "@/content/roadmap";
import { APP_BRANDS } from "@/lib/brand";
import { FOUNDING_PLACES, PLANS, TRIAL } from "@/lib/subscription";
import { useOpenPlan } from "@/lib/use-open-plan";

const HIDDEN_ON = ["/subscription", "/login", "/account", "/billing", "/app-auth", "/auth"];
const DISMISS_KEY = "arbor:founding-banner-dismissed";

// Dismissal lasts for the browser session. Read through useSyncExternalStore so
// the server render (banner shown) and the client agree on hydration.
const dismissListeners = new Set<() => void>();
function readDismissed(): boolean {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}
function dismiss() {
  try {
    sessionStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // Storage unavailable (private mode): hide for this page view only.
    memoryDismissed = true;
  }
  dismissListeners.forEach((l) => l());
}
let memoryDismissed = false;
function subscribe(listener: () => void) {
  dismissListeners.add(listener);
  return () => dismissListeners.delete(listener);
}

/**
 * A slim line above the navigation. Until an app is out it says which is first and points at the waitlist, so nobody
 * spends a free trial with nothing to use it on. After that it points at membership: the founding places while they're
 * open, otherwise the free trial.
 */
export function FoundingBanner() {
  const pathname = usePathname();
  const founder = useOpenPlan() === "founder";
  const dismissed = useSyncExternalStore(
    subscribe,
    () => memoryDismissed || readDismissed(),
    () => false
  );

  const waiting = !anyOut();
  const first = comingOut()[0];

  if (dismissed || (waiting && pathname === "/early-access") || HIDDEN_ON.some((p) => pathname?.startsWith(p))) return null;

  return (
    <div className="founding-banner bg-fg text-bg">
      <div className="site-container flex h-9 items-center justify-center gap-3 text-sm">
        <Link
          href={waiting ? "/early-access" : "/subscription"}
          className="flex min-w-0 items-center gap-2 truncate font-medium hover:opacity-90"
        >
          {waiting ? (
            <>
              {first ? (
                <span>
                  {APP_BRANDS[first].name}<span className="hidden sm:inline"> is planned for</span><span className="sm:hidden">:</span> {plannedFor(first, { year: false })}<span className="hidden sm:inline">.</span>
                </span>
              ) : <span className="hidden sm:inline">The first Arbor apps are on their way.</span>}
              <span className="underline underline-offset-4">Join the waitlist</span>
            </>
          ) : founder ? (
            <>
              <span className="hidden sm:inline">
                {PLANS.founder.price} a month for our first {FOUNDING_PLACES} members.
              </span>
              <span className="sm:hidden">{PLANS.founder.price} a month.</span>
              <span className="underline underline-offset-4">
                <span className="hidden sm:inline">Try it free for {TRIAL.days} days</span>
                <span className="sm:hidden">{TRIAL.days} days free</span>
              </span>
            </>
          ) : (
            <span className="underline underline-offset-4">
              Try every Arbor guide free for {TRIAL.days} days
            </span>
          )}
        </Link>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={dismiss}
          className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md opacity-70 transition hover:opacity-100"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden>
            <path d="M6 6l12 12M6 18L18 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
