import type { AppId } from "@/lib/brand";

export type DevelopmentStage =
  | "testing"
  | "approaching-testing"
  | "development"
  | "pre-development";

// The month the stages below were last checked. Our progress shows it, so change it only
// after checking every app, never on its own.
export const ROADMAP_CHECKED = "December 2026";

// Public milestones. Download availability is separate:
// reaching testing does not imply an open beta or a published release date.
export const APP_ROADMAP: Record<AppId, {
  stage: DevelopmentStage;
  label: string;
  note: string;
  /** The day it's planned for the App Store. Only a day Vince has set: never a guess. */
  release?: string;
  /** People can get it from the App Store. The membership offer waits for the first one (FoundingBanner), and so does the free trial (trialOpen). */
  out?: true;
  /** Its download link isn't given out anywhere, whatever the shared app_states table holds. */
  closed?: true;
}> = {
  // Aevo's public TestFlight link is dead at Apple's end. Take `closed` off when it's out, or has a new link.
  aevo: { stage: "testing", label: "In testing", note: "Aevo is in testing, with the training experience being refined ahead of its release.", release: "2027-01-15", closed: true },
  // Salus's TestFlight link says it isn't accepting new testers (27 Dec). Take `closed` off when it is again.
  salus: { stage: "testing", label: "In testing", note: "Salus is in testing, with reflection and the guide experience being refined ahead of a wider release.", closed: true },
  thrive: { stage: "testing", label: "In testing", note: "Thrive is in testing, with planning the day being refined ahead of its release.", release: "2027-01-29" },
  nura: { stage: "approaching-testing", label: "Approaching testing", note: "Nura is in development and approaching the testing phase. Access is not open yet." },
  wend: { stage: "approaching-testing", label: "Approaching testing", note: "Wend is in development and approaching the testing phase. Access is not open yet." },
  sage: { stage: "development", label: "In development", note: "Sage is in development. Access is not open yet." },
  telos: { stage: "development", label: "In development", note: "Telos is in development. Access is not open yet." },
  kith: { stage: "development", label: "In development", note: "Kith is in development. Access is not open yet." },
};

const londonDay = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(now);
const inFull = (day: string, year: boolean) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", ...(year && { year: "numeric" }), timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

/** The day an app is planned for: "15 January 2027". Once that day has passed it says nothing, so a missed date never stays up. */
export function plannedFor(id: AppId, { year = true, now = new Date() }: { year?: boolean; now?: Date } = {}): string | null {
  const day = APP_ROADMAP[id].release;
  return day && !APP_ROADMAP[id].out && day >= londonDay(now) ? inFull(day, year) : null;
}

/** The apps with a day still to come, soonest first. */
export const comingOut = (now: Date = new Date()): AppId[] =>
  (Object.keys(APP_ROADMAP) as AppId[]).filter((id) => plannedFor(id, { now })).sort((a, b) => APP_ROADMAP[a].release!.localeCompare(APP_ROADMAP[b].release!));

/** Whether there's an app to use a membership with yet. */
export const anyOut = (): boolean => Object.values(APP_ROADMAP).some((a) => a.out);

/**
 * Whether the website may start someone's free trial. It's 14 days, once per account, so it waits for an app to use it
 * with. Someone sent here by an app has one already.
 */
export const trialOpen = (fromApp: boolean): boolean => fromApp || anyOut();

/** The days in a sentence: "Aevo is planned for 15 January and Thrive for 29 January." Nothing when no app has one. */
export function daysInWords(name: (id: AppId) => string, now?: Date): string {
  const all = comingOut(now).map((id, i) => `${name(id)} ${i ? "for" : "is planned for"} ${plannedFor(id, { year: false, now })}`);
  return all.length ? `${new Intl.ListFormat("en-GB").format(all)}.` : "";
}

/** Where an app is, in a few words: its day if it has one, or its stage. */
export const standing = (id: AppId, now?: Date): string => {
  const day = plannedFor(id, { now });
  return day ? `Planned for ${day}` : APP_ROADMAP[id].label;
};

/** The same in full, with what the day depends on. */
export const roadmapNote = (id: AppId, name: string, now?: Date): string => {
  const day = plannedFor(id, { now });
  return day ? `${name} is planned for the App Store on ${day}. It’s still being tested, so the date could move.` : APP_ROADMAP[id].note;
};
