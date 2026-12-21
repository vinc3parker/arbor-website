import type { AppId } from "@/lib/brand";

// The eight parts of life as Arbor Year shows them (docs/arbor-year.md §3–4).
// `id` is Core's domain id and never appears on screen; `label` is the plain
// name people see. The order is the order of the cards in step 1.

export type AreaId =
  | "health"
  | "finance"
  | "wellbeing"
  | "adventure"
  | "organisation"
  | "purpose"
  | "connections"
  | "growth";

export interface Area {
  id: AreaId;
  label: string;
  /** The guide's role, as the result names it: "an Explorer year". */
  guide: string;
  app: AppId;
  appName: string;
  /** The guide's colour, for fills and lines. */
  colour: string;
  /** Text that reads on a fill of `colour`. */
  onColour: string;
  /** A colour that reads as text or a line on Warm Paper. */
  ink: string;
  /** What the app's goals are, for "your … will be waiting". */
  things: string;
  /** The vision board's word list. */
  words: string[];
  /** The vision board's pictures, drawn in code (see Motif). */
  motifs: { id: string; shape: MotifShape; caption: string }[];
}

export type MotifShape =
  | "sunrise"
  | "waves"
  | "peaks"
  | "path"
  | "leaf"
  | "moon"
  | "window"
  | "book"
  | "stack"
  | "rings"
  | "spark"
  | "seed";

const INK = "#0A0A0A";
const PAPER = "#F6F5F2";

export const AREAS: Area[] = [
  {
    id: "health",
    label: "Health",
    guide: "Coach",
    app: "aevo",
    appName: "Aevo",
    colour: "#D4FF00",
    onColour: INK,
    ink: "#4D5E00",
    things: "training plans",
    words: ["Strong", "Rested", "Energised", "Fit", "Nourished", "Steady", "Light", "Moving"],
    motifs: [
      { id: "health-sunrise", shape: "sunrise", caption: "Early starts" },
      { id: "health-peaks", shape: "peaks", caption: "A big climb" },
      { id: "health-path", shape: "path", caption: "Long runs" },
      { id: "health-leaf", shape: "leaf", caption: "Good food" },
    ],
  },
  {
    id: "finance",
    label: "Money",
    guide: "Money manager",
    app: "nura",
    appName: "Nura",
    colour: "#FF6B5B",
    onColour: INK,
    ink: "#B23A2C",
    things: "savings goals",
    words: ["Secure", "Saving", "Debt-free", "Generous", "Calm", "Planned", "Free", "Growing"],
    motifs: [
      { id: "finance-stack", shape: "stack", caption: "A healthy pot" },
      { id: "finance-window", shape: "window", caption: "A place of my own" },
      { id: "finance-seed", shape: "seed", caption: "Money that grows" },
      { id: "finance-spark", shape: "spark", caption: "Room to treat people" },
    ],
  },
  {
    id: "wellbeing",
    label: "Mind",
    guide: "Companion",
    app: "salus",
    appName: "Salus",
    colour: "#6FD6C9",
    onColour: INK,
    ink: "#1F6F66",
    things: "check-ins",
    words: ["Calm", "Kind to myself", "Rested", "Clear", "Grounded", "Patient", "Present", "Light"],
    motifs: [
      { id: "wellbeing-moon", shape: "moon", caption: "Quiet evenings" },
      { id: "wellbeing-waves", shape: "waves", caption: "Slow mornings" },
      { id: "wellbeing-leaf", shape: "leaf", caption: "Time outside" },
      { id: "wellbeing-window", shape: "window", caption: "A calm home" },
    ],
  },
  {
    id: "adventure",
    label: "Experiences",
    guide: "Explorer",
    app: "wend",
    appName: "Wend",
    colour: "#5A321E",
    onColour: PAPER,
    ink: "#5A321E",
    things: "trips",
    words: ["Curious", "Free", "Outdoors", "Away", "Bold", "Playful", "Sunlit", "New"],
    motifs: [
      { id: "adventure-waves", shape: "waves", caption: "The coast" },
      { id: "adventure-peaks", shape: "peaks", caption: "Mountains" },
      { id: "adventure-path", shape: "path", caption: "A new city" },
      { id: "adventure-sunrise", shape: "sunrise", caption: "Long summer days" },
    ],
  },
  {
    id: "organisation",
    label: "Organisation",
    guide: "Assistant",
    app: "thrive",
    appName: "Thrive",
    colour: "#DC143C",
    onColour: PAPER,
    ink: "#B00F30",
    things: "plans",
    words: ["Clear", "On top of it", "Unhurried", "Tidy", "In rhythm", "Focused", "Ready", "Simple"],
    motifs: [
      { id: "organisation-window", shape: "window", caption: "A clear desk" },
      { id: "organisation-sunrise", shape: "sunrise", caption: "Calm mornings" },
      { id: "organisation-book", shape: "book", caption: "A plan that holds" },
      { id: "organisation-moon", shape: "moon", caption: "Evenings off" },
    ],
  },
  {
    id: "purpose",
    label: "Purpose",
    guide: "Mentor",
    app: "telos",
    appName: "Telos",
    colour: "#0C375C",
    onColour: PAPER,
    ink: "#0C375C",
    things: "career goals",
    words: ["Driven", "Meaningful", "Proud", "Building", "Brave", "Useful", "Steady", "Recognised"],
    motifs: [
      { id: "purpose-peaks", shape: "peaks", caption: "The next step up" },
      { id: "purpose-spark", shape: "spark", caption: "Something launched" },
      { id: "purpose-path", shape: "path", caption: "A clear direction" },
      { id: "purpose-seed", shape: "seed", caption: "Work that grows" },
    ],
  },
  {
    id: "connections",
    label: "People",
    guide: "Connector",
    app: "kith",
    appName: "Kith",
    colour: "#FF2D87",
    onColour: INK,
    ink: "#BD0051",
    things: "plans with friends",
    words: ["Close", "Loved", "Present", "Fun", "Together", "Open", "Loyal", "Belonging"],
    motifs: [
      { id: "connections-rings", shape: "rings", caption: "Old friends" },
      { id: "connections-window", shape: "window", caption: "A full table" },
      { id: "connections-spark", shape: "spark", caption: "New people" },
      { id: "connections-sunrise", shape: "sunrise", caption: "Days together" },
    ],
  },
  {
    id: "growth",
    label: "Growth",
    guide: "Tutor",
    app: "sage",
    appName: "Sage",
    colour: "#3A2036",
    onColour: PAPER,
    ink: "#3A2036",
    things: "courses",
    words: ["Curious", "Learning", "Skilled", "Well read", "Creative", "Confident", "Wiser", "Fluent"],
    motifs: [
      { id: "growth-book", shape: "book", caption: "A stack of books" },
      { id: "growth-seed", shape: "seed", caption: "A new skill" },
      { id: "growth-spark", shape: "spark", caption: "Making things" },
      { id: "growth-leaf", shape: "leaf", caption: "Slow practice" },
    ],
  },
];

export const AREA_IDS = AREAS.map((a) => a.id);

export const AREA_BY_ID = Object.fromEntries(AREAS.map((a) => [a.id, a])) as Record<AreaId, Area>;

export function isAreaId(value: unknown): value is AreaId {
  return typeof value === "string" && value in AREA_BY_ID;
}

/** "an Explorer", "a Coach". */
export function withArticle(guide: string): string {
  return `${/^[AEIOU]/.test(guide) ? "an" : "a"} ${guide}`;
}

export function motifById(id: string): { area: Area; motif: Area["motifs"][number] } | null {
  for (const area of AREAS) {
    const motif = area.motifs.find((m) => m.id === id);
    if (motif) return { area, motif };
  }
  return null;
}
