import { current, str, type Book } from "./book.ts";
import { moreOf, values } from "./derive.ts";

// Part II's mark: who they've been this year (docs/arbor-year.md §7). 22 of Arbor's own figures, none from real
// constellations. They choose which one they were. Arbor only puts the three nearest first, going by Part II: what they
// value, and what they wrote about themselves. No AI: plain word lists.

export type ConstellationId =
  | "compass" | "ladder" | "open-road" | "open-book"
  | "stones" | "lantern" | "cradle" | "storm"
  | "bridge" | "gate" | "hourglass" | "mist" | "wheel"
  | "sapling" | "harbour" | "candle" | "broken-bough" | "lone-tree"
  | "hearth" | "kite" | "orchard" | "twin-stars";

export interface Constellation {
  id: ConstellationId;
  name: string;
  kind: string;
  /** What someone who was this did, to go after "You" or "This year you". */
  line: string;
  /** [x, y, bright] in a 160 × 160 box; bright stars are amber. */
  stars: [number, number, number][];
  lines: [number, number, number, number][];
}

export const KINDS = ["Going somewhere", "Holding things up", "In between", "Mending", "Enjoying it"];

export const CONSTELLATIONS: Constellation[] = [
  { id: "compass", name: "Compass", kind: "Going somewhere", line: "went your own way, even when it was the longer one",
    stars: [[80, 16, 1], [142, 80, 0], [80, 144, 0], [18, 80, 0], [80, 80, 1], [64, 64, 0], [96, 96, 0]],
    lines: [[80, 16, 80, 80], [80, 80, 80, 144], [18, 80, 80, 80], [80, 80, 142, 80], [64, 64, 80, 80], [80, 80, 96, 96]] },
  { id: "ladder", name: "Ladder", kind: "Going somewhere", line: "kept climbing, even with no one watching",
    stars: [[58, 134, 0], [62, 92, 0], [66, 50, 0], [102, 134, 0], [98, 92, 0], [94, 50, 0], [80, 16, 1]],
    lines: [[58, 134, 62, 92], [62, 92, 66, 50], [102, 134, 98, 92], [98, 92, 94, 50], [58, 134, 102, 134], [62, 92, 98, 92], [66, 50, 94, 50], [66, 50, 80, 16], [94, 50, 80, 16]] },
  { id: "open-road", name: "Open Road", kind: "Going somewhere", line: "said yes to somewhere new, and worked it out when you got there",
    stars: [[40, 150, 0], [72, 126, 0], [58, 98, 0], [90, 76, 0], [78, 52, 0], [100, 32, 0], [108, 16, 1]],
    lines: [[40, 150, 72, 126], [72, 126, 58, 98], [58, 98, 90, 76], [90, 76, 78, 52], [78, 52, 100, 32], [100, 32, 108, 16]] },
  { id: "open-book", name: "Open Book", kind: "Going somewhere", line: "let yourself be a beginner, and kept learning",
    stars: [[80, 50, 1], [80, 130, 0], [20, 40, 0], [20, 120, 0], [140, 40, 0], [140, 120, 0]],
    lines: [[20, 40, 80, 50], [80, 50, 140, 40], [20, 120, 80, 130], [80, 130, 140, 120], [20, 40, 20, 120], [140, 40, 140, 120], [80, 50, 80, 130]] },
  { id: "stones", name: "Stones", kind: "Holding things up", line: "carried a lot, and kept carrying it",
    stars: [[38, 134, 1], [122, 134, 0], [52, 100, 0], [110, 100, 0], [64, 70, 0], [98, 70, 0], [80, 42, 1]],
    lines: [[38, 134, 122, 134], [38, 134, 52, 100], [122, 134, 110, 100], [52, 100, 110, 100], [52, 100, 64, 70], [110, 100, 98, 70], [64, 70, 98, 70], [64, 70, 80, 42], [98, 70, 80, 42]] },
  { id: "lantern", name: "Lantern", kind: "Holding things up", line: "lit the way for other people, sometimes before yourself",
    stars: [[80, 14, 1], [60, 40, 0], [100, 40, 0], [54, 104, 0], [106, 104, 0], [80, 72, 1], [70, 128, 0], [90, 128, 0]],
    lines: [[60, 40, 80, 14], [80, 14, 100, 40], [60, 40, 54, 104], [100, 40, 106, 104], [54, 104, 70, 128], [70, 128, 90, 128], [90, 128, 106, 104]] },
  { id: "cradle", name: "Cradle", kind: "Holding things up", line: "put someone who needed you first",
    stars: [[24, 66, 0], [40, 102, 0], [80, 120, 0], [120, 102, 0], [136, 66, 0], [80, 82, 1]],
    lines: [[24, 66, 40, 102], [40, 102, 80, 120], [80, 120, 120, 102], [120, 102, 136, 66]] },
  { id: "storm", name: "Storm", kind: "Holding things up", line: "got through something you didn’t choose",
    stars: [[98, 14, 0], [58, 74, 0], [92, 78, 0], [52, 146, 1], [32, 34, 0], [134, 46, 0]],
    lines: [[98, 14, 58, 74], [58, 74, 92, 78], [92, 78, 52, 146]] },
  { id: "bridge", name: "Bridge", kind: "In between", line: "left one thing before you could see the next",
    stars: [[14, 112, 0], [44, 76, 0], [80, 60, 1], [116, 76, 0], [146, 112, 0], [44, 112, 0], [116, 112, 0]],
    lines: [[14, 112, 44, 76], [44, 76, 80, 60], [80, 60, 116, 76], [116, 76, 146, 112], [14, 112, 44, 112], [44, 112, 116, 112], [116, 112, 146, 112], [44, 76, 44, 112], [116, 76, 116, 112]] },
  { id: "gate", name: "Gate", kind: "In between", line: "closed a long chapter, and walked on",
    stars: [[40, 142, 0], [40, 48, 0], [120, 142, 0], [120, 48, 0], [70, 30, 0], [70, 118, 0], [96, 92, 1]],
    lines: [[40, 142, 40, 48], [120, 142, 120, 48], [40, 48, 70, 30], [70, 30, 70, 118], [70, 118, 40, 142]] },
  { id: "hourglass", name: "Hourglass", kind: "In between", line: "waited, and kept going while you waited",
    stars: [[36, 20, 0], [124, 20, 0], [80, 80, 1], [36, 140, 0], [124, 140, 0]],
    lines: [[36, 20, 124, 20], [36, 20, 80, 80], [124, 20, 80, 80], [80, 80, 36, 140], [80, 80, 124, 140], [36, 140, 124, 140]] },
  { id: "mist", name: "Mist", kind: "In between", line: "kept moving when you couldn’t see far ahead",
    stars: [[30, 62, 0], [70, 48, 0], [112, 70, 0], [50, 102, 0], [96, 110, 0], [132, 98, 0], [76, 134, 0]],
    lines: [[30, 62, 70, 48], [96, 110, 132, 98]] },
  { id: "wheel", name: "Wheel", kind: "In between", line: "kept turning up, week after week",
    stars: [[80, 80, 1], [80, 30, 0], [123, 55, 0], [123, 105, 0], [80, 130, 0], [37, 105, 0], [37, 55, 0]],
    lines: [[80, 80, 80, 30], [80, 80, 123, 55], [80, 80, 123, 105], [80, 80, 80, 130], [80, 80, 37, 105], [80, 80, 37, 55], [80, 30, 123, 55], [123, 55, 123, 105], [123, 105, 80, 130], [80, 130, 37, 105], [37, 105, 37, 55], [37, 55, 80, 30]] },
  { id: "sapling", name: "Sapling", kind: "Mending", line: "started again, small, and gave it time",
    stars: [[80, 148, 1], [80, 104, 0], [54, 80, 0], [106, 72, 0], [80, 50, 1], [64, 28, 0], [98, 32, 0]],
    lines: [[80, 148, 80, 104], [80, 104, 54, 80], [80, 104, 80, 50], [80, 50, 106, 72], [80, 50, 64, 28], [80, 50, 98, 32]] },
  { id: "harbour", name: "Harbour", kind: "Mending", line: "slowed down, and let yourself rest",
    stars: [[20, 108, 0], [40, 138, 0], [80, 148, 0], [120, 138, 0], [140, 108, 0], [80, 96, 1], [80, 60, 0]],
    lines: [[20, 108, 40, 138], [40, 138, 80, 148], [80, 148, 120, 138], [120, 138, 140, 108], [80, 96, 80, 60]] },
  { id: "candle", name: "Candle", kind: "Mending", line: "kept someone close who isn’t here",
    stars: [[64, 72, 0], [96, 72, 0], [64, 142, 0], [96, 142, 0], [80, 56, 0], [80, 32, 1]],
    lines: [[64, 72, 96, 72], [64, 72, 64, 142], [96, 72, 96, 142], [64, 142, 96, 142], [80, 56, 80, 32]] },
  { id: "broken-bough", name: "Broken Bough", kind: "Mending", line: "kept growing after something broke",
    stars: [[18, 122, 0], [52, 102, 0], [80, 90, 1], [102, 76, 1], [130, 56, 0], [146, 38, 0], [46, 70, 0]],
    lines: [[18, 122, 52, 102], [52, 102, 80, 90], [102, 76, 130, 56], [130, 56, 146, 38], [52, 102, 46, 70]] },
  { id: "lone-tree", name: "Lone Tree", kind: "Mending", line: "stood on your own, more than you’d have chosen",
    stars: [[80, 148, 0], [80, 104, 0], [48, 92, 0], [80, 40, 1], [112, 92, 0], [140, 22, 0]],
    lines: [[80, 148, 80, 104], [48, 92, 80, 40], [80, 40, 112, 92], [112, 92, 48, 92]] },
  { id: "hearth", name: "Hearth", kind: "Enjoying it", line: "kept things warm for the people close to you",
    stars: [[80, 24, 1], [34, 66, 0], [126, 66, 0], [42, 132, 0], [118, 132, 0], [80, 110, 1]],
    lines: [[34, 66, 80, 24], [80, 24, 126, 66], [34, 66, 42, 132], [42, 132, 118, 132], [118, 132, 126, 66]] },
  { id: "kite", name: "Kite", kind: "Enjoying it", line: "kept it light, and went where the wind took you",
    stars: [[84, 16, 1], [126, 58, 1], [86, 112, 0], [42, 62, 0], [98, 130, 0], [90, 146, 0], [108, 152, 0]],
    lines: [[84, 16, 126, 58], [126, 58, 86, 112], [86, 112, 42, 62], [42, 62, 84, 16], [84, 16, 86, 112], [86, 112, 98, 130], [98, 130, 90, 146], [90, 146, 108, 152]] },
  { id: "orchard", name: "Orchard", kind: "Enjoying it", line: "looked after things slowly, and saw them come good",
    stars: [[26, 134, 0], [36, 82, 1], [80, 134, 0], [80, 58, 1], [134, 134, 0], [124, 82, 1]],
    lines: [[26, 134, 80, 134], [80, 134, 134, 134], [26, 134, 36, 82], [80, 134, 80, 58], [134, 134, 124, 82]] },
  { id: "twin-stars", name: "Twin Stars", kind: "Enjoying it", line: "made room for someone new",
    stars: [[66, 70, 1], [96, 88, 1], [28, 40, 0], [132, 36, 0], [36, 132, 0], [128, 126, 0]],
    lines: [[66, 70, 96, 88]] },] as Constellation[];

/** The same line in their own voice, for a picture they share: "kept things warm for the people close to me". */
export const inMyVoice = (line: string): string => line
  .replace(/\b(needed|close to|took) you\b/g, "$1 me").replace(/\byourself\b/g, "myself").replace(/\byour\b/g, "my").replace(/\byou\b/g, "I");

export const CONSTELLATION_BY_ID = Object.fromEntries(CONSTELLATIONS.map((c) => [c.id, c])) as Record<ConstellationId, Constellation>;

// ---------- the nearest

/** Words people use about themselves that point to a figure. Whole words, or a word start where it ends in "~". */
const WORDS: Partial<Record<ConstellationId, string[]>> = {
  compass: ["my own way", "for myself", "said no", "decided", "my own", "independen~", "brave", "gut", "instinct", "stood up"],
  ladder: ["finish what", "commit~", "driven", "ambitio~", "work hard", "worked hard", "hard work", "push~", "disciplin~", "determin~", "goal~", "saw it through"],
  "open-road": ["travel~", "explor~", "adventur~", "up for it", "up for anything", "say yes", "said yes", "somewhere new", "new places", "curious"],
  "open-book": ["learn~", "figuring", "curious", "question~", "read", "study", "studied", "train~", "beginner", "work it out", "worked it out"],
  stones: ["carry~", "carried", "strong", "stretched", "too much", "juggl~", "pressure", "reliable", "depend~", "responsib~", "hold it together"],
  lantern: ["help~", "listen~", "advice", "support~", "mentor", "looked after", "look after", "there for", "coach~", "kind", "encourag~", "calm them"],
  cradle: ["parent", "mum to", "dad to", "carer", "caring for", "my son", "my daughter", "my kids", "baby"],
  storm: ["got through", "get through", "surviv~", "coped", "crisis", "resilien~", "tough"],
  bridge: ["between", "changing", "not there yet", "getting there", "transition", "on the way"],
  gate: ["let go", "letting go", "moved on", "walked away", "walk away", "left", "quit", "ended"],
  hourglass: ["patient", "patience", "waiting", "wait"],
  mist: ["not sure", "unsure", "lost", "foggy", "don't know", "confused"],
  wheel: ["turn up", "turned up", "show up", "showed up", "consisten~", "steady", "steadier", "routine", "keep going", "kept going"],
  sapling: ["starting again", "started again", "start again", "new start", "fresh start", "grow~", "becoming", "finding my feet"],
  harbour: ["rest", "rested", "slow~", "calm", "calmer", "peace~", "boundar~", "breathe"],
  candle: ["miss him", "miss her", "missing", "grief", "grieving", "remember~"],
  "broken-bough": ["heal~", "heartbr~", "after the break", "rebuil~", "picked myself up"],
  "lone-tree": ["on my own", "by myself", "alone", "lonely", "self-reliant"],
  hearth: ["home", "family", "host~", "cook~", "together", "bring people", "warm", "welcom~"],
  kite: ["fun", "funny", "laugh~", "light~", "spontaneous", "free", "joke~", "silly", "playful"],
  orchard: ["grateful", "content", "proud", "paid off", "came good", "care about", "careful", "getting it right"],
  "twin-stars": ["in love", "partner", "someone new", "let someone in", "opened up"],
};

/** What each value leans to, nearest first. */
const VALUE_LEAN: Record<string, ConstellationId[]> = {
  Adventure: ["open-road", "kite"], Freedom: ["compass", "kite"], Independence: ["compass", "lone-tree"], Courage: ["compass", "gate"],
  Learning: ["open-book", "sapling"], Growth: ["open-book", "sapling"], Craft: ["orchard", "ladder"], Ambition: ["ladder", "open-road"],
  Family: ["hearth", "cradle"], Home: ["hearth", "harbour"], "Being there": ["lantern", "hearth"], Kindness: ["lantern", "hearth"],
  Community: ["lantern", "hearth"], "Making a difference": ["lantern", "ladder"], Friendship: ["hearth", "kite"], Fun: ["kite", "open-road"],
  Calm: ["harbour", "wheel"], Health: ["harbour", "wheel"], Security: ["orchard", "stones"], Nature: ["orchard", "harbour"],
  Creativity: ["compass", "kite"], Faith: ["candle", "harbour"], Honesty: ["compass", "lantern"], Fairness: ["lantern", "stones"],
};

/**
 * What they wrote about themselves in Part II, heaviest where it says most about who they've been. Never what they judge
 * themselves for (c2.self.judge…) or what other people don't know (c2.others.hidden), and nothing from Part I.
 */
function sources(b: Book): { text: string; weight: number }[] {
  const from: [number, string[]][] = [
    [2, ["c2.portrait", "c2.self.wellSays"]],
    [1.5, ["c2.self.well", "c2.self.notice", "c2.others.come", "c2.others.thank", "c2.others.said"]],
    [1, ["c2.moreWhen", "c2.others.tease", "c2.room.close", "c2.room.work", ...["message", "friends", "work", "easy"].map((k) => `c2.comeTo.${k}`), ...values(b).map((v) => `c2.lived.${v}.yes`)]],
  ];
  return from.flatMap(([weight, paths]) => paths.map((p) => ({ text: current(b, p).trim(), weight }))).filter((x) => x.text);
}

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'");

function hit(text: string, word: string): boolean {
  const stem = word.endsWith("~");
  const w = stem ? word.slice(0, -1) : word;
  const t = norm(text);
  for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) {
    const before = i === 0 || !/[a-z]/.test(t[i - 1]);
    const after = stem || i + w.length >= t.length || !/[a-z]/.test(t[i + w.length]);
    if (before && after) return true;
  }
  return false;
}

/** Every figure, nearest first. Ties keep the figures' own order. */
export function rankConstellations(b: Book): { id: ConstellationId; score: number }[] {
  const src = sources(b);
  return CONSTELLATIONS.map((c, order) => {
    let score = -order / 1000;
    for (const s of src) if ((WORDS[c.id] ?? []).some((w) => hit(s.text, w))) score += s.weight;
    // The one they want more of is what the year was short of, so it doesn't say who they were in it.
    values(b).forEach((v, i) => { if (v === moreOf(b)) return; const at = VALUE_LEAN[v]?.indexOf(c.id) ?? -1; if (at >= 0) score += (2.4 - i * 0.3) * (at ? 0.4 : 1); });
    return { id: c.id, score };
  }).sort((p, q) => q.score - p.score);
}

/** The three to offer first. With little to go on, three that could be most people's year. */
export function nearestThree(b: Book): Constellation[] {
  const near = rankConstellations(b).filter((m) => m.score > 0).map((m) => m.id);
  return [...new Set<ConstellationId>([...near, "compass", "lantern", "sapling"])].slice(0, 3).map((id) => CONSTELLATION_BY_ID[id]);
}

/** The one they chose, if they have. Arbor never chooses for them. */
export const chosenConstellation = (b: Book): Constellation | undefined => CONSTELLATION_BY_ID[str(b, "mark.c2") as ConstellationId];
