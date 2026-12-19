import type { ChapterId } from "./book.ts";

// Every chapter and step of Arbor Planner (docs/arbor-year.md §5), in Arbor's
// words. Steps are data: most render with the shared blocks below, and a few
// with their own screen (`custom`). Answer keys are stable: don't rename them.

export type Block =
  | { t: "field"; key: string; label: string; lines?: number; ph?: string; sub?: string }
  | { t: "rows"; key: string; n: number; label?: string; numbered?: boolean; cols: { k: string; label: string; ph?: string; lines?: number }[] }
  | { t: "chips"; key: string; label: string; options: string[] | OptionSource; multi?: boolean; max?: number }
  | { t: "note"; text: string }
  | { t: "quote"; label: string; from: QuoteSource }
  | { t: "ring" };

/** Options that come from what they've already written. */
export type OptionSource = "twoYears" | "comeTo" | "values";
export type QuoteSource = "proud" | "sentence" | "thisYear" | "letterNearly" | "leaving" | "three";

export type TabSource = { fixed: { id: string; label: string; q?: string; q2?: string; ph?: string; ph2?: string }[] } | "values" | "goals";

export type Custom =
  | "months" | "remember" | "whys"
  | "values" | "work"
  | "three" | "keepLeave" | "honest"
  | "scenes" | "tiles" | "workTiles" | "backs" | "board"
  | "corner" | "dates" | "across" | "further";

export interface Step {
  id: string;
  ch: ChapterId;
  /** In the rail. */
  title: string;
  /** What Arbor says at the top. */
  arbor?: string;
  why?: string;
  hint?: string;
  /** The button to the next step. */
  next: string;
  /** The book page this step writes (for the laptop's book column). */
  page: number;
  /** Shown indented in the rail: part of the step above. */
  sub?: boolean;
  intro?: { lead?: string; leave: string[] };
  blocks?: Block[];
  tabs?: { source: TabSource; base: string; blocks: Block[] };
  custom?: Custom;
}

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
  { id: "c2", num: "II", title: "Who you are now", short: "Who you are", mins: 10, pages: [11, 13], part: "Part II · Who I am now" },
  { id: "c3", num: "III", title: "Five years from now", short: "Five years on", mins: 17, pages: [14, 18], part: "Part III · Five years from now" },
  { id: "c4", num: "IV", title: "Working back to this year", short: "Working back", mins: 14, pages: [19, 22], part: "Part IV · This year" },
  { id: "c5", num: "V", title: "The board", short: "The board", mins: 8, pages: [23, 24], part: "Part V · My board" },
  { id: "c6", num: "VI", title: "Into the year", short: "Into the year", mins: 10, pages: [25, 30], part: "Part VI · Into the year" },
];

export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c])) as Record<ChapterId, Chapter>;

export const FELT = ["Good", "So-so", "Hard"];

export const AREAS5 = [
  { id: "spare", label: "Spare time" },
  { id: "moving", label: "Moving" },
  { id: "learning", label: "Learning" },
  { id: "money", label: "Money" },
  { id: "home", label: "Home" },
];

const LIVING_Q: Record<string, [string, string, string, string]> = {
  spare: ["What did you do with your spare time this year?", "What do you wish you’d done more of?", "e.g. mostly TV, the odd gig", "e.g. seeing friends"],
  moving: ["Did you do anything to stay active?", "How did your body feel, most of the year?", "e.g. walking to work", "e.g. tired, strong, stiff"],
  learning: ["Did you learn anything new, or get better at something?", "Anything you wanted to learn but didn’t?", "e.g. cooking, a course, a skill at work", "e.g. an instrument"],
  money: ["How did money feel this year?", "What helped, or what got in the way?", "e.g. tight, fine, comfortable", "e.g. a pay rise, a big bill"],
  home: ["How did home and life admin feel: on top of it, or behind?", "What made it easier, or harder?", "e.g. mostly on top of it", "e.g. a Sunday routine"],
};

const REST_Q: Record<string, [string, string, string, string]> = {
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

export const VALUES = ["Family", "Friendship", "Being there", "Kindness", "Courage", "Freedom", "Adventure", "Fun", "Health", "Calm", "Growth", "Learning", "Craft", "Ambition", "Security", "Home", "Fairness", "Community", "Honesty", "Faith", "Creativity", "Independence", "Nature", "Making a difference"];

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

export const COVERS = [
  { id: "contour", name: "Contour", desc: "Map lines on sage" },
  { id: "tide", name: "Tide", desc: "Waves on deep blue" },
  { id: "marmalade", name: "Marmalade", desc: "Spots on orange" },
  { id: "meadow", name: "Meadow", desc: "Wildflowers on cream" },
  { id: "kiln", name: "Kiln", desc: "Stripes on terracotta" },
  { id: "weave", name: "Weave", desc: "Woven slate" },
] as const;

export const ASKS = ["Check in with me", "Come with me", "Tell me honestly", "Just know about it"];
export const LIFE_APPS_NOTE = "Kept with your book on this device. Nothing is sent: if you save your book to an Arbor account later, these become your updates.";
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const STEPS: Step[] = [
  // ---------------------------------------------------------------- Chapter I
  {
    id: "c1.start", ch: "c1", title: "Before you start", page: 3, next: "Begin",
    intro: { lead: "Get comfortable. Something warm to drink.", leave: ["Your writing stays on this device", "The ink stays wet until you finish", "One step asks about the hard part"] },
    why: "Looking back in real detail, then with the kindness you’d show a friend, makes it easier to move forward.",
  },
  { id: "c1.months", ch: "c1", title: "Month by month", page: 4, next: "Next: what you’ll remember", custom: "months",
    arbor: "Open your calendar or camera roll. What happened in each month? A few lines each. We never read either." },
  { id: "c1.remember", ch: "c1", title: "What you’ll remember", page: 6, next: "Next: why they mattered", custom: "remember",
    arbor: "Here’s your year. In ten years, which of these will you still remember? Choose up to three." },
  { id: "c1.whys", ch: "c1", title: "Why they mattered", page: 6, sub: true, next: "Next: who mattered", custom: "whys",
    arbor: "You’ve said what happened. Now, for each one: why did it matter?" },
  { id: "c1.people", ch: "c1", title: "Who mattered", page: 6, next: "Next: what you’re proud of",
    arbor: "Who shaped your year? The ones who made it better, and the ones who made it harder. A line each.",
    blocks: [{ t: "rows", key: "c1.people", n: 5, label: "Who mattered", cols: [{ k: "name", label: "Name", ph: "Name" }, { k: "line", label: "Why", ph: "A line on why" }] },
      { t: "note", text: "Room for five on your page. If it’s full, that says something too." }],
    why: "The people around us shape a year more than the plans do. You’ll see these names again in Chapter II." },
  { id: "c1.proud", ch: "c1", title: "What you’re proud of", page: 7, next: "Next: the little things",
    arbor: "What are you proud of from 2026? Big or small. Something you did, not something that happened to you.",
    blocks: [{ t: "rows", key: "c1.proud", n: 3, numbered: true, label: "What I’m proud of", cols: [{ k: "did", label: "I’m proud that I…", ph: "something you did", lines: 2 }, { k: "took", label: "What it took", ph: "e.g. patience, nerve, asking for help", lines: 2 }] },
      { t: "field", key: "c1.proudSays", label: "What that says about me", ph: "one line" }],
    hint: "Stuck? Look back through your months. What did you keep doing when it would have been easier to stop?",
    why: "So far this chapter has been what happened to you. This is what you did, and what you can draw on. You’ll see it again in Chapter II." },
  { id: "c1.little", ch: "c1", title: "The little things", page: 8, next: "Next: how you’ve been living",
    arbor: "The little things. Pick a part of an ordinary day and think of this year’s.",
    tabs: { source: { fixed: LITTLE_PARTS.map(([label, q, q2, ph, ph2]) => ({ id: label, label, q, q2, ph, ph2 })) }, base: "c1.little",
      blocks: [{ t: "field", key: "better", label: "@q", ph: "@ph", lines: 2, sub: "Made a day better" }, { t: "field", key: "worse", label: "@q2", ph: "@ph2", lines: 2, sub: "Wore me down" }] },
    why: "Little things repeat, every week. That’s what makes them worth noticing." },
  { id: "c1.living", ch: "c1", title: "How you’ve been living", page: 9, next: "Next: the hard part",
    arbor: "A quick look at the rest of your life this year: free time, moving, learning, money, home. Nothing to judge, just what’s true.",
    tabs: { source: { fixed: AREAS5.map((a) => ({ id: a.id, label: a.label, q: LIVING_Q[a.id][0], q2: LIVING_Q[a.id][1], ph: LIVING_Q[a.id][2], ph2: LIVING_Q[a.id][3] })) }, base: "c1.living",
      blocks: [{ t: "field", key: "a1", label: "@q", ph: "@ph", lines: 2 }, { t: "field", key: "a2", label: "@q2", ph: "@ph2", lines: 2 }, { t: "chips", key: "felt", label: "Mostly, it felt", options: FELT }] },
    why: "Free time, sleep, moving and money shape how a year feels as much as the big moments. Seeing them plainly shows what’s worth changing." },
  { id: "c1.hard", ch: "c1", title: "The hard part", page: 8, next: "Next: what 2026 taught you",
    arbor: "What was hard this year? Write it plainly, as if you were telling someone you trust.",
    blocks: [{ t: "field", key: "c1.hard.what", label: "What happened", lines: 3 }, { t: "field", key: "c1.hard.helped", label: "What helped", lines: 2 },
      { t: "field", key: "c1.hard.differently", label: "What I’d do differently", ph: "Next time I would…", lines: 2 },
      { t: "field", key: "c1.hard.friend", label: "If a friend had had this year, what would you tell them?", ph: "I’d tell them…", lines: 2 },
      { t: "note", text: "Keep it brief if you need to. If this stirs things up, Samaritans are free on 116 123, any time." }],
    why: "Writing about difficulty concretely, then with the kindness you’d show a friend, helps it settle." },
  { id: "c1.taught", ch: "c1", title: "What 2026 taught you", page: 10, next: "Next: name the year",
    arbor: "What did 2026 teach you? One or two things you know now that you didn’t in January.",
    blocks: [{ t: "field", key: "c1.taught.1", label: "i.", ph: "I learned that…", lines: 2 }, { t: "field", key: "c1.taught.2", label: "ii.", ph: "I learned that…", lines: 2 }],
    hint: "Not sure? Look at your three choices, the hard part and what wore you down. What do they have in common?",
    why: "A lesson is a year you can carry. A memory is one you just keep." },
  { id: "c1.name", ch: "c1", title: "Name the year", page: 3, next: "Finish Chapter I",
    arbor: "Last one. If 2026 were a chapter in your life, what would it be called?",
    blocks: [{ t: "ring" }, { t: "field", key: "c1.name.title", label: "The year I…", ph: "e.g. learned to say no" }, { t: "field", key: "c1.name.sentence", label: "2026, in one sentence", lines: 3 }],
    why: "The ring is your year as you wrote it: amber for the three you’ll remember. A title gives the year a shape you can carry into the next." },

  // ---------------------------------------------------------------- Chapter II
  { id: "c2.start", ch: "c2", title: "Start", page: 11, next: "Begin",
    intro: { leave: ["Your values, tested", "What people come to you for", "Who you want to be known as"] },
    why: "Plans built on what you actually value are the ones people keep going with when it gets hard." },
  { id: "c2.values", ch: "c2", title: "What your year says you care about", page: 11, next: "Next: when you lived them", custom: "values",
    arbor: "Your year says a lot about what you care about. Which of these does it back up? Choose three to five, most important first.",
    why: "Values you choose for yourself, rather than ones you feel you should have, are the ones people keep working towards." },
  { id: "c2.lived", ch: "c2", title: "When you lived it, and when you didn’t", page: 12, next: "Next: what people come to you for",
    arbor: "Values are easy to claim. For each one, when did you live it this year, and when didn’t you?",
    tabs: { source: "values", base: "c2.lived", blocks: [{ t: "field", key: "yes", label: "I lived it when…", lines: 2 }, { t: "field", key: "no", label: "I didn’t when…", lines: 2 }] },
    why: "The gap between what we value and what we do is where change starts. No one lives all of theirs all year." },
  { id: "c2.comeTo", ch: "c2", title: "What people come to you for", page: 13, next: "Next: what you want to be known for",
    arbor: "Forget “strengths”. What do people actually come to you for?",
    blocks: [{ t: "field", key: "c2.comeTo.message", label: "People message me when…" }, { t: "field", key: "c2.comeTo.friends", label: "Friends ask me to help with…" },
      { t: "field", key: "c2.comeTo.work", label: "At work, I’m the one for…" }, { t: "field", key: "c2.comeTo.easy", label: "Something that comes easily to me, that others find hard", ph: "Staying calm when…" },
      { t: "quote", label: "From Chapter I, you’re proud that you", from: "proud" }],
    hint: "Not sure? Ask someone who knows you: “What do you come to me for?” Send it from your own phone; Arbor sends nothing." },
  { id: "c2.known", ch: "c2", title: "What you want to be known for", page: 13, next: "Next: right now, I am…",
    arbor: "Looking ahead a little: what do you want to be known for?",
    blocks: [{ t: "field", key: "c2.known.close", label: "By the people close to me", lines: 2 }, { t: "chips", key: "c2.known.closeNow", label: "Is that what they’d say now?", options: ["Not yet", "Getting there", "Yes, mostly"] },
      { t: "field", key: "c2.known.work", label: "In my work", lines: 2 }, { t: "chips", key: "c2.known.workNow", label: "Is that what they’d say now?", options: ["Not yet", "Getting there", "Yes, mostly"] }],
    why: "Naming how you want to be seen, then checking it honestly, shows you the next step." },
  { id: "c2.portrait", ch: "c2", title: "Right now, I am…", page: 11, next: "Finish Chapter II",
    arbor: "A short portrait, in your words. It opens Part II of your book.",
    blocks: [{ t: "field", key: "c2.portrait", label: "Right now, I am", lines: 4 }, { t: "note", text: "Three or four lines. The page is the limit. When you finish, the ink dries on pages 11 to 13." }] },

  // ---------------------------------------------------------------- Chapter III
  { id: "c3.start", ch: "c3", title: "Start", page: 14, next: "Begin",
    intro: { leave: ["An ordinary day in 2031", "A letter from you, five years on", "One sentence to aim for"] },
    why: "Picturing a specific, realistic future lifts hope and makes it easier to choose for later. Straight after, we look at what could get in the way." },
  { id: "c3.date", ch: "c3", title: "Set the date", page: 15, next: "Next: an ordinary weekday",
    arbor: "It’s December 2031, five years on. Start with the facts.",
    blocks: [{ t: "field", key: "c3.date.myAge", label: "How old are you now?", ph: "e.g. 34" },
      { t: "rows", key: "c3.date.people", n: 4, label: "The people closest to you, and their ages now", cols: [{ k: "name", label: "Name", ph: "Name" }, { k: "age", label: "Age now", ph: "Age" }] },
      { t: "note", text: "Your book adds five years to each, so page 15 shows everyone as they’ll be in December 2031." }],
    why: "Real dates and ages make the picture specific, and specific pictures of the future make it easier to choose for later." },
  { id: "c3.weekday", ch: "c3", title: "An ordinary weekday", page: 15, next: "Next: your work",
    arbor: "Picture a normal Tuesday in 2031 that you’d be glad to wake up to. Not a holiday, not a perfect day: an ordinary one that feels good.",
    tabs: { source: { fixed: WEEKDAY }, base: "c3.weekday", blocks: [{ t: "field", key: "text", label: "@q", lines: 5 }] },
    hint: "Think about how it feels, not just what you do. These scenes become your board in Chapter V." },
  { id: "c3.work", ch: "c3", title: "Your work, and what it gives", page: 16, next: "Next: the rest of your life", custom: "work",
    arbor: "Work, paid or not: whatever fills your weekdays in 2031. A few quick questions first, then a few lines in your own words." },
  { id: "c3.rest", ch: "c3", title: "The rest of your life", page: 17, next: "Next: who you’ve become",
    arbor: "Beyond work: how does the rest of your life look in 2031? Your answers from this year sit alongside, so you can see the gap.",
    tabs: { source: { fixed: AREAS5.map((a) => ({ id: a.id, label: a.label, q: REST_Q[a.id][0], q2: REST_Q[a.id][1], ph: REST_Q[a.id][2], ph2: REST_Q[a.id][3] })) }, base: "c3.rest",
      blocks: [{ t: "quote", label: "This year", from: "thisYear" }, { t: "field", key: "a1", label: "@q", ph: "@ph", lines: 2 }, { t: "field", key: "a2", label: "@q2", ph: "@ph2", lines: 2 }] },
    why: "Seeing this year and 2031 side by side makes the gap plain. Chapter IV turns that gap into this year’s plan." },
  { id: "c3.become", ch: "c3", title: "Who you’ve become", page: 15, next: "Next: a letter from 2031",
    arbor: "What kind of person lives the life you’ve just described, and who’s around them? Describe them, then make it yours.",
    blocks: [{ t: "field", key: "c3.become.kind", label: "The kind of person who lives that life", lines: 2 },
      { t: "rows", key: "c3.become.someone", n: 3, label: "I’m someone who", cols: [{ k: "t", label: "I’m someone who", ph: "e.g. says what I want out loud" }] },
      { t: "field", key: "c3.become.people", label: "The people around me then, and what I bring to them", ph: "Not names: what they’re like, and what you give back", lines: 2 },
      { t: "field", key: "c3.become.inspires", label: "Who inspires me, and why", ph: "Someone you know, or someone you don’t", lines: 2 }] },
  { id: "c3.letter", ch: "c3", title: "A letter from you in 2031", page: 18, next: "Next: one sentence",
    arbor: "Imagine a letter arrives from you in 2031. What would you most want to hear? Write that letter.",
    blocks: [{ t: "field", key: "c3.letter.place", label: "Where you’re writing from", ph: "e.g. the kitchen table" },
      { t: "field", key: "c3.letter.body", label: "Dear me,", lines: 10, ph: "Tell yourself what it’s like, what you’re proud of, what you stopped worrying about." },
      { t: "field", key: "c3.letter.nearly", label: "What nearly got in the way, and how you got past it", lines: 3 },
      { t: "note", text: "If you’re stuck: what does a normal week feel like? Who’s around? What would you tell the you of December 2026?" }],
    why: "Writing a letter from your future self has been found to strengthen how connected you feel to that person." },
  { id: "c3.sentence", ch: "c3", title: "In five years, I want to be…", page: 14, next: "Next: working back to this year",
    arbor: "Bring it all down to one sentence. It opens Part III of your book.",
    blocks: [{ t: "field", key: "c3.sentence", label: "In five years, I want to be", lines: 2 },
      { t: "note", text: "Straight on: a picture like this works best when you look right at what’s in the way, so we keep going, back from 2031 to this year." }],
    why: "Dreaming alone can make people try less. Pairing the picture with its obstacles and a plan is what helps." },

  // ---------------------------------------------------------------- Chapter IV
  { id: "c4.start", ch: "c4", title: "Start", page: 19, next: "Begin",
    intro: { leave: ["Three things for 2027, at most", "A plan for when it gets hard", "One line: this year is for…"] },
    why: "You’ve pictured where you want to be. Now we work back to what 2027 needs, and plan for what’s most likely to get in the way." },
  { id: "c4.twoYears", ch: "c4", title: "Two years out", page: 20, next: "Next: by 31 December",
    arbor: "Your 2031 is where you’re heading. Now work back: what has to be true by December 2028 for that to happen?",
    blocks: [{ t: "quote", label: "You wrote", from: "sentence" },
      { t: "rows", key: "c4.twoYears", n: 3, label: "December 2028 · By then, it’s true that…", cols: [{ k: "t", label: "By then, it’s true that", ph: "e.g. I have…", lines: 2 }] },
      { t: "note", text: "Write it as already true: “I have…”, “I’m…”, “I can…”. Things that are true, not things to do. The doing comes next." }],
    why: "Planning back from a goal helped people with complex goals in one set of studies. It’s a way to think, not a formula." },
  { id: "c4.three", ch: "c4", title: "By 31 December: choose three", page: 19, next: "Next: keep doing, leave behind", custom: "three",
    arbor: "Choose three at most for 2027: the ones that move your 2028 forward. The rest wait until June.",
    why: "Plans tend to work better when fewer of them compete. Three is the limit." },
  { id: "c4.keepLeave", ch: "c4", title: "Keep doing, leave in 2026", page: 20, next: "Next: a plan for each", custom: "keepLeave",
    arbor: "From your little things in Chapter I. What comes with you into 2027, and what stays in 2026? What you leave makes room for your three.",
    why: "In a year-long study of New Year’s resolutions, goals to do something worked better than goals to stop something. So each thing you leave gets something in its place." },
  { id: "c4.plans", ch: "c4", title: "A plan for each", page: 21, next: "Next: when it gets hard",
    arbor: "For each of your three: what it moves towards, why it matters, what a normal week looks like, and where the time comes from.",
    tabs: { source: "goals", base: "c4.plan", blocks: [
      { t: "chips", key: "to", label: "This moves me towards, in 2028", options: "twoYears" },
      { t: "field", key: "why", label: "Why it matters to me", lines: 2 },
      { t: "field", key: "week", label: "In a normal week, it looks like", lines: 2 },
      { t: "quote", label: "You’re leaving in 2026", from: "leaving" },
      { t: "field", key: "room", label: "Where the time comes from", lines: 2 },
      { t: "field", key: "month", label: "Each month, I’ll look at", ph: "One simple sign: a count, or one honest question", lines: 1 }] },
    why: "A goal needs time from somewhere, so name what it replaces. And checking one simple sign each month is one of the best-supported habits in the research for reaching a goal." },
  { id: "c4.hardTabs", ch: "c4", title: "When it gets hard", page: 22, next: "Next: the honest check",
    arbor: "Now the hard part of each: what’s most likely to stop you, your plan for that moment, and how you’ll get back on.",
    tabs: { source: "goals", base: "c4.plan", blocks: [
      { t: "field", key: "stop", label: "What’s most likely to stop me: in me, not out there", lines: 2 },
      { t: "field", key: "when", label: "My plan for that moment · When…", ph: "e.g. I get home on a run day" },
      { t: "field", key: "ill", label: "…I’ll", ph: "e.g. change into my kit before I sit down" },
      { t: "chips", key: "str", label: "A strength that’ll help, from Chapter II", options: "comeTo" },
      { t: "field", key: "strt", label: "How it helps" },
      { t: "field", key: "miss", label: "If I miss a couple of weeks, I’ll", lines: 2 },
      { t: "quote", label: "Your letter said what nearly got in the way was", from: "letterNearly" }] },
    why: "Plans written as “When ___, I’ll ___” have helped people act across hundreds of studies, though less in everyday life than in the lab. New routines take a couple of months to stick, and missing a week doesn’t undo one." },
  { id: "c4.honest", ch: "c4", title: "The honest check", page: 19, next: "Next: this year is for…", custom: "honest",
    arbor: "Be honest. How sure are you that each one will happen, out of 10? Think about whether it fits your real week.",
    why: "Most people underestimate how long things take. Goals you’re sure of leave room for the year to happen around them." },
  { id: "c4.yearFor", ch: "c4", title: "This year is for…", page: 19, next: "Finish Chapter IV",
    arbor: "Last one. Finish the line that opens Part IV of your book.",
    blocks: [{ t: "quote", label: "Your three", from: "three" }, { t: "field", key: "c4.yearFor", label: "This year is for", lines: 3, ph: "e.g. making room for the things I keep putting off" }],
    why: "This line heads Part IV of your book, above your three. It’s the one to remember when the year gets busy." },

  // ---------------------------------------------------------------- Chapter V
  { id: "c5.start", ch: "c5", title: "Start", page: 23, next: "Begin",
    intro: { leave: ["A board of your ordinary days", "A plan on the back of each tile", "In your book, as a page"] },
    why: "Not cars and beaches: the ordinary days you’re working towards, and you doing the work. Picturing only the dream can make people try less, so the work goes on the board too." },
  { id: "c5.scenes", ch: "c5", title: "Pick six scenes", page: 23, next: "Next: show the work", custom: "scenes",
    arbor: "Your 2031, in pieces. Choose six scenes for your board, from what you wrote in Chapter III. Two more spaces are saved for the work.",
    why: "A board of how your days feel, in your own words, is easier to live towards than a board of things to own." },
  { id: "c5.workTiles", ch: "c5", title: "Show the work", page: 23, next: "Next: give each a picture", custom: "workTiles",
    arbor: "Now the work. Two spaces on your board show you doing it: the ordinary weekly bit from your plans in Chapter IV.",
    why: "Picturing only the finish line can sap the effort to get there. Picturing the steps helps people start them." },
  { id: "c5.tiles", ch: "c5", title: "Give each a picture", page: 23, next: "Next: the back of each tile", custom: "tiles",
    arbor: "Give each tile a look: just your words in a colour, or a photo of your own. Photos stay on this device." },
  { id: "c5.backs", ch: "c5", title: "The back of each tile", page: 24, next: "Next: your board", custom: "backs",
    arbor: "Turn a tile over. On the back: your own words, and for the tiles tied to your three, what could stop you and your plan for that moment.",
    why: "A picture of where you’re going works better with its obstacle and plan beside it." },
  { id: "c5.board", ch: "c5", title: "Your board", page: 23, next: "Finish Chapter V", custom: "board",
    arbor: "Your board. Six of your days, two of you doing the work, and the year in the middle." },

  // ---------------------------------------------------------------- Chapter VI
  { id: "c6.start", ch: "c6", title: "Start", page: 25, next: "Begin",
    intro: { leave: ["A first step for each of your three, this week", "Your dates, in your own calendar", "Your year, seen across your whole life"] },
    why: "The plan is written. This chapter puts it into your week and your calendar, and checks how it sits with the rest of your life." },
  { id: "c6.first", ch: "c6", title: "First steps", page: 25, next: "Next: who’s in your corner",
    arbor: "One small first step for each of your three, on a day in the next seven, tied to something you already do.",
    tabs: { source: "goals", base: "c6.first", blocks: [
      { t: "field", key: "step", label: "My first step", ph: "Something you could do in under an hour", lines: 2 },
      { t: "chips", key: "day", label: "On", options: DAYS },
      { t: "field", key: "after", label: "Right after", ph: "e.g. I sit down on the 7:42" }] },
    why: "A step with a day and a cue you already have is easier to start than a goal. The first week sets the pattern." },
  { id: "c6.corner", ch: "c6", title: "Who’s in your corner", page: 25, next: "Next: your dates", custom: "corner",
    arbor: "One person you’ll tell about your three. Someone who’ll ask how it’s going, and mean it.",
    why: "People who keep track of their progress, and especially those who share it with someone, are more likely to reach their goals." },
  { id: "c6.dates", ch: "c6", title: "Your dates", page: 26, next: "Next: across your life", custom: "dates",
    arbor: "The dates that matter to you, and your check-ins, straight into your own calendar." },
  { id: "c6.across", ch: "c6", title: "Across your life", page: 27, next: "Next: take it further", custom: "across",
    arbor: "Last, a look across your whole life. Everything you wrote, sorted into eight parts. ★ marks your three." },
  { id: "c6.further", ch: "c6", title: "Take it further", page: 27, next: "Finish Chapter VI", custom: "further",
    arbor: "Arbor has a guide for each part of life. If you’d like help with your three, choose which to hear about when each one is ready." },
];

export const STEP_BY_ID = Object.fromEntries(STEPS.map((s) => [s.id, s])) as Record<string, Step>;

export function stepsOf(ch: ChapterId): Step[] {
  return STEPS.filter((s) => s.ch === ch);
}

export function stepIndex(id: string): number {
  return STEPS.findIndex((s) => s.id === id);
}

/** "5 of 10", counting rail steps (sub-steps share their parent's number). */
export function stepNumber(step: Step): { n: number; of: number } {
  const all = stepsOf(step.ch).filter((s) => !s.intro);
  const main = all.filter((s) => !s.sub);
  let n = 0;
  for (const s of all) {
    if (!s.sub) n++;
    if (s.id === step.id) break;
  }
  return { n, of: main.length };
}
