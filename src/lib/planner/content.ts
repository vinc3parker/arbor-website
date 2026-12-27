import type { ChapterId, CoverId } from "./book.ts";

// The chapters of Arbor Planner (docs/arbor-year.md §5) and the lists and
// questions its pages use. places.ts has every place to write.

export interface Chapter {
  id: ChapterId;
  num: string;
  title: string;
  short: string;
  mins: number;
  /** Book pages this chapter writes. */
  pages: [number, number];
  part: string;
}

export const CHAPTERS: Chapter[] = [
  { id: "c1", num: "I", title: "The year behind you", short: "Your year", mins: 12, pages: [3, 10], part: "Part I · The year behind me" },
  { id: "c2", num: "II", title: "Who you are now", short: "Who you are", mins: 17, pages: [11, 17], part: "Part II · Who I am now" },
  { id: "c3", num: "III", title: "What you want from life", short: "What you want", mins: 8, pages: [18, 19], part: "Part III · What I want from life" },
  { id: "c4", num: "IV", title: "Five years from now", short: "Five years on", mins: 14, pages: [20, 22], part: "Part IV · Five years from now" },
  { id: "c5", num: "V", title: "My board", short: "My board", mins: 12, pages: [23, 25], part: "Part V · My board" },
  { id: "c6", num: "VI", title: "This year", short: "This year", mins: 15, pages: [26, 31], part: "Part VI · This year" },
  { id: "c7", num: "VII", title: "Working back", short: "Working back", mins: 15, pages: [32, 35], part: "Part VII · Working back" },
];

export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c])) as Record<ChapterId, Chapter>;

/** Whether people would already say it of them. */
export const NOW = ["Not yet", "Getting there", "Yes, mostly"];
export const FELT = ["Good", "So-so", "Hard"];
/** Whether they already do what it takes, most weeks. */
export const DO_NOW = ["Already", "Sometimes", "Not yet"];
/** Whether they'd be glad to live the Tuesday it all adds up to. */

/** The eight parts of life, as the map on pages 18 and 19 sets them out: four to a page, read down each. Nothing on it has a date. */
export const MAP = [
  { id: "purpose", name: "Purpose", tag: "Work", page: 19, q: "In your work, paid or not, what do you hope for?", ph: "Build…" },
  { id: "health", name: "Health", tag: "Moving", page: 18, q: "For your body and your health, what do you hope for?", ph: "Running…" },
  { id: "connections", name: "People", tag: "People", page: 18, q: "With the people in your life, what do you hope for?", ph: "Stay close to…" },
  { id: "wellbeing", name: "Mind", tag: "Little things", page: 18, q: "For your own head, what do you hope for?", ph: "Time for…" },
  { id: "growth", name: "Growth", tag: "Learning", page: 18, q: "In what you learn and make, what do you hope for?", ph: "Learn to…" },
  { id: "finance", name: "Money", tag: "Money", page: 19, q: "With money, what do you hope for?", ph: "Never worry about…" },
  { id: "adventure", name: "Experiences", tag: "Spare time", page: 19, q: "Things to see and do: what do you hope for?", ph: "See…" },
  { id: "organisation", name: "Organisation", tag: "Home", page: 19, q: "For your home and how your days run, what do you hope for?", ph: "A home where…" },
] as const;
/** Which parts of life are on each page of the map, top to bottom. */
export const mapRows = (page: number): number[] => (page === 18 ? [1, 3, 2, 4] : [0, 5, 6, 7]);

export const AREAS5 = [
  { id: "spare", label: "Spare time" },
  { id: "moving", label: "Moving" },
  { id: "learning", label: "Learning" },
  { id: "money", label: "Money" },
  { id: "home", label: "Home" },
];

export const LIVING_Q: Record<string, [string, string, string, string]> = {
  spare: ["What did you do with your spare time this year?", "What do you wish you’d done more of?", "e.g. mostly TV, the odd gig", "e.g. seeing friends"],
  moving: ["Did you do anything to stay active?", "How did your body feel, most of the year?", "e.g. walking to work", "e.g. tired, strong, stiff"],
  learning: ["Did you learn anything new, or get better at something?", "Anything you wanted to learn but didn’t?", "e.g. cooking, a course, a skill at work", "e.g. an instrument"],
  money: ["How did money feel this year?", "What helped, or what got in the way?", "e.g. tight, fine, comfortable", "e.g. a pay rise, a big bill"],
  home: ["How did home and life admin feel: on top of it, or behind?", "What made it easier, or harder?", "e.g. mostly on top of it", "e.g. a Sunday routine"],
};

export const REST_Q: Record<string, [string, string, string, string]> = {
  spare: ["What do you do with your free time in 2031?", "How much of it is there, and how does it feel?", "e.g. a book on the go, friends over", "e.g. enough, and protected"],
  moving: ["How do you look after your body?", "How does it feel, day to day?", "e.g. running, swimming, walking", "e.g. strong, rested"],
  learning: ["What are you learning, or what have you got good at?", "What does it open up for you?", "e.g. a language, a craft", "e.g. a trip, a new role"],
  money: ["How does money feel?", "What does it let you do, or stop worrying about?", "e.g. steady, with a buffer", "e.g. say yes to a trip"],
  home: ["How does home run?", "What’s it like to walk in the door?", "e.g. admin done weekly", "e.g. calm, lived-in"],
};

export const LITTLE_PARTS: [string, string, string, string, string][] = [
  ["Mornings", "What made a good morning this year?", "What made one go wrong?", "e.g. a run before anyone was up", "e.g. snoozing, then rushing"],
  ["Work", "Which bits of work did you look forward to?", "Which bits did you dread?", "e.g. whiteboard sessions with the team", "e.g. the Monday status call"],
  ["People", "Who did you leave feeling lighter?", "Which plans did you secretly dread?", "e.g. walks with Joe", "e.g. Friday drinks I didn’t want"],
  ["Home", "What made home feel good?", "What made it feel hard?", "e.g. a clear kitchen on Sunday night", "e.g. the pile of post"],
  ["Evenings", "What made a good evening?", "What wasted one?", "e.g. phone in another room", "e.g. one more episode"],
  ["Weekends", "What made a weekend feel full?", "What made one feel wasted?", "e.g. nowhere to be on Sunday", "e.g. driving up and down the M1"],
];

/** As they're set out on page 11: each row is one kind of thing, and fills the width of the page. */
export const VALUE_ROWS = [
  ["Family", "Friendship", "Being there", "Kindness"],
  ["Freedom", "Adventure", "Courage", "Fun"],
  ["Health", "Calm", "Home", "Security", "Faith"],
  ["Growth", "Learning", "Craft", "Ambition"],
  ["Fairness", "Honesty", "Community", "Nature"],
  ["Creativity", "Independence", "Making a difference"],
];
export const VALUES = VALUE_ROWS.flat();

/**
 * The life in five years, a part at a time (pages 20 and 21). Each starts from what they hope for on the map: which parts of
 * it, and how many of those hopes they can say have happened.
 */
export const THEN = [
  { id: "purpose", name: "Purpose", from: ["purpose"], most: 2 },
  { id: "people", name: "People", from: ["connections"], most: 2 },
  { id: "body", name: "Body", from: ["health", "wellbeing"], most: 2 },
  { id: "list", name: "Bucket list", from: ["adventure", "growth", "finance", "organisation"], most: 3 },
] as const;
export type ThenId = (typeof THEN)[number]["id"];

/** What's asked about them, and on the button that goes to it. The second about each is closer in, and the day is built from both. */
export const SCENE = [
  { id: "purpose", label: "What I get up to do each day, and who it’s for", next: "my purpose" },
  { id: "hour", label: "The best hour of it this week", next: "the best hour" },
  { id: "people", label: "How things are with the people I love", next: "my people" },
  { id: "last", label: "The last thing we did together", next: "the last time" },
  { id: "body", label: "How I look after it", next: "my body" },
] as const;
export type SceneId = (typeof SCENE)[number]["id"];

/** Offered for the four things they value most in a good life (page 23), after what they ringed in Part II: things you could take a photo of. */
export const GOOD_LIFE = [
  "Family", "Friends", "Love", "Being a parent", "Community", "Animals",
  "Health", "Being strong", "A big challenge", "Good food", "Rest", "A clear head", "Calm",
  "Home", "Slow mornings", "Time to myself", "Money sorted",
  "Work I care about", "My own business", "Learning", "Making things", "Making a difference",
  "Freedom", "Adventure", "Travel", "Being outdoors", "The sea", "Music", "Fun",
];
/** On page 23's empty lines, so they see what's meant: something they might value, and what it could look like. The last two stand in for any they've chosen. */
export const FOUR_LIKE = [
  ["Family", "everyone round one table"],
  ["Work I care about", "making something people use"],
  ["Health", "a run before the day starts"],
  ["Adventure", "somewhere new every year"],
  ["Home", "a door friends knock on"],
  ["Calm", "a slow coffee, phone in a drawer"],
  ["Friends", "the same people, twenty years on"],
  ["Being outdoors", "mud on my boots most weekends"],
] as const;

export const WEEKDAY = [
  { id: "morning", label: "Morning", q: "You wake up. Where are you, and what happens first?" },
  { id: "daytime", label: "Daytime", q: "It’s eleven o’clock. What are you in the middle of?" },
  { id: "evening", label: "Evening", q: "It’s seven. Who’s there, and what’s going on?" },
  { id: "night", label: "Night", q: "The light’s off. What are you glad about?" },
];

export const WORK_Q = {
  heading: { short: "Where it’s heading", q: "How do you feel about where your work is heading?", options: ["I love it", "It’s fine", "Not really", "I’m not sure I have a path"] },
  where: { short: "Where I am", q: "In 2031, where are you?", options: ["Same company", "A different company", "Working for myself", "A different career", "Not working: caring, studying or retired"] },
  /** Question 3 and 4 depend on the answer to "where". */
  byWhere: [
    { short: "What’s changed", q: "What’s changed by then? Pick any.", options: ["Same role, done well", "Promoted", "A different department", "Leading people", "Fewer hours", "Closer to home, or remote"] },
    { short: "The new place", q: "What’s the new place like? Pick any.", options: ["A step up", "The same kind of role", "A different field", "Leading people", "Fewer hours", "Closer to home, or remote"] },
    { short: "Working for myself", q: "What does working for yourself look like? Pick any.", options: ["Just me", "A small team", "Alongside a job, for now", "Full-time on it", "From home", "A steady living from it"] },
    { short: "The new career", q: "Where are you with the new career? Pick any.", options: ["Retrained, or still studying", "Starting out again", "Settled in it", "Part-time while I switch", "Doing it for myself"] },
    { short: "My days", q: "What fills your days instead? Pick any.", options: ["Caring for someone", "Studying", "Retired", "Raising a family", "Volunteering", "Taking a break"] },
  ],
  matters: { short: "What matters most", q: "What matters most about work by then? Up to two.", options: ["Earning more", "More free time", "Work I care about", "Learning and growing", "Security", "Being recognised", "Flexibility"] },
  mattersNotWorking: { short: "What matters most", q: "What matters most about how you spend your days? Up to two.", options: ["Time with people", "Feeling useful", "Money being okay", "Learning", "Rest", "Freedom", "Some structure"] },
};

/** This year's three, each a picture of one year (covers.ts draws them). */
export const COVERS = [
  { id: "rings", name: "Rings", desc: "A tree’s year, a ring for each month" },
  { id: "daylight", name: "Daylight", desc: "A sunrise, with a ray for every week" },
  { id: "leaves", name: "Leaves", desc: "One stem, a leaf for each month" },
] as const;

export const COVER_NAMES: Record<CoverId, string> = {
  rings: "Rings", daylight: "Daylight", leaves: "Leaves",
  contour: "Contour", tide: "Tide", marmalade: "Marmalade", meadow: "Meadow", kiln: "Kiln", weave: "Weave",
};

export const ASKS = ["Check in with me", "Come with me", "Tell me honestly"];
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
