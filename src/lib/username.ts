// Usernames on the website: the words, and where the step sits (the shared
// guide, shared/design-system/usernames.md; Core's docs/usernames.md). Core
// holds every rule about a name, so none are here.

/** What only the person themself is told about their username. */
export interface MyUsername {
  username: string | null;
  findable: boolean;
  /** Whether typing it finds them, and if not, why. */
  found: "yes" | "no_username" | "off" | "age_unknown" | "under_18";
  /** When they can next change it; null is now. */
  canChangeFrom: string | null;
}

export type NameCheck = { ok: true; username: string } | { ok: false; message: string };

export const HELPER = "It’s how people find you, in every Arbor app.";
export const FREE = "It’s yours if you want it.";

/** As typed, without the @ people put in front. */
export const typedName = (typed: string): string => typed.trim().replace(/^@+/, "").toLowerCase();

/** The page that asks for one, straight after an account is made, and then goes on to `next`. */
export const usernameStep = (next: string): string => `/account/username?next=${encodeURIComponent(next)}`;

/** Where the name picked on the sign-up form waits, on the account, until they confirm their email. */
export const WANTED = "arbor_username";

/**
 * Where to go once an account made on the website is theirs: on to `next` with
 * the name they picked on the form, or to the step when it can't be had.
 * Someone else can take a name while an email waits to be confirmed.
 */
export async function claimWanted(wanted: unknown, next: string, save: (name: string) => Promise<unknown>): Promise<string> {
  if (typeof wanted !== "string" || !wanted) return usernameStep(next);
  try {
    await save(wanted);
    return next;
  } catch (err) {
    const taken = (err as { code?: unknown } | null)?.code === "taken";
    return `${usernameStep(next)}${taken ? "&taken=1" : ""}`;
  }
}

/** "You can change it again on 25 January.", or null when they can now. */
export function waitLine(canChangeFrom: string | null, now = Date.now()): string | null {
  const from = canChangeFrom ? new Date(canChangeFrom) : null;
  if (!from || Number.isNaN(from.getTime()) || from.getTime() <= now) return null;
  return `You can change it again on ${from.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Europe/London" })}.`;
}

/** Under the switch: whether people can find them, and why not. */
export function foundLine({ found }: Pick<MyUsername, "found">): string {
  if (found === "yes") return "Only people who type all of it can find you. They see your first name and username.";
  if (found === "off") return "Nobody can find you by it. Links and email invites still work.";
  if (found === "under_18") return "People can find you by it once you’re 18.";
  if (found === "age_unknown") return "Add your birthday first. Only people who are 18 or over can be found.";
  return "";
}
