// Who may be emailed, and the stop before Resend would cost anything. No network here, so it can all be tested.

/** What Resend's free plan holds. Past this it's $40 a month, so nothing here ever goes past it. */
export const FREE_PEOPLE = 1000;

/**
 * Only people who were told they'd get this email: anyone from the planner, and anyone from the website's waitlist.
 * Any other source is left out until someone has checked what those people were told.
 */
export const mayHear = (source) => source === "website" || source === "planner" || /^planner:[a-z]+$/.test(source ?? "");

const tidy = (email) => (email ?? "").trim().toLowerCase();
const real = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !email.endsWith("@arbor.test");

/**
 * Sort the waitlist against who Resend already has.
 * `contacts` is everyone in Resend, `inList` the ids of those already on the list the email goes to.
 */
export function sortOut(waitlist, contacts, inList) {
  const known = new Map(contacts.map((c) => [tidy(c.email), c]));
  const out = { add: [], putOnList: [], already: 0, stopped: 0, leftOut: {}, notReal: 0 };
  const seen = new Set();
  for (const row of waitlist) {
    const email = tidy(row.email);
    if (!real(email)) { out.notReal++; continue; }
    if (!mayHear(row.source)) { const s = row.source || "none"; out.leftOut[s] = (out.leftOut[s] ?? 0) + 1; continue; }
    if (seen.has(email)) continue;
    seen.add(email);
    const c = known.get(email);
    if (!c) out.add.push({ email, source: row.source });
    else if (c.unsubscribed) out.stopped++; // They stopped the emails. Joining a list again doesn't undo that.
    else if (inList.has(c.id)) out.already++;
    else out.putOnList.push(c);
  }
  return out;
}

/** The stopper. Counts everyone Resend holds, since that's what the free plan counts. */
export function room(held, adding = 0) {
  const total = held + adding;
  return { total, left: FREE_PEOPLE - total, fits: total <= FREE_PEOPLE };
}

/** The App Store's own address, and nothing else, may go in the real email. */
export function appStoreLink(link) {
  try {
    const u = new URL(link);
    return u.protocol === "https:" && u.hostname === "apps.apple.com" && /\/id\d+/.test(u.pathname);
  } catch {
    return false;
  }
}
