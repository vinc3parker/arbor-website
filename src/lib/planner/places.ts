import { CHAPTER_IDS, canSeal, chapterOpen, current, type Book, type ChapterId } from "./book.ts";
import { AREAS5, CHAPTERS, LITTLE_PARTS, MAP, SCENE, WEEKDAY, mapRows, type SceneId } from "./content.ts";
import { four, pieces } from "./board.ts";
import { cameBefore, MONTH_NAMES, goals, held, knownBefore, leaving, listedBefore, livedBefore, markOf, months, startsAt, stopPath, stops, values, type Stop } from "./derive.ts";

// Every place to write in the book, in the order they come (docs/arbor-year.md §3). The pages draw them (book/Pages.tsx),
// and tapping one brings a slip with what it needs (Fill.tsx).

export const FIRST_PAGE = 3;
export const LAST_PAGE = 37;

export interface Place {
  /** What it's called: "month.3". */
  k: string;
  page: number;
  /** For the button that goes to it: "Next: April". */
  label: string;
  /** What they've called it, where that's theirs to say. */
  name?: (b: Book) => string;
  empty: (b: Book) => boolean;
  /** Not on the way through: written when a part is finished, or whenever they like. */
  aside?: boolean;
  exists?: (b: Book) => boolean;
  /** Someone else has the answer. They pass it on the way through, but nothing waits for it. */
  later?: boolean;
  /** They can't go on without it: something to choose, or a line that shows whether what they chose is the right size. */
  must?: "choose" | "write";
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

/** A stop on one of the paths across pages 32 and 33. */
const onPath = (i: number, s: Stop, page: number, label: string, here: (b: Book) => boolean = () => true): Place =>
  ({ k: `${s}.${i}`, page, label, exists: (b) => forGoal(i)(b) && stops(b, i).includes(s) && here(b), empty: none(stopPath(i, s)) });

const scene = (page: number, ...ids: SceneId[]): Place[] => ids.map((id) => ({ k: `scene.${id}`, page, label: SCENE.find((s) => s.id === id)!.next, empty: none(`c4.scene.${id}`) }));

const now = (b: Book) => !listedBefore(b);
const since = (b: Book) => !cameBefore(b);

/** What they're leaving is one thing, so there's room under it for how they'll help themselves. */
const oneGoes = (b: Book) => !!leaving(b)[0]?.t && !leaving(b)[1]?.t;

/** Three months to a page. */
export const monthPage = (i: number): number => 26 + Math.floor(i / 3);
/** One slip that's on whichever month they're looking at. */
const asked = (p: Place): Place => (p.k.startsWith("born.") ? PLACES.find((x) => x.k === "born")! : p.k.startsWith("held.") ? PLACES.find((x) => x.k === "held.0")! : p);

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
  { k: "self.notice", page: 13, label: "what I notice", empty: none("c2.self.notice", "c2.tend.when", "c2.tend.do") },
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

  // Part III is the map of their life: a branch for each part of it, down the left page and then the right. Any of them can stay empty.
  ...[18, 19].flatMap((page) => mapRows(page).map((i): Place => ({ k: `life.${i}`, page, label: MAP[i].name.toLowerCase(), empty: none(`c3.life.${MAP[i].id}`) }))),
  finish("c3", 19),

  // Part IV pictures it: how old they'll all be, the life it is by then, one ordinary day in it, and a letter back from there.
  // Each part of that life, from what they do to one hour of it, and then a day made from all of them.
  ...scene(20, "purpose", "hour"),
  { k: "date", page: 20, label: "how old we’ll all be", empty: none("c4.date.myAge", "c4.date.people") },
  ...scene(20, "people", "last"),
  { k: "later", page: 20, label: "what not to leave", empty: none("c4.later") },
  ...scene(21, "body"),
  { k: "list", page: 21, label: "my bucket list", empty: none("c4.got.list") },
  ...WEEKDAY.map((w, i): Place => ({ k: `weekday.${w.id}`, page: 21, label: i ? w.label.toLowerCase() : "my perfect day", empty: none(`c4.weekday.${w.id}.text`) })),
  // Only a press, and there's nothing to press until some of the day is written.
  { k: "start", page: 21, label: "what could start", empty: (b) => none("c4.start")(b) && WEEKDAY.slice(0, 3).some((w) => !none(`c4.weekday.${w.id}.text`)(b)) },
  { k: "letter", page: 22, label: "the letter", empty: none("c4.letter.body") },
  { k: "letter.worry", page: 22, label: "no need to worry", empty: none("c4.letter.worry") },
  { k: "letter.advice", page: 22, label: "my advice", empty: none("c4.letter.advice") },
  // The line that sums the part up is the last thing in it, under the letter.
  { k: "sentence", page: 22, label: "in five years", empty: none("c4.sentence"), aside: true, last: true },
  finish("c4", 22),

  // Part V: their few words, and then the board, which has no places of its own. It's a canvas, written on by hand.
  { k: "four", page: 23, label: "a good life", empty: none("c5.four") },
  ...upTo(4, (g): Place => ({ k: `find.${g}`, page: g < 2 ? 24 : 25, label: `the ${nth[g]}`, name: (b) => four(b)[g], exists: (b) => !!four(b)[g], empty: (b) => !pieces(b).some((p) => p.g === g) })),
  finish("c5", 25),

  // Part VI is the year itself: whose birthdays are in it, what else is fixed, and then three from the map. Both slips can move
  // from month to month, and are on the month's own page, but on the way through each is only asked once.
  { k: "born", page: 26, label: "birthdays", empty: (b) => !held(b).some((d) => markOf(d) === "cake") },
  ...MONTH_NAMES.map((_, i): Place => ({ k: `born.${i}`, page: monthPage(i), label: "birthdays", aside: true, empty: () => false })),
  ...MONTH_NAMES.map((m, i): Place => ({ k: `held.${i}`, page: monthPage(i), label: i ? m : "other dates", aside: i > 0, empty: (b) => !held(b).some((d) => markOf(d) !== "cake") })),
  // Each of the three is chosen, made the size of a year, and given its reason and its month, before the next one is. A place
  // to choose is only on the way through while it's free. Two is enough, so nothing waits for a third.
  ...[0, 1, 2].flatMap((i): Place[] => [
    { k: i ? `pick.${i}` : "three", page: 30, label: i ? `the ${nth[i]}` : "choose my three", must: "choose", exists: i ? (b) => goals(b).length === i : undefined, later: i === 2, empty: (b) => goals(b).length <= i },
    { k: `dec.${i}`, page: 30, label: i ? `the ${nth[i]}` : "by December", must: "write", exists: (b) => i < goals(b).length, empty: none(stopPath(i, "dec")) },
    { k: `mine.${i}`, page: 30, label: "what I’ve already got", exists: (b) => i < goals(b).length, empty: cells("c6.plan", i, "why", "start") },
  ]),
  { k: "leave.0", page: 31, label: "the habit I’m leaving", empty: (b) => !leaving(b)[0]?.t },
  // It was two at most until the evening of 26 December. A second one is kept where there is one.
  { k: "leave.1", page: 31, label: "one more", exists: (b) => !!leaving(b)[1]?.t, empty: () => false },
  // How they'll help themselves do something else. Nothing waits for it, and how it went can only be written once it's happened.
  { k: "begin", page: 31, label: "how I’ll help myself", exists: oneGoes, empty: none("c6.first.day", "c6.first.what"), later: true },
  { k: "went", page: 31, label: "how it went", exists: oneGoes, empty: none("c6.first.how"), aside: true },
  finish("c6", 31),

  // Part VII works back: each of the three from the December they've written to its first step, then the week they come down to, then the hard days.
  ...[0, 1, 2].flatMap((i) => [
    { ...onPath(i, "dec", 33, "by December"), aside: true },
    onPath(i, "s1", 33, i ? `the ${nth[i]}` : "back from December"),
    onPath(i, "s0", 32, "March"),
    // It's under the month it starts in, so it can be on either page.
    onPath(i, "first", 32, "the first step", (b) => startsAt(b, i) < 2),
    { ...onPath(i, "first", 33, "the first step", (b) => startsAt(b, i) === 2), name: (b: Book) => (stops(b, i)[1] !== "first" ? "" : i ? `the ${nth[i]}` : "back from December") },
  ]),
  ...upTo(3, (i) => ({ k: `week.${i}`, page: 34, label: i ? `the ${nth[i]}` : "my week", exists: forGoal(i), empty: cells("c7.plan", i, "week", "days") })),
  { k: "tues", page: 34, label: "that Tuesday", empty: none("c7.tues", "c7.tuesDays") },
  { k: "sign", page: 35, label: "a bad week", empty: none("c7.sign") },
  { k: "least", page: 35, label: "the small version", empty: none(...[0, 1, 2].map((i) => `c7.plan.${i}.least`)) },
  { k: "who", page: 35, label: "who I’ll tell", empty: none("c7.corner.name", "c7.corner.asks") },
  { k: "said", page: 35, label: "what I know", empty: none("c7.said") },
  finish("c7", 35),
  { k: "note.30", page: 36, label: "notes", aside: true, empty: none("notes.30") },
  { k: "seal", page: LAST_PAGE, label: "seal the book", empty: (b) => canSeal(b) },
];

/** A place that can be on either of two pages is on the one it's on in this book. */
export function placeAt(k: string | undefined, pages: number[], b?: Book): Place | undefined {
  const all = PLACES.filter((p) => p.k === k && pages.includes(p.page));
  return (b && all.find((p) => !p.exists || p.exists(b))) ?? all[0];
}

/** The line that heads this part, if it's the one thing left to write before finishing. */
export function headLeft(b: Book, ch: ChapterId): Place | undefined {
  return b.dry[ch] ? undefined : PLACES.find((p) => p.last && chapterOfPage(p.page) === ch && p.empty(b));
}

/** The last page of a part with something to write. Part II has its constellation after that. */
export const lastToWrite = (ch: ChapterId): number => Math.max(...PLACES.filter((p) => chapterOfPage(p.page) === ch && !p.aside && !p.k.startsWith("finish.")).map((p) => p.page));

const ends = (p?: Place) => (p?.k.startsWith("finish.") ? (p.k.slice(7) as ChapterId) : undefined);

/** The next place on the way through the book. A part ends back at the line that heads it, and that's where it's finished. */
export function placeAfter(b: Book, from: Place): Place | undefined {
  const p = asked(from);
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
  const c = /^(c[1-7])\./.exec(at ?? "");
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

// ---------- how far they've come

const questions = (b: Book, ch: ChapterId) =>
  PLACES.filter((p) => chapterOfPage(p.page) === ch && (!p.aside || p.last) && !ends(p) && !p.later && (!p.exists || p.exists(b)));

/** How much of a part is written, 0 to 1. Only finishing it fills it, and then in full, whatever they left blank. */
export function written(b: Book, ch: ChapterId): number {
  if (b.sealedAt || b.dry[ch]) return 1;
  const qs = questions(b, ch);
  return qs.filter((p) => !p.empty(b)).length / (qs.length + 1);
}

/** How long each part's pill is, beside the others. Nearly the same, and a bit longer for a part with more questions. */
export const LENGTHS: Record<ChapterId, number> = { c1: 19, c2: 14.5, c3: 12, c4: 14.1, c5: 11, c6: 13, c7: 13.9 };
