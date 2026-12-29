"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/next";
import {
  GA_ID,
  NOT_ME_PATH,
  answerVisitChoice,
  clearAnalyticsCookies,
  countOnly,
  isReopened,
  isSignInHandoff,
  reopenVisitChoice,
  subscribe,
  visitChoice,
  visitToSend,
} from "@/lib/visit-count";

/**
 * Google Analytics, only after a yes. Until someone answers, a small panel
 * asks. Both answers look the same, so neither is the easy one to press.
 */
export function VisitCount() {
  const choice = useSyncExternalStore(subscribe, visitChoice, () => null);
  const reopened = useSyncExternalStore(subscribe, isReopened, () => false);
  const pathname = usePathname();
  const neverCounted = isSignInHandoff(pathname) || pathname === NOT_ME_PATH;
  const counting = choice === "yes" && !neverCounted;

  // Runs before Google's script is added, so it starts with advertising off.
  useLayoutEffect(() => {
    if (counting) countOnly();
  }, [counting]);

  useEffect(() => {
    if (choice === null) return;
    // Google's own off switch, for when its script is already on the page.
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = !counting;
    if (choice !== "yes") clearAnalyticsCookies();
  }, [choice, counting]);

  return (
    <>
      {!neverCounted && (choice === "unasked" || reopened) && (
        <AskPanel answered={choice === "unasked" ? null : choice} />
      )}
      {counting && <GoogleAnalytics gaId={GA_ID} />}
    </>
  );
}

/** Vercel's own count, without cookies. Browsers that opened /not-me are left out. */
export function VercelVisits() {
  return <Analytics beforeSend={visitToSend} />;
}

function AskPanel({ answered }: { answered: "yes" | "no" | null }) {
  const panel = useRef<HTMLElement>(null);

  // Opened from the footer: move there, and go back when it closes. Asked on
  // arrival, it leaves the person where they are.
  useEffect(() => {
    if (!isReopened()) return;
    const opener = document.activeElement;
    panel.current?.focus();
    return () => {
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <section
      ref={panel}
      tabIndex={-1}
      aria-labelledby="visit-count-heading"
      className="print:hidden fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 rounded-2xl border border-line bg-bg p-5 text-fg shadow-[0_12px_32px_rgb(104_96_82/0.18)] sm:right-auto sm:w-96"
    >
      <h2 id="visit-count-heading" className="type-label">
        Can we count your visits?
      </h2>
      <p className="mt-1 type-caption text-fg-2">
        Google Analytics shows us which pages people use, so we can make this
        site clearer. It uses cookies and stays off unless you say yes. “No
        thanks” also leaves you out of Arbor Planner’s own daily totals, which
        don’t use cookies.{" "}
        <Link href="/privacy" className="underline underline-offset-4 transition hover:text-fg">
          Privacy
        </Link>
      </p>
      {answered && (
        <p className="mt-2 type-caption text-fg">
          {answered === "yes" ? "You said yes, so it’s on." : "You said no, so it’s off."}
        </p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => answerVisitChoice("no")} className="ui-secondary whitespace-nowrap">
          No thanks
        </button>
        <button type="button" onClick={() => answerVisitChoice("yes")} className="ui-secondary whitespace-nowrap">
          That’s fine
        </button>
      </div>
    </section>
  );
}

/** Footer link that opens the question again. */
export function CookieChoicesButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={reopenVisitChoice} className={className}>
      Cookie choices
    </button>
  );
}
