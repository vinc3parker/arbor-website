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
  { id: "c3", num: "III", title: "Five years from now", short: "Five years on", mins: 12, pages: [18, 21], part: "Part III · Five years from now" },
  { id: "c4", num: "IV", title: "Working back to this year", short: "Working back", mins: 20, pages: [22, 27], part: "Part IV · Working back" },
  { id: "c5", num: "V", title: "The board", short: "The board", mins: 8, pages: [28, 29], part: "Part V · My board" },
  { id: "c6", num: "VI", title: "Into the year", short: "Into the year", mins: 10, pages: [30, 34], part: "Part VI · Into the year" },
];

export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c])) as Record<ChapterId, Chapter>;

/** Whether people would already say it of them. */
export const NOW = ["Not yet", "Getting there", "Yes, mostly"];
export const FELT = ["Good", "So-so", "Hard"];
/** Whether they already do what it takes, most weeks. */
export const DO_NOW = ["Already", "Sometimes", "Not yet"];
/** Whether they'd be glad to live the Tuesday it all adds up to. */
export const GLAD = ["Yes", "Mostly", "No"];

/** The eight parts of life, as the five-year map on pages 22 and 23 sets them out: four to a page, read down each. Their place in this list is the row they're kept in, so it never changes. */
export const MAP = [
  { id: "purpose", name: "Purpose", tag: "Work", page: 23, q: "In your work, paid or not. By then, I’ve…", ideas: ["started my own…", "been leading…", "finished…", "moved into…"] },
  { id: "health", name: "Health", tag: "Moving", page: 22, q: "In your body and your health. By then, I’ve…", ideas: ["run…", "got strong enough to…", "slept…", "stopped…"] },
  { id: "connections", name: "People", tag: "People", page: 22, q: "With the people in your life. By then, I’ve…", ideas: ["been there for…", "made a home where…", "stayed close to…", "met…"] },
  { id: "wellbeing", name: "Mind", tag: "Little things", page: 22, q: "In your own head. By then, I’ve…", ideas: ["made peace with…", "stopped worrying about…", "kept up…"] },
  { id: "growth", name: "Growth", tag: "Learning", page: 22, q: "Something learned, or got good at. By then, I’ve…", ideas: ["learned to…", "read…", "got good at…"] },
  { id: "finance", name: "Money", tag: "Money", page: 23, q: "With money. By then, I’ve…", ideas: ["paid off…", "saved…", "bought…", "stopped worrying about…"] },
  { id: "adventure", name: "Experiences", tag: "Spare time", page: 23, q: "Places you’ve been and things you’ve done. By then, I’ve…", ideas: ["been to…", "walked…", "seen…", "taken someone to…"] },
  { id: "organisation", name: "Organisation", tag: "Home", page: 23, q: "At home, and in how life runs. By then, I’ve…", ideas: ["moved to…", "sorted…", "got on top of…"] },
] as const;
/** The rows of each page of the map, top to bottom. */
export const mapRows = (page: number): number[] => (page === 22 ? [1, 3, 2, 4] : [0, 5, 6, 7]);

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

export const WEEKDAY = [
  { id: "morning", label: "Morning", q: "How do you wake up? What’s the first good thing in your day?" },
  { id: "daytime", label: "Daytime", q: "What fills the day? What part of it do you enjoy?" },
  { id: "evening", label: "Evening", q: "What do you look forward to once the day’s done?" },
  { id: "night", label: "Night", q: "How do you feel as you go to sleep?" },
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

export const ASKS = ["Check in with me", "Come with me", "Tell me honestly", "Just know about it"];
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
