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

/** Pages an app opens to sign someone in. Their addresses carry one-time codes, so they're never counted and never asked on. */
export function isSignInHandoff(pathname: string): boolean {
  return /^\/(app|app-auth|auth)(\/|$)/.test(pathname);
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
