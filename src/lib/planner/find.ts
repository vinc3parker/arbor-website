// Finding photos for the board. The search goes through our own server (app/year/photos), so the key stays there, and comes
// from Pixabay: https://pixabay.com/api/docs/. Its rules: remember a search for 24 hours, keep a copy of a photo instead of
// linking to it, and say where the photos are from. To change where they come from, change this file.

export const FROM = { name: "Pixabay", url: "https://pixabay.com" };
/** The most searched for at once, and how many pages of it. */
export const MOST_LETTERS = 100;
export const MOST_PAGES = 5;
const EACH = 30;

export interface Found {
  id: string;
  /** To look at while choosing. */
  thumb: string;
  /** The one that's kept. */
  full: string;
  w: number;
  h: number;
  /** What's in it, in a few words. */
  alt: string;
}

const LITTLE = new Set("a an the of at in on to for with and or but my mine me i i’m i'm our ours us we your you his her their is are be been being am was it its that this than then so some someone more most every each own up out off by from into about as not don’t don't".split(" "));

/** The answers page 23 offers that are ideas, not things: what a photo of one would be of. Everything else is looked for as it's written. */
const SEEN_AS: Record<string, string> = {
  "work i care about": "creative workspace", "being there": "friends hug", "being outdoors": "hiking mountains", "making things": "craft hands", "making a difference": "volunteers helping",
  security: "cosy home", independence: "solo travel", love: "couple love", ambition: "climbing summit", fairness: "team hands together", honesty: "friends talking", fun: "friends laughing", courage: "climbing mountain", craft: "craftsman workshop", growth: "sprout soil", home: "cosy living room",
  "being a parent": "parent child", "being strong": "strength training", "a big challenge": "marathon runners", "good food": "dinner table", rest: "hammock relax", "a clear head": "walking beach",
  "slow mornings": "morning coffee", "time to myself": "reading cafe", "money sorted": "savings jar", "my own business": "small shop owner", learning: "student laptop", "the sea": "sea waves", animals: "dog friend", music: "concert guitar",
};

/** What to look for, from something they've written: "Sunday lunch at mine" is looked for as "sunday lunch". Fewer words each time, in case there's nothing. */
export function searches(text: string): string[] {
  const as = SEEN_AS[text.trim().toLowerCase()];
  if (as) return [as, as.split(" ")[0]].filter((x, i, l) => l.indexOf(x) === i);
  const all = text.toLowerCase().replace(/[^\p{L}\p{N}’' -]+/gu, " ").split(/\s+/).filter(Boolean);
  const told = all.filter((w) => !LITTLE.has(w));
  const words = told.length ? told : all;
  const tries = [words.slice(0, 5), words.slice(0, 2), words.slice(-1)];
  return [...new Set(tries.map((t) => t.join(" ").slice(0, MOST_LETTERS)))].filter(Boolean);
}

export const searchUrl = (key: string, q: string, page: number): string =>
  `https://pixabay.com/api/?${new URLSearchParams({ key, q, page: String(page), per_page: String(EACH), image_type: "photo", safesearch: "true" })}`;

/** The photos in an answer, without anything that isn't as it should be. */
export function foundIn(answer: unknown): Found[] {
  const hits = (answer as { hits?: unknown })?.hits;
  if (!Array.isArray(hits)) return [];
  return hits.flatMap((x): Found[] => {
    const [thumb, full] = [String(x?.webformatURL ?? ""), String(x?.largeImageURL ?? "")];
    const [w, h] = [Number(x?.webformatWidth), Number(x?.webformatHeight)];
    return isTheirs(thumb) && isTheirs(full) && w > 0 && h > 0 && x.id ? [{ id: `pixabay-${x.id}`, thumb: thumb.replace("_640.", "_340."), full, w, h, alt: String(x.tags ?? "").split(",").slice(0, 3).join(",").trim() || "A photo" }] : [];
  });
}

/** Only ever fetch a photo from where the photos are. */
export function isTheirs(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.username && !u.port && ((u.hostname === "pixabay.com" && u.pathname.startsWith("/get/")) || u.hostname === "cdn.pixabay.com");
  } catch { return false; }
}

/** Asked for by the planner itself, and not by a page somewhere else using our key. */
export const fromUs = (r: Request): boolean => r.headers.get("sec-fetch-site") === "same-origin";
