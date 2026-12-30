// Whether this visitor said yes to Google Analytics counting their visits.
// It sets cookies, so it stays off until they do (privacy promise 1, UK cookie
// rules). The answer lives in this browser only, and "Cookie choices" in the
// footer opens the question again.

export const GA_ID = "G-K74WZKGYCY";
const KEY = "arbor-count-visits";

export type VisitChoice = "yes" | "no" | "unasked";

let memory: VisitChoice | undefined;
let reopened = false;
const listeners = new Set<() => void>();

function announce(): void {
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    // Answered in another tab, or this site's storage was cleared (key null).
    if (event.key !== KEY && event.key !== null) return;
    memory = undefined;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function visitChoice(): VisitChoice {
  // Before any earlier answer: a yes given here once doesn't bring them back in.
  if (isLeftOut()) return "no";
  if (memory) return memory;
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(KEY);
  } catch {
    // Storage blocked: ask, and remember the answer for this visit.
  }
  memory = stored === "yes" || stored === "no" ? stored : "unasked";
  return memory;
}

export function isReopened(): boolean {
  return reopened;
}

export function reopenVisitChoice(): void {
  reopened = true;
  announce();
}

export function answerVisitChoice(choice: "yes" | "no"): void {
  memory = choice;
  reopened = false;
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    // Kept in memory for this visit.
  }
  announce();
}

/**
 * Tells Google to count visits and nothing else: no advertising storage, no
 * signals from people's Google accounts. The privacy policy (section 12) says
 * so. Has to be queued before Google's own setup, which reads the queue in order.
 */
export function countOnly(): void {
  const w = window as unknown as { dataLayer?: unknown[] };
  const queue = (w.dataLayer ??= []);
  // Google only understands real `arguments` objects here, never plain arrays.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    queue.push(arguments);
  }
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  gtag("set", "allow_google_signals", false);
  gtag("set", "allow_ad_personalization_signals", false);
}

/** Pages an app opens to sign someone in. Their addresses carry one-time codes, so they're never counted and never asked on. */
export function isSignInHandoff(pathname: string): boolean {
  return /^\/(app|app-auth|auth)(\/|$)/.test(pathname);
}

// Arbor's own people check the site far more than visitors do yet. Opening
// arborapps.co/not-me leaves that browser out of every count: Vercel's, Google's
// and the planner's. The answer is a cookie from our server (app/not-me/choice),
// because Safari drops what a page's own script saves after a week away.
export const NOT_ME_PATH = "/not-me";
export const NOT_ME_COOKIE = "arbor-not-me";

/** Whether a document.cookie string has the mark that leaves this browser out. */
export function hasNotMeCookie(cookie: string): boolean {
  return cookie.split(";").some((part) => part.trim() === `${NOT_ME_COOKIE}=1`);
}

export function isLeftOut(): boolean {
  return typeof document !== "undefined" && hasNotMeCookie(document.cookie);
}

/** Leaves this browser out of the counts, or puts it back. False if it couldn't be saved. */
export async function leaveOut(out: boolean): Promise<boolean> {
  try {
    const saved = await fetch(`${NOT_ME_PATH}/choice`, { method: "POST", body: out ? "out" : "in" });
    // Cookies may be blocked, so check it stuck instead of trusting the answer.
    return saved.ok && isLeftOut() === out;
  } catch {
    return false;
  } finally {
    announce();
  }
}

/** Drops a visit before it's sent to Vercel. The page that turns counting off is never a visit. */
export function visitToSend<T extends { url: string }>(event: T): T | null {
  return isLeftOut() || new URL(event.url, "https://arborapps.co").pathname === NOT_ME_PATH ? null : event;
}

/** Cookie names Google Analytics left behind, from a document.cookie string. */
export function analyticsCookies(cookie: string): string[] {
  return cookie
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => /^_ga(_|$)/.test(name));
}

/** Google sets its cookies on the widest domain it can, so clear each one there too. */
export function clearAnalyticsCookies(): void {
  const parts = window.location.hostname.split(".");
  const domains = parts.map((_, i) => parts.slice(i).join(".")).filter((d) => d.includes("."));
  for (const name of analyticsCookies(document.cookie)) {
    const expired = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    document.cookie = expired;
    for (const domain of domains) document.cookie = `${expired}; domain=.${domain}`;
  }
}
