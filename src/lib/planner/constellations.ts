import { current, list, rows, str, type Book } from "./book.ts";
import { AREAS5, LITTLE_PARTS } from "./content.ts";
import { months, remembered } from "./derive.ts";

// Chapter II's mark: the year you've been living (docs/arbor-year.md §7).
// 22 of Arbor's own figures, none from real constellations, in five kinds
// of year. Arbor suggests the nearest from their own words, leaning on
// Chapter I first and values second. No AI: plain word lists, and every
// "why" quotes them back rather than writing for them. They can always
// choose another.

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
  /** What kind of year it is, in Arbor's words. */
  line: string;
  /** [x, y, bright] in a 160 × 160 box; bright stars are amber. */
  stars: [number, number, number][];
  lines: [number, number, number, number][];
}

export const KINDS = ["Going somewhere", "Holding things up", "In between", "Mending", "Good to you"];

/** These need gentle wording: the "why" only quotes, never cheers. */
export const GENTLE: ConstellationId[] = ["candle", "storm", "broken-bough", "lone-tree", "stones", "mist"];

export const CONSTELLATIONS: Constellation[] = [
  { id: "compass", name: "Compass", kind: "Going somewhere", line: "A year you went your own way, and did your own thing.",
    stars: [[80, 16, 1], [142, 80, 0], [80, 144, 0], [18, 80, 0], [80, 80, 1], [64, 64, 0], [96, 96, 0]],
    lines: [[80, 16, 80, 80], [80, 80, 80, 144], [18, 80, 80, 80], [80, 80, 142, 80], [64, 64, 80, 80], [80, 80, 96, 96]] },
  { id: "ladder", name: "Ladder", kind: "Going somewhere", line: "A year of climbing. Head down, working towards something.",
    stars: [[58, 134, 0], [62, 92, 0], [66, 50, 0], [102, 134, 0], [98, 92, 0], [94, 50, 0], [80, 16, 1]],
    lines: [[58, 134, 62, 92], [62, 92, 66, 50], [102, 134, 98, 92], [98, 92, 94, 50], [58, 134, 102, 134], [62, 92, 98, 92], [66, 50, 94, 50], [66, 50, 80, 16], [94, 50, 80, 16]] },
  { id: "open-road", name: "Open Road", kind: "Going somewhere", line: "A year on the move. New places, not much standing still.",
    stars: [[40, 150, 0], [72, 126, 0], [58, 98, 0], [90, 76, 0], [78, 52, 0], [100, 32, 0], [108, 16, 1]],
    lines: [[40, 150, 72, 126], [72, 126, 58, 98], [58, 98, 90, 76], [90, 76, 78, 52], [78, 52, 100, 32], [100, 32, 108, 16]] },
  { id: "open-book", name: "Open Book", kind: "Going somewhere", line: "A year of learning. Studying, training, picking up something new.",
    stars: [[80, 50, 1], [80, 130, 0], [20, 40, 0], [20, 120, 0], [140, 40, 0], [140, 120, 0]],
    lines: [[20, 40, 80, 50], [80, 50, 140, 40], [20, 120, 80, 130], [80, 130, 140, 120], [20, 40, 20, 120], [140, 40, 140, 120], [80, 50, 80, 130]] },
  { id: "stones", name: "Stones", kind: "Holding things up", line: "A year you carried a lot of weight, and kept carrying it.",
    stars: [[38, 134, 1], [122, 134, 0], [52, 100, 0], [110, 100, 0], [64, 70, 0], [98, 70, 0], [80, 42, 1]],
    lines: [[38, 134, 122, 134], [38, 134, 52, 100], [122, 134, 110, 100], [52, 100, 110, 100], [52, 100, 64, 70], [110, 100, 98, 70], [64, 70, 98, 70], [64, 70, 80, 42], [98, 70, 80, 42]] },
  { id: "lantern", name: "Lantern", kind: "Holding things up", line: "A year spent lighting the way for other people, sometimes before yourself.",
    stars: [[80, 14, 1], [60, 40, 0], [100, 40, 0], [54, 104, 0], [106, 104, 0], [80, 72, 1], [70, 128, 0], [90, 128, 0]],
    lines: [[60, 40, 80, 14], [80, 14, 100, 40], [60, 40, 54, 104], [100, 40, 106, 104], [54, 104, 70, 128], [70, 128, 90, 128], [90, 128, 106, 104]] },
  { id: "cradle", name: "Cradle", kind: "Holding things up", line: "A year organised around someone small.",
    stars: [[24, 66, 0], [40, 102, 0], [80, 120, 0], [120, 102, 0], [136, 66, 0], [80, 82, 1]],
    lines: [[24, 66, 40, 102], [40, 102, 80, 120], [80, 120, 120, 102], [120, 102, 136, 66]] },
  { id: "storm", name: "Storm", kind: "Holding things up", line: "A year that happened to you. You didn’t choose it; you got through it.",
    stars: [[98, 14, 0], [58, 74, 0], [92, 78, 0], [52, 146, 1], [32, 34, 0], [134, 46, 0]],
    lines: [[98, 14, 58, 74], [58, 74, 92, 78], [92, 78, 52, 146]] },
  { id: "bridge", name: "Bridge", kind: "In between", line: "A year in between. Leaving one thing, not yet in the next.",
    stars: [[14, 112, 0], [44, 76, 0], [80, 60, 1], [116, 76, 0], [146, 112, 0], [44, 112, 0], [116, 112, 0]],
    lines: [[14, 112, 44, 76], [44, 76, 80, 60], [80, 60, 116, 76], [116, 76, 146, 112], [14, 112, 44, 112], [44, 112, 116, 112], [116, 112, 146, 112], [44, 76, 44, 112], [116, 76, 116, 112]] },
  { id: "gate", name: "Gate", kind: "In between", line: "A year a long chapter closed. Through the gate, into open ground.",
    stars: [[40, 142, 0], [40, 48, 0], [120, 142, 0], [120, 48, 0], [70, 30, 0], [70, 118, 0], [96, 92, 1]],
    lines: [[40, 142, 40, 48], [120, 142, 120, 48], [40, 48, 70, 30], [70, 30, 70, 118], [70, 118, 40, 142]] },
  { id: "hourglass", name: "Hourglass", kind: "In between", line: "A year of waiting. On hold for news, a decision, the next thing.",
    stars: [[36, 20, 0], [124, 20, 0], [80, 80, 1], [36, 140, 0], [124, 140, 0]],
    lines: [[36, 20, 124, 20], [36, 20, 80, 80], [124, 20, 80, 80], [80, 80, 36, 140], [80, 80, 124, 140], [36, 140, 124, 140]] },
  { id: "mist", name: "Mist", kind: "In between", line: "A year that’s hard to see. You’re not quite sure where it went.",
    stars: [[30, 62, 0], [70, 48, 0], [112, 70, 0], [50, 102, 0], [96, 110, 0], [132, 98, 0], [76, 134, 0]],
    lines: [[30, 62, 70, 48], [96, 110, 132, 98]] },
  { id: "wheel", name: "Wheel", kind: "In between", line: "A year of the same week, round again. Steady, maybe a bit stuck.",
    stars: [[80, 80, 1], [80, 30, 0], [123, 55, 0], [123, 105, 0], [80, 130, 0], [37, 105, 0], [37, 55, 0]],
    lines: [[80, 80, 80, 30], [80, 80, 123, 55], [80, 80, 123, 105], [80, 80, 80, 130], [80, 80, 37, 105], [80, 80, 37, 55], [80, 30, 123, 55], [123, 55, 123, 105], [123, 105, 80, 130], [80, 130, 37, 105], [37, 105, 37, 55], [37, 55, 80, 30]] },
  { id: "sapling", name: "Sapling", kind: "Mending", line: "A year of starting again. Small, new, and still finding its feet.",
    stars: [[80, 148, 1], [80, 104, 0], [54, 80, 0], [106, 72, 0], [80, 50, 1], [64, 28, 0], [98, 32, 0]],
    lines: [[80, 148, 80, 104], [80, 104, 54, 80], [80, 104, 80, 50], [80, 50, 106, 72], [80, 50, 64, 28], [80, 50, 98, 32]] },
  { id: "harbour", name: "Harbour", kind: "Mending", line: "A year of resting up. Slowing down after a long stretch.",
    stars: [[20, 108, 0], [40, 138, 0], [80, 148, 0], [120, 138, 0], [140, 108, 0], [80, 96, 1], [80, 60, 0]],
    lines: [[20, 108, 40, 138], [40, 138, 80, 148], [80, 148, 120, 138], [120, 138, 140, 108], [80, 96, 80, 60]] },
  { id: "candle", name: "Candle", kind: "Mending", line: "A year of missing someone.",
    stars: [[64, 72, 0], [96, 72, 0], [64, 142, 0], [96, 142, 0], [80, 56, 0], [80, 32, 1]],
    lines: [[64, 72, 96, 72], [64, 72, 64, 142], [96, 72, 96, 142], [64, 142, 96, 142], [80, 56, 80, 32]] },
  { id: "broken-bough", name: "Broken Bough", kind: "Mending", line: "A year something ended that you thought would last.",
    stars: [[18, 122, 0], [52, 102, 0], [80, 90, 1], [102, 76, 1], [130, 56, 0], [146, 38, 0], [46, 70, 0]],
    lines: [[18, 122, 52, 102], [52, 102, 80, 90], [102, 76, 130, 56], [130, 56, 146, 38], [52, 102, 46, 70]] },
  { id: "lone-tree", name: "Lone Tree", kind: "Mending", line: "A year more on your own than you’d have chosen.",
    stars: [[80, 148, 0], [80, 104, 0], [48, 92, 0], [80, 40, 1], [112, 92, 0], [140, 22, 0]],
    lines: [[80, 148, 80, 104], [48, 92, 80, 40], [80, 40, 112, 92], [112, 92, 48, 92]] },
  { id: "hearth", name: "Hearth", kind: "Good to you", line: "A year that happened mostly at home, close to your people.",
    stars: [[80, 24, 1], [34, 66, 0], [126, 66, 0], [42, 132, 0], [118, 132, 0], [80, 110, 1]],
    lines: [[34, 66, 80, 24], [80, 24, 126, 66], [34, 66, 42, 132], [42, 132, 118, 132], [118, 132, 126, 66]] },
  { id: "kite", name: "Kite", kind: "Good to you", line: "A lighter year. You went where the wind took you.",
    stars: [[84, 16, 1], [126, 58, 1], [86, 112, 0], [42, 62, 0], [98, 130, 0], [90, 146, 0], [108, 152, 0]],
    lines: [[84, 16, 126, 58], [126, 58, 86, 112], [86, 112, 42, 62], [42, 62, 84, 16], [84, 16, 86, 112], [86, 112, 98, 130], [98, 130, 90, 146], [90, 146, 108, 152]] },
  { id: "orchard", name: "Orchard", kind: "Good to you", line: "A good, steady year. Things you planted came good.",
    stars: [[26, 134, 0], [36, 82, 1], [80, 134, 0], [80, 58, 1], [134, 134, 0], [124, 82, 1]],
    lines: [[26, 134, 80, 134], [80, 134, 134, 134], [26, 134, 36, 82], [80, 134, 80, 58], [134, 134, 124, 82]] },
  { id: "twin-stars", name: "Twin Stars", kind: "Good to you", line: "A year shaped by someone new.",
    stars: [[66, 70, 1], [96, 88, 1], [28, 40, 0], [132, 36, 0], [36, 132, 0], [128, 126, 0]],
    lines: [[66, 70, 96, 88]] },] as Constellation[];

export const CONSTELLATION_BY_ID = Object.fromEntries(CONSTELLATIONS.map((c) => [c.id, c])) as Record<ConstellationId, Constellation>;

// ---------- matching

/** Words in their own writing that point to a kind of year. Whole words, or a word start where it ends in "~". */
const WORDS: Partial<Record<ConstellationId, string[]>> = {
  candle: ["died", "death", "funeral", "passed away", "grief", "grieving", "bereave~", "lost my", "lost our", "miss him", "miss her", "missing"],
  "broken-bough": ["break up", "broke up", "breakup", "split up", "separated", "divorce", "ended", "redundan~", "laid off", "fell through", "fell apart"],
  storm: ["hospital", "operation", "diagnos~", "illness", "ill", "surgery", "flood", "crisis", "accident", "chaos", "out of nowhere"],
  stones: ["stretched", "exhaust~", "carrying", "too much", "juggl~", "overwhelm~", "burnt out", "burned out", "pressure", "caring for", "carer"],
  "lone-tree": ["lonely", "loneliness", "on my own", "alone", "isolat~", "nobody", "no one"],
  cradle: ["baby", "born", "newborn", "pregnan~", "nappies", "maternity", "paternity", "parental leave", "nursery"],
  "twin-stars": ["met someone", "new relationship", "girlfriend", "boyfriend", "fiancé", "engaged", "first date", "moved in together", "fell in love"],
  lantern: ["helped", "helping", "support", "volunteer", "mentor", "looked after", "there for", "coach"],
  ladder: ["promot~", "new job", "new role", "lead", "led", "project", "career", "pay rise", "target", "deadline", "work hard"],
  "open-road": ["travel~", "trip", "abroad", "flew", "road trip", "holiday", "moved to", "moved house", "festival", "explor~"],
  "open-book": ["course", "studied", "study", "exam", "degree", "learned", "learnt", "learning", "training", "qualif~", "read more"],
  compass: ["my own way", "for myself", "said no", "decided", "my own", "freelance", "own business", "started my", "brave"],
  bridge: ["between", "transition", "leaving", "notice", "handover", "half way", "halfway", "not yet"],
  gate: ["left", "quit", "finished", "graduat~", "retire~", "last day", "closed", "moved on", "chapter"],
  hourglass: ["waiting", "on hold", "results", "visa", "decision", "applied", "interview", "limbo"],
  mist: ["blur", "foggy", "don't remember", "can't remember", "not sure", "lost track", "flew by", "where it went"],
  wheel: ["routine", "same", "every week", "stuck", "groundhog", "treadmill", "nothing changed", "commute"],
  sapling: ["new start", "fresh start", "starting again", "started again", "new city", "new flat", "new house", "begin", "first time"],
  harbour: ["rest", "slow", "sabbatical", "recover", "break", "quiet", "calm", "burnout", "time off", "sleep"],
  hearth: ["home", "family", "kids", "garden", "cooking", "sunday lunch", "at ours", "nights in", "together"],
  kite: ["fun", "spontaneous", "laughed", "party", "gig", "danced", "adventure", "summer", "lighter", "free"],
  orchard: ["paid off", "came good", "worked out", "steady", "good year", "proud", "grew", "saved", "harvest"],
};

const VALUE_LEAN: Record<string, ConstellationId[]> = {
  Adventure: ["open-road", "kite"], Freedom: ["compass", "kite"], Independence: ["compass"], Courage: ["compass", "gate"],
  Learning: ["open-book"], Growth: ["open-book", "sapling"], Craft: ["ladder"], Ambition: ["ladder"],
  Family: ["hearth", "cradle"], Home: ["hearth"], "Being there": ["lantern"], Kindness: ["lantern"], Community: ["lantern"],
  "Making a difference": ["lantern"], Friendship: ["hearth", "kite"], Fun: ["kite"], Calm: ["harbour"], Health: ["harbour"],
  Security: ["orchard", "stones"], Nature: ["orchard"], Creativity: ["compass", "kite"], Faith: ["candle", "harbour"],
};

interface Source { text: string; weight: number }

/** Their Chapter I writing, heaviest where it says most about the year. Never the hard part: that stays on its own page. */
function sources(b: Book): Source[] {
  const out: Source[] = [];
  const add = (text: string, weight: number) => { if (text.trim()) out.push({ text: text.trim(), weight }); };
  add(current(b, "c1.name.title"), 3);
  add(current(b, "c1.name.sentence"), 3);
  for (const r of remembered(b)) { add(r.text, 2.5); add(r.why ?? "", 2); }
  add(current(b, "c1.taught.1"), 2);
  add(current(b, "c1.taught.2"), 2);
  for (const p of rows<{ did: string }>(b, "c1.proud")) add(p?.did ?? "", 2);
  for (const m of months(b)) add(m.text ?? "", 1);
  for (const [part] of LITTLE_PARTS) { add(current(b, `c1.little.${part}.better`), 1); add(current(b, `c1.little.${part}.worse`), 1); }
  for (const a of AREAS5) add(current(b, `c1.living.${a.id}.a1`), 1);
  return out;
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

/** The sentence their word was in, short enough to quote. */
function quote(text: string, word: string): string {
  const parts = text.split(/(?<=[.!?])\s+|\n+/);
  const s = (parts.find((p) => hit(p, word)) ?? text).trim().replace(/[.]$/, "");
  return s.length > 90 ? s.slice(0, 88).replace(/\s+\S*$/, "") + "…" : s;
}

export interface Match { id: ConstellationId; score: number; why: string }

/** Every figure scored against their year, best first. Ties keep the figures' own order. */
export function rankConstellations(b: Book): Match[] {
  const src = sources(b);
  const ms = months(b);
  const quiet = ms.filter((m) => m.quiet).length;
  const written = ms.filter((m) => m.text).length;
  const felt = AREAS5.map((a) => str(b, `c1.living.${a.id}.felt`));
  const hard = felt.filter((f) => f === "Hard").length;
  const good = felt.filter((f) => f === "Good").length;
  const values = list<string>(b, "c2.values");
  const title = current(b, "c1.name.title");

  return CONSTELLATIONS.map((c, order) => {
    let score = 0;
    let best: { w: number; text: string; word: string } | null = null;
    for (const word of WORDS[c.id] ?? []) {
      for (const s of src) {
        if (!hit(s.text, word)) continue;
        score += s.weight;
        if (!best || s.weight > best.w) best = { w: s.weight, text: s.text, word };
      }
    }
    if (c.id === "mist" && quiet >= 4) score += 3;
    if (c.id === "harbour" && quiet >= 2) score += 1;
    if (c.id === "mist" && written > 0 && written <= 3 && quiet === 0) score += 1;
    if ((c.id === "stones" || c.id === "storm") && hard >= 2) score += 2;
    if ((c.id === "orchard" || c.id === "kite") && good >= 3 && hard === 0) score += 2;
    values.forEach((v, i) => { if (VALUE_LEAN[v]?.includes(c.id)) score += i === 0 ? 1.5 : 1; });

    let why: string;
    if (best) {
      const q = quote(best.text, best.word);
      why = norm(q) === norm(title) ? `You called it “${title}”.` : `You wrote “${q}”` + (title ? `, and called it “${title}”.` : ".");
    } else if (c.id === "mist" && quiet) {
      why = `${quiet} of your months were quiet ones.`;
    } else {
      const v = values.find((x) => VALUE_LEAN[x]?.includes(c.id));
      why = v ? `You put ${v} among what matters most.` : title ? `You called it “${title}”.` : c.line;
    }
    return { id: c.id, score: score - order / 1000, why };
  }).sort((a, b2) => b2.score - a.score);
}

/** The suggestion: the nearest figure, or the Compass when there's nothing to go on. */
export function suggestConstellation(b: Book): Match {
  const r = rankConstellations(b);
  return r[0].score > 0 ? r[0] : { ...r.find((m) => m.id === "compass")!, why: CONSTELLATION_BY_ID.compass.line };
}

/** What's in the book: their choice if they made one, otherwise the suggestion. */
export function chosenConstellation(b: Book): { c: Constellation; why: string; chosen: boolean } {
  const id = str(b, "mark.c2") as ConstellationId;
  const ranked = rankConstellations(b);
  if (id && CONSTELLATION_BY_ID[id]) return { c: CONSTELLATION_BY_ID[id], why: ranked.find((m) => m.id === id)!.why, chosen: true };
  const s = suggestConstellation(b);
  return { c: CONSTELLATION_BY_ID[s.id], why: s.why, chosen: false };
}
