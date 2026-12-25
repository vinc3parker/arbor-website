import { CHAPTER_IDS, canSeal, chapterOpen, current, list, type Book, type ChapterId } from "./book.ts";
import { AREAS5, CHAPTERS, LITTLE_PARTS, WEEKDAY } from "./content.ts";
import { cameBefore, doneBy, fiveBefore, MONTH_NAMES, goals, knownBefore, leaving, listedBefore, livedBefore, months, scenes, values, workTiles, type Scene, type Tile } from "./derive.ts";

// Every place to write in the book, in the order they come (docs/arbor-year.md §3). The pages draw them (book/Pages.tsx),
// and tapping one brings a slip with what it needs (Fill.tsx).

export const FIRST_PAGE = 3;
export const LAST_PAGE = 35;

export interface Place {
  /** What it's called: "month.3". */
  k: string;
  page: number;
  /** For the button that goes to it: "Next: April". */
  label: string;
  empty: (b: Book) => boolean;
  /** Not on the way through: written when a part is finished, or whenever they like. */
  aside?: boolean;
  exists?: (b: Book) => boolean;
  /** Someone else has the answer. They pass it on the way through, but nothing waits for it. */
  later?: boolean;
  /** The line that heads a part. It sums the part up, so it waits until the rest is written. */
  last?: boolean;
}

const none = (...paths: string[]) => (b: Book) => paths.every((p) => { const v = b.answers[p]; return Array.isArray(v) ? !v.length : !current(b, p); });
const cells = (key: string, i: number, ...cols: string[]) => none(...cols.map((c) => `${key}.${i}.${c}`));
const nth = ["first", "second", "third", "fourth", "fifth", "sixth"];
const upTo = (n: number, make: (i: number) => Place): Place[] => Array.from({ length: n }, (_, i) => make(i));
const finish = (ch: ChapterId, page: number): Place => ({ k: `finish.${ch}`, page, label: `finish Part ${CHAPTERS.find((c) => c.id === ch)!.num}`, empty: (b) => !b.dry[ch] });
/** A plan needs one of their three to be for. The first is always there, so it can say so. */
const forGoal = (i: number) => (b: Book) => i === 0 || i < goals(b).length;

const now = (b: Book) => !listedBefore(b);
const since = (b: Book) => !cameBefore(b);
const working = (b: Book) => !fiveBefore(b);

export const PLACES: Place[] = [
  { k: "name", page: 3, label: "name the year", empty: none("c1.name.title", "c1.name.sentence"), aside: true, last: true },
  ...MONTH_NAMES.map((m, i): Place => ({ k: `month.${i}`, page: i < 6 ? 4 : 5, label: m, empty: (b) => { const x = months(b)[i]; return !x.text && !x.quiet && !x.photo; } })),
  ...upTo(3, (i) => ({ k: `remember.${i}`, page: 6, label: `${nth[i]} moment`, empty: cells("c1.remember", i, "text", "why") })),
  ...upTo(5, (i) => ({ k: `people.${i}`, page: 6, label: `${nth[i]} person`, empty: cells("c1.people", i, "name", "line") })),
  ...upTo(3, (i) => ({ k: `proud.${i}`, page: 7, label: `${nth[i]} proud thing`, empty: cells("c1.proud", i, "did", "took") })),
  { k: "proudSays", page: 7, label: "what they show me", empty: none("c1.proudSays") },
  { k: "living", page: 8, label: "how I’ve been living", exists: now, empty: none(...AREAS5.map((a) => `c1.living.${a.id}.felt`)) },
  { k: "lifted", page: 8, label: "what lifted my days", exists: now, empty: none("c1.lifted.what") },
  { k: "wore", page: 8, label: "what wore me down", exists: now, empty: none("c1.wore.what") },
  ...LITTLE_PARTS.map(([part], i): Place => ({ k: `little.${i}`, page: 8, exists: listedBefore, label: part.toLowerCase(), empty: none(`c1.little.${part}.better`, `c1.little.${part}.worse`) })),
  { k: "hard.what", page: 8, exists: listedBefore, label: "the hard part", empty: none("c1.hard.what") },
  { k: "hard.helped", page: 8, exists: listedBefore, label: "what helped", empty: none("c1.hard.helped") },
  { k: "hard.differently", page: 8, exists: listedBefore, label: "what I’d change", empty: none("c1.hard.differently") },
  { k: "hard.friend", page: 8, exists: listedBefore, label: "what I’d tell a friend", empty: none("c1.hard.friend") },
  ...AREAS5.map((a, i): Place => ({ k: `living.${i}`, page: 9, exists: listedBefore, label: a.label.toLowerCase(), empty: none(`c1.living.${a.id}.a1`, `c1.living.${a.id}.a2`, `c1.living.${a.id}.felt`) })),
  { k: "hardest.what", page: 9, label: "the hard parts", exists: now, empty: none("c1.hard.what") },
  { k: "hardest.friend", page: 9, label: "what I’d say to a friend", exists: now, empty: none("c1.hard.friend") },
  { k: "taught.1", page: 10, label: "first lesson", empty: none("c1.taught.1") },
  { k: "taught.2", page: 10, label: "second lesson", empty: none("c1.taught.2") },
  finish("c1", 10),

  { k: "values", page: 11, label: "what I value", empty: none("c2.values") },
  { k: "portrait", page: 11, label: "right now, I am", empty: none("c2.portrait"), aside: true, last: true },
  { k: "more", page: 12, label: "the one I want more of", exists: (b) => !livedBefore(b), empty: none("c2.more", "c2.moreWhen", "c2.moreKept", "c2.moreLooks") },
  ...upTo(5, (i): Place => ({ k: `lived.${i}`, page: 12, label: `${nth[i]} value`, exists: (b) => livedBefore(b) && (i === 0 || i < values(b).length), empty: (b) => { const v = values(b)[i]; return !v || none(`c2.lived.${v}.yes`, `c2.lived.${v}.no`)(b); } })),
  { k: "self.judge", page: 13, label: "something I judge myself for", empty: none("c2.self.judge") },
  { k: "self.judgeHead", page: 13, label: "what was in my head", empty: none("c2.self.judgeHead") },
  { k: "self.judgeFriend", page: 13, label: "what a friend would say", empty: none("c2.self.judgeFriend") },
  { k: "self.well", page: 13, label: "something I handled well", empty: none("c2.self.well") },
  { k: "self.wellHead", page: 13, label: "what was in my head", empty: none("c2.self.wellHead") },
  { k: "self.wellSays", page: 13, label: "what that says about me", empty: none("c2.self.wellSays") },
  { k: "self.notice", page: 13, label: "what I notice", empty: none("c2.self.notice") },
  { k: "come.message", page: 14, exists: cameBefore, label: "people message me", empty: none("c2.comeTo.message") },
  { k: "come.friends", page: 14, exists: cameBefore, label: "friends ask me", empty: none("c2.comeTo.friends") },
  { k: "come.work", page: 14, exists: cameBefore, label: "at work", empty: none("c2.comeTo.work") },
  { k: "come.easy", page: 14, exists: cameBefore, label: "comes easily", empty: none("c2.comeTo.easy") },
  { k: "others.come", page: 14, exists: since, label: "how others see me", empty: none("c2.others.come") },
  { k: "others.who", page: 14, exists: since, label: "someone who knows me", empty: none("c2.others.who") },
  { k: "others.thank", page: 14, exists: since, label: "what they’d thank me for", empty: none("c2.others.thank") },
  { k: "others.tease", page: 14, exists: since, label: "what they’d tease me about", empty: none("c2.others.tease") },
  { k: "others.hidden", page: 14, exists: since, label: "what they don’t know", empty: none("c2.others.hidden") },
  { k: "others.said", page: 14, exists: since, label: "ask them", empty: none("c2.others.said"), later: true },
  { k: "room.close", page: 15, exists: (b) => !knownBefore(b), label: "when I’ve left the room", empty: none("c2.room.close") },
  { k: "room.work", page: 15, exists: (b) => !knownBefore(b), label: "at work", empty: none("c2.room.work") },
  { k: "room.when", page: 15, exists: (b) => !knownBefore(b), label: "a reason to say it", empty: none("c2.room.when") },
  { k: "known.close", page: 15, exists: knownBefore, label: "known for", empty: none("c2.known.close", "c2.known.closeNow") },
  { k: "known.work", page: 15, exists: knownBefore, label: "in my work", empty: none("c2.known.work", "c2.known.workNow") },
  { k: "known.how", page: 15, label: "one thing I’d change", empty: none("c2.known.how") },
  finish("c2", 17),

  { k: "sentence", page: 18, label: "in five years", empty: none("c3.sentence"), aside: true, last: true },
  { k: "date", page: 19, label: "set the date", empty: none("c3.date.myAge", "c3.date.people") },
  { k: "later", page: 19, label: "what not to leave", exists: working, empty: none("c3.later") },
  ...upTo(3, (i) => ({ k: `done.${i}`, page: 19, label: `${nth[i]} thing I’ve done`, exists: working, empty: cells("c3.done", i, "t") })),
  { k: "still", page: 19, label: "if nobody knew", exists: (b) => working(b) && doneBy(b).some((d) => d.t), empty: none("c3.still") },
  // One without anything done to be for has nothing to ask. The first is always there, so it can say so.
  ...upTo(3, (i) => ({ k: `does.${i}`, page: 20, label: i ? `the ${nth[i]}` : "what I do most weeks", exists: (b) => working(b) && (i === 0 || !!doneBy(b)[i].t), empty: (b) => cells("c3.done", i, "does")(b) && none(`c3.now.${i}`)(b) })),
  ...WEEKDAY.map((w): Place => ({ k: `weekday.${w.id}`, page: 21, label: w.label.toLowerCase(), exists: working, empty: none(`c3.weekday.${w.id}.text`) })),
  { k: "glad", page: 21, label: "would I be glad?", exists: working, empty: none("c3.glad") },
  ...WEEKDAY.map((w): Place => ({ k: `was.${w.id}`, page: 19, label: w.label.toLowerCase(), exists: fiveBefore, empty: none(`c3.weekday.${w.id}.text`) })),
  { k: "kind", page: 19, exists: fiveBefore, label: "who I’ve become", empty: none("c3.become.kind") },
  ...upTo(3, (i) => ({ k: `someone.${i}`, page: 19, exists: fiveBefore, label: "I’m someone who", empty: cells("c3.become.someone", i, "t") })),
  { k: "work.facts", page: 20, exists: fiveBefore, label: "my work", empty: none("c3.work.heading", "c3.work.where", "c3.work.changed", "c3.work.matters") },
  { k: "work.w1", page: 20, exists: fiveBefore, label: "my days", empty: none("c3.work.w1") },
  { k: "work.w2", page: 20, exists: fiveBefore, label: "why that", empty: none("c3.work.w2") },
  { k: "work.w3", page: 20, exists: fiveBefore, label: "what it gives", empty: none("c3.work.w3") },
  { k: "around", page: 20, exists: fiveBefore, label: "the people", empty: none("c3.become.people") },
  { k: "inspires", page: 20, exists: fiveBefore, label: "who inspires me", empty: none("c3.become.inspires") },
  ...AREAS5.map((a, i): Place => ({ k: `rest.${i}`, page: 21, exists: fiveBefore, label: a.label.toLowerCase(), empty: none(`c3.rest.${a.id}.a1`, `c3.rest.${a.id}.a2`) })),
  { k: "letter", page: 22, label: "the letter", empty: none("c3.letter.body", "c3.letter.place") },
  { k: "nearly", page: 22, label: "what got in the way", empty: none("c3.letter.nearly") },
  finish("c3", 22),

  { k: "yearFor", page: 23, label: "this year is for", empty: none("c4.yearFor"), aside: true, last: true },
  { k: "three", page: 23, label: "my three", empty: none("c4.three"), aside: true },
  ...upTo(3, (i) => ({ k: `two.${i}`, page: 24, label: `${nth[i]} true thing`, empty: cells("c4.twoYears", i, "t") })),
  { k: "leave", page: 24, label: "leave behind", empty: (b) => !leaving(b).length },
  { k: "three", page: 24, label: "choose my three", empty: none("c4.three") },
  { k: "three", page: 25, label: "my three", empty: none("c4.three"), aside: true },
  ...upTo(3, (i) => ({ k: `plan.${i}`, page: 25, label: `${nth[i]} plan`, exists: forGoal(i), empty: cells("c4.plan", i, "to", "why", "week", "room", "month") })),
  ...upTo(3, (i) => ({ k: `stuck.${i}`, page: 26, label: i ? `the ${nth[i]}` : "when it gets hard", exists: forGoal(i), empty: cells("c4.plan", i, "stop", "when", "ill", "str", "strt", "miss") })),
  finish("c4", 26),

  ...upTo(8, (i): Place => ({ k: `tile.${i}`, page: 27, label: i < 6 ? `${nth[i]} piece` : `${nth[i - 6]} piece of work`, empty: (b) => !(i < 6 ? scenes(laidOut(b))[i]?.words : workTiles(b)[i - 6]?.words) })),
  finish("c5", 28),

  ...upTo(3, (i) => ({ k: `first.${i}`, page: 29, label: `${nth[i]} step`, exists: forGoal(i), empty: cells("c6.first", i, "step", "day", "after") })),
  { k: "corner", page: 29, label: "in my corner", empty: none("c6.corner.name", "c6.corner.findBy") },
  ...MONTH_NAMES.map((m, i): Place => ({ k: `dates.${i}`, page: 30, label: m, aside: true, empty: (b) => !list<{ date: string }>(b, "c6.dates.extra").some((d) => Number(d?.date?.slice(5, 7)) === i + 1) })),
  { k: "calendar", page: 30, label: "my calendar", empty: () => false },
  { k: "pull", page: 31, label: "pulling apart", empty: none("c6.pull") },
  finish("c6", 31),
  ...["30", "2", "3"].map((x, i): Place => ({ k: `note.${x}`, page: 32 + i, label: "notes", aside: true, empty: none(`notes.${x}`) })), // the first keeps the name it had in older books
  { k: "seal", page: 35, label: "seal the book", empty: (b) => canSeal(b) },
];

export const placeAt = (k: string | undefined, pages: number[]): Place | undefined => PLACES.find((p) => p.k === k && pages.includes(p.page));

/** The line that heads this part, if it's the one thing left to write before finishing. */
export function headLeft(b: Book, ch: ChapterId): Place | undefined {
  return b.dry[ch] ? undefined : PLACES.find((p) => p.last && chapterOfPage(p.page) === ch && p.empty(b));
}

/** The last page of a part with something to write. Part II has its constellation after that. */
export const lastToWrite = (ch: ChapterId): number => Math.max(...PLACES.filter((p) => chapterOfPage(p.page) === ch && !p.aside && !p.k.startsWith("finish.")).map((p) => p.page));

const ends = (p?: Place) => (p?.k.startsWith("finish.") ? (p.k.slice(7) as ChapterId) : undefined);

/** The next place on the way through the book. A part ends back at the line that heads it, and that's where it's finished. */
export function placeAfter(b: Book, p: Place): Place | undefined {
  if (p.aside) return undefined;
  const here = ends(p);
  const head = here && headLeft(b, here);
  if (head) return head;
  const next = PLACES.slice(PLACES.indexOf(p) + 1).find((x) => !x.aside && (!x.exists || x.exists(b)));
  const ch = ends(next);
  return (ch && headLeft(b, ch)) || next;
}

/** The part this place can finish: from its box at the end, once the line that heads it is written, or from that line. */
export function finishes(b: Book, p: Place): ChapterId | undefined {
  const ch = p.last ? chapterOfPage(p.page) : ends(p);
  if (!ch || b.dry[ch]) return undefined;
  return p.last ? (markPage(b) >= lastToWrite(ch) ? ch : undefined) : headLeft(b, ch) ? undefined : ch;
}

/** A line that heads its part waits until they've written on the part's last page. The part's finish box sends them to it. */
export function waits(b: Book, k: string): boolean {
  const p = PLACES.find((x) => x.k === k);
  const ch = p?.last && chapterOfPage(p.page);
  return !!ch && !b.dry[ch] && p.empty(b) && markPage(b) < lastToWrite(ch);
}

/** The next place to write on these pages. A finished part has nothing left to ask for. */
export const emptyOn = (b: Book, pages: number[]): Place | undefined =>
  PLACES.find((p) => pages.includes(p.page) && !b.dry[chapterOfPage(p.page) ?? "c1"] && !p.later && (p.last ? !waits(b, p.k) : !p.aside) && (!p.exists || p.exists(b)) && !locked(b, p) && p.empty(b));

export const chapterOfPage = (n: number): ChapterId | undefined => CHAPTERS.find((c) => n >= c.pages[0] && n <= c.pages[1])?.id;

/** The chapter to write first, if this place's own chapter hasn't opened yet. */
export function locked(b: Book, p: Place): ChapterId | undefined {
  const ch = chapterOfPage(p.page);
  if (!ch || p.k.startsWith("note.") || chapterOpen(b, ch)) return undefined;
  return CHAPTER_IDS[CHAPTER_IDS.indexOf(ch) - 1];
}

// ---------- where they are

/** The page a saved place or a link means. Books begun before the pages could be written in kept a step: "c2.values". */
export function pageFrom(at: string | null | undefined): number | undefined {
  const p = /^p(\d+)$/.exec(at ?? "");
  if (p) return Number(p[1]) >= FIRST_PAGE && Number(p[1]) <= LAST_PAGE ? Number(p[1]) : undefined;
  const c = /^(c[1-6])\./.exec(at ?? "");
  if (c) return CHAPTERS.find((x) => x.id === c[1])!.pages[0];
  return at === "seal" ? LAST_PAGE : undefined;
}

/** The page their bookmark is in: the last one they've filled in, or the first page of a new book. */
export function markPage(b: Book): number {
  if (b.sealedAt) return LAST_PAGE;
  if (/^p\d/.test(b.at ?? "")) return pageFrom(b.at) ?? FIRST_PAGE;
  // An older book kept the step they were on, so go by what's written.
  return Math.max(FIRST_PAGE, ...PLACES.filter((p) => chapterOfPage(p.page) && !p.aside && !locked(b, p) && (!p.exists || p.exists(b)) && !p.empty(b)).map((p) => p.page));
}

/** The page to carry on from, if they're partway through a part. */
export function carryOn(b: Book): number | undefined {
  const n = markPage(b);
  return b.at && chapterOfPage(n) === CHAPTERS.find((c) => !b.dry[c.id])?.id ? n : undefined;
}

/** Writing on a page puts the bookmark there. Going back to change something doesn't bring it back. */
export function withMark(b: Book, page: number): Book {
  const now = CHAPTERS.find((c) => !b.dry[c.id]);
  return b.sealedAt || !now || chapterOfPage(page) !== now.id || page < markPage(b) || b.at === `p${page}` ? b : { ...b, at: `p${page}` };
}

// ---------- the board

/**
 * The board with a space for each of its six scenes, so one can be filled before another. A tile's look is kept by its place,
 * scenes first and then the two of work, so the work's looks move along with them.
 */
export function laidOut(b: Book): Book {
  const sc = scenes(b);
  if (sc.length >= 6 || (!sc.length && !workTiles(b).length)) return sc.length ? b : { ...b, answers: { ...b.answers, "c5.scenes": Array.from({ length: 6 }, blank) } };
  const looks = list<Tile | null>(b, "c5.tiles");
  const plain = (): Tile => ({ kind: "words", colour: "paper" });
  const next = [...Array.from({ length: 6 }, (_, i) => (i < sc.length ? looks[i] : null) ?? plain()), ...looks.slice(sc.length).map((t) => t ?? plain())];
  return { ...b, answers: { ...b.answers, "c5.scenes": Array.from({ length: 6 }, (_, i) => sc[i] ?? blank()), ...(looks.length ? { "c5.tiles": next } : {}) } };
}
const blank = (): Scene => ({ words: "", full: "", group: "" });

// ---------- how far they've come

const questions = (b: Book, ch: ChapterId) =>
  PLACES.filter((p) => chapterOfPage(p.page) === ch && (!p.aside || p.last) && !ends(p) && !p.later && p.k !== "calendar" && (!p.exists || p.exists(b)));

/** How much of a part is written, 0 to 1. Only finishing it fills it, and then in full, whatever they left blank. */
export function written(b: Book, ch: ChapterId): number {
  if (b.sealedAt || b.dry[ch]) return 1;
  const qs = questions(b, ch);
  return qs.filter((p) => !p.empty(b)).length / (qs.length + 1);
}

/** How long each part's pill is, beside the others. Nearly the same, and a bit longer for a part with more questions (32, 19, 14, 13, 8, 5). */
export const LENGTHS: Record<ChapterId, number> = { c1: 19, c2: 14.5, c3: 14.2, c4: 14, c5: 12, c6: 11.5 };
