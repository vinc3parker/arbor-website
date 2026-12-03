"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { FOUNDING_PLACES, PLANS, TRIAL } from "@/lib/subscription";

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
 * A slim line above the navigation pointing at membership: the founding places
 * while they're open, otherwise the free trial. One click to /subscription.
 */
export function FoundingBanner() {
  const pathname = usePathname();
  const [plan, setPlan] = useState<"founder" | "standard">("founder");
  const dismissed = useSyncExternalStore(
    subscribe,
    () => memoryDismissed || readDismissed(),
    () => false
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/billing/offer")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { plan?: string } | null) => {
        if (!cancelled && data?.plan === "standard") setPlan("standard");
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (dismissed || HIDDEN_ON.some((p) => pathname?.startsWith(p))) return null;

  const founder = plan === "founder";

  return (
    <div className="founding-banner border-b border-line/70 bg-fg text-bg">
      <div className="site-container flex h-9 items-center justify-center gap-3 text-sm">
        <Link
          href="/subscription"
          className="group flex min-w-0 items-center gap-2 truncate font-medium hover:opacity-90"
        >
          {founder ? (
            <>
              <span className="hidden sm:inline">
                Founding membership: only {FOUNDING_PLACES} places at {PLANS.founder.price} a
                month.
              </span>
              <span className="sm:hidden">{FOUNDING_PLACES} founding places.</span>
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
          <span aria-hidden className="transition group-hover:translate-x-0.5">
            →
          </span>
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
