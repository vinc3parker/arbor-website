// The card behind an Arbor invite link (arborapps.co/join/<code>), read from
// Arbor Core's groups service. Core serves it signed out and never includes who
// is in the group: only its name, label, how many are in it and, for a group
// with events open (an Aevo club), when and where it meets.
//
// Core's contract: GET /api/groups/invites/:code → { group: GroupCard }, or a
// 404 when the link is unknown, turned off, used up or the group has ended.

const ARBOR_CORE_URL = (
  process.env.ARBOR_CORE_URL ?? "http://localhost:4000"
).replace(/\/$/, "");

/** Core accepts 8 to 40 URL-safe characters; anything else can't be a code. */
const CODE = /^[A-Za-z0-9_-]{8,40}$/;

export function isInviteCode(value: string): boolean {
  return CODE.test(value);
}

/** One weekly session. weekday is Monday-first: 0 is Monday. */
export type InviteSlot = { id: string; weekday: number; start: string; end: string };

export type InviteCard = {
  id: string;
  home: string;
  label: string | null;
  name: string;
  memberCount: number;
  minAge: number | null;
  tierLabels: Record<string, string>;
  invitedBy: string | null;
  events: {
    activity?: string | null;
    placeName?: string | null;
    weekly?: InviteSlot[];
    timeZone?: string | null;
  } | null;
};

/**
 * The invite's card, or null when the link isn't working (Core says it's gone,
 * or the code can't be one). Throws only when Core can't be reached, so the
 * page can tell "this link is dead" apart from "try again in a minute".
 */
export async function readInvite(code: string): Promise<InviteCard | null> {
  if (!isInviteCode(code)) return null;
  const res = await fetch(
    `${ARBOR_CORE_URL}/api/groups/invites/${encodeURIComponent(code)}`,
    { cache: "no-store", headers: { accept: "application/json" } },
  );
  if (res.status === 404 || res.status === 400 || res.status === 410) return null;
  if (!res.ok) throw new Error(`Core answered ${res.status} for an invite card`);
  const body = (await res.json().catch(() => null)) as { group?: InviteCard } | null;
  return body?.group ?? null;
}

const WEEKDAYS = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];

/** "Tuesdays 18:30–20:00" for each weekly session, in week order. */
export function weeklyTimes(slots: InviteSlot[] | undefined): string[] {
  return [...(slots ?? [])]
    .filter((s) => s.weekday >= 0 && s.weekday <= 6)
    .sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start))
    .map((s) => `${WEEKDAYS[s.weekday]} ${s.start}–${s.end}`);
}

/** "touch_rugby" → "Touch rugby". Activity ids are Aevo's catalogue keys. */
export function activityName(id: string | null | undefined): string | null {
  if (!id) return null;
  const words = id.replace(/[_-]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : null;
}
