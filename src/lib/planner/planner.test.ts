import assert from "node:assert/strict";
import { test } from "node:test";
import { bookYear, cross, current, dryChapter, isBook, isDry, list, newBook, normalise, rows, seal, set, timeLabel, type Book } from "./book.ts";
import { CHAPTERS, STEPS, STEP_BY_ID, stepNumber, stepsOf } from "./content.ts";
import { icsFile, nextWeekday, plannerDates, seasonDates } from "./dates.ts";
import { acrossLife, chooseThree, goalOptions, goals, littleBetter, months, notThisYear, quietThisYear, remembered, sceneOptions, shortLabel, takeSmaller, threeOptions, twoYearsNow, withMoment, workTiles } from "./derive.ts";

const DEC = new Date(2026, 11, 19, 10);

function book(answers: Record<string, unknown> = {}): Book {
  const b = newBook("contour", "Sam", DEC);
  return { ...b, id: "test-book", answers };
}

test("a book written in December is for next year; in January, this one", () => {
  assert.equal(bookYear(DEC), 2027);
  assert.equal(bookYear(new Date(2027, 0, 5)), 2027);
  assert.equal(book().title, "My 2027");
});

test("empty answers are removed, not stored", () => {
  let b = set(book(), "c1.proudSays", "brave");
  assert.equal(b.answers["c1.proudSays"], "brave");
  b = set(b, "c1.proudSays", "");
  assert.equal("c1.proudSays" in b.answers, false);
});

test("dry ink can be crossed out, and the original stays", () => {
  let b = set(book(), "c1.taught.1", "say yes first");
  assert.equal(isDry(b, "c1.taught.1"), false);
  b = dryChapter(b, "c1");
  assert.equal(isDry(b, "c1.taught.1"), true);
  assert.equal(isDry(b, "c2.portrait"), false);
  b = cross(b, "c1.taught.1", "ask for help sooner");
  b = cross(b, "c1.taught.1", "ask for help much sooner");
  assert.equal(current(b, "c1.taught.1"), "ask for help much sooner");
  assert.equal(b.crossings["c1.taught.1"].original, "say yes first");
});

test("a line in a list can be crossed out too, and the book reads the new one", () => {
  let b = dryChapter(book({
    "c1.months": [{ text: "Started the new job" }, { text: "", quiet: true }],
    "c1.remember": [{ month: 0, text: "The new job", why: "It was time" }],
    "c1.proud": [{ did: "kept going", took: "patience" }],
    "c4.twoYears": [{ t: "I have three clients" }],
  }), "c1");
  b = cross(b, "c1.months.0.text", "Started at the studio");
  b = cross(b, "c1.remember.0.why", "I was ready");
  b = cross(b, "c1.proud.0.did", "kept running");
  b = cross(b, "c4.twoYears.0.t", "I have two clients");
  assert.equal(months(b)[0].text, "Started at the studio");
  assert.equal(months(b)[1].quiet, true);
  assert.equal(remembered(b)[0].why, "I was ready");
  assert.deepEqual(rows(b, "c1.proud"), [{ did: "kept running", took: "patience" }]);
  assert.equal(b.crossings["c1.proud.0.did"].original, "kept going");
  // What they first wrote is never changed.
  assert.deepEqual(list(b, "c1.proud"), [{ did: "kept going", took: "patience" }]);
  // A goal chosen for the old line follows it to the new one.
  assert.equal(twoYearsNow(b, "I have three clients"), "I have two clients");
});

test("choosing a month for a moment sticks before anything is written", () => {
  let rem = withMoment([], 0, { month: 5 });
  assert.deepEqual(rem, [{ month: 5, text: "" }]);
  rem = withMoment(rem, 2, { text: "Moved flat" });
  assert.equal(rem.length, 3);
  assert.equal(rem[0].month, 5);
  rem = withMoment(rem, 2, { text: "" });
  assert.deepEqual(withMoment(rem, 0, { month: null }), []);
});

test("sealing dries every chapter", () => {
  const b = seal(book(), DEC);
  assert.equal(Object.keys(b.dry).length, 6);
  assert.ok(b.sealedAt);
});

test("a book file is checked before it's opened", () => {
  assert.equal(isBook({ nope: 1 }), false);
  const b = book();
  assert.equal(isBook(JSON.parse(JSON.stringify(b))), true);
  const old = normalise({ ...b, crossings: undefined, dry: undefined } as unknown as Book);
  assert.deepEqual(old.crossings, {});
  assert.deepEqual(old.dry, {});
});

test("time reads plainly", () => {
  assert.equal(timeLabel(38 * 60000), "38 min");
  assert.equal(timeLabel(64 * 60000), "1 hr 4 min");
});

test("every chapter has a start, steps with unique ids, and a book page in range", () => {
  assert.equal(CHAPTERS.length, 6);
  assert.equal(new Set(STEPS.map((s) => s.id)).size, STEPS.length);
  for (const c of CHAPTERS) {
    const s = stepsOf(c.id);
    assert.ok(s[0].intro, `${c.id} starts with an intro`);
    for (const x of s) assert.ok(x.page >= 1 && x.page <= 32, x.id);
  }
  assert.deepEqual(stepNumber(STEP_BY_ID["c1.months"]), { n: 1, of: 9 });
  // "Why they mattered" shares a number with "What you'll remember".
  assert.equal(stepNumber(STEP_BY_ID["c1.whys"]).n, stepNumber(STEP_BY_ID["c1.remember"]).n);
});

test("the little things come from each part, a line each", () => {
  const b = book({ "c1.little.Mornings.better": "a run before work\ncoffee outside", "c1.little.Work.better": "whiteboard days" });
  assert.deepEqual(littleBetter(b).map((l) => l.t), ["a run before work", "coffee outside", "whiteboard days"]);
});

test("goal options come from their own words, and the rest wait for later", () => {
  const b = book({
    "c3.rest.moving.a1": "I run three times a week. It clears my head.",
    "c3.work.w1": "Leading a small team",
    "c4.leave": [{ t: "one more episode", instead: "read for twenty minutes" }],
    "c4.three": [{ title: "Leading a small team", tag: "Work" }],
  });
  const opts = goalOptions(b).map((g) => g.title);
  assert.deepEqual(opts, ["I run three times a week", "Leading a small team", "read for twenty minutes"]);
  assert.deepEqual(notThisYear(b).map((g) => g.title), ["I run three times a week", "read for twenty minutes"]);
});

test("a goal made smaller stays in the list, chosen or not", () => {
  let b = book({ "c3.work.w1": "Designing for charities", "c4.three": [{ title: "Designing for charities", tag: "Work" }], "c4.honest.0.score": "5" });
  b = takeSmaller(b, 0, "One client by June");
  assert.deepEqual(goals(b), [{ title: "One client by June", tag: "Work" }]);
  assert.equal(b.answers["c4.honest.0.score"], undefined);
  assert.deepEqual(threeOptions(b).map((g) => g.title), ["Designing for charities", "One client by June"]);
  b = set(b, "c4.three", []);
  assert.deepEqual(threeOptions(b).map((g) => g.title), ["Designing for charities", "One client by June"]);
  // A book made before this fix has the smaller goal only among its three.
  const old = book({ "c4.three": [{ title: "One client by June", tag: "Work" }] });
  assert.deepEqual(threeOptions(old).map((g) => g.title), ["One client by June"]);
});

const RUN = { title: "Run a 10k", tag: "Moving" };
const CLIENTS = { title: "Win five clients", tag: "Work" };
const READ = { title: "Read twelve books", tag: "Learning" };
const planned = () => book({
  "c4.three": [RUN, CLIENTS, READ],
  "c4.plan.0.week": "run Tuesdays", "c4.plan.1.week": "client Fridays", "c4.plan.2.week": "ten pages a night",
  "c4.honest.0.score": "8", "c4.honest.1.score": "5", "c4.honest.2.score": "9",
  "c6.first.1.step": "email Priya", "c6.first.2.step": "pick a book",
  "c5.work": [{ words: "Client Fridays", goal: 1 }, { words: "Ten pages", goal: 2 }],
});

test("taking a goal out moves the others' plans, scores, first steps and tiles with them", () => {
  const b = chooseThree(planned(), [RUN, READ]);
  assert.deepEqual(goals(b).map((g) => g.title), ["Run a 10k", "Read twelve books"]);
  assert.equal(b.answers["c4.plan.0.week"], "run Tuesdays");
  assert.equal(b.answers["c4.plan.1.week"], "ten pages a night");
  assert.equal(b.answers["c4.honest.1.score"], "9");
  assert.equal(b.answers["c6.first.1.step"], "pick a book");
  assert.deepEqual(workTiles(b), [{ words: "Client Fridays", goal: -1 }, { words: "Ten pages", goal: 1 }]);
  // Nothing is left behind for the next goal to pick up.
  assert.ok(!Object.keys(b.answers).some((k) => /^(c4\.plan|c4\.honest|c6\.first)\.2\./.test(k)));
  const fresh = chooseThree(b, [RUN, READ, { title: "Learn to swim", tag: "Moving" }]);
  assert.equal(fresh.answers["c4.plan.2.week"], undefined);
  assert.equal(workTiles(fresh)[0].goal, -1);
});

test("choosing a goal again brings back what was written for it, wherever it lands", () => {
  const start = planned();
  const b = chooseThree(chooseThree(start, [RUN, READ]), [RUN, READ, CLIENTS]);
  assert.equal(b.answers["c4.plan.2.week"], "client Fridays");
  assert.equal(b.answers["c4.honest.2.score"], "5");
  assert.equal(b.answers["c6.first.2.step"], "email Priya");
  assert.deepEqual(workTiles(b).map((w) => w.goal), [2, 1]);
  assert.equal(b.answers["c4.aside"], undefined);
  // All three out, one at a time, and back in the first order: the same book.
  let c = chooseThree(start, [CLIENTS, READ]);
  c = chooseThree(c, [READ]);
  c = chooseThree(c, []);
  for (const t of [[RUN], [RUN, CLIENTS], [RUN, CLIENTS, READ]]) c = chooseThree(c, t);
  assert.deepEqual(c.answers, start.answers);
});

test("a crossed-out first step moves with its goal, and a smaller goal keeps its plan", () => {
  let b = cross(dryChapter(planned(), "c6"), "c6.first.2.step", "borrow a book");
  b = chooseThree(b, [CLIENTS, READ]);
  assert.equal(current(b, "c6.first.1.step"), "borrow a book");
  assert.equal(b.crossings["c6.first.2.step"], undefined);
  b = chooseThree(chooseThree(b, [CLIENTS]), [READ]);
  assert.equal(b.crossings["c6.first.0.step"].original, "pick a book");
  const small = takeSmaller(planned(), 1, "One client by June");
  assert.equal(small.answers["c4.plan.1.week"], "client Fridays");
  assert.equal(chooseThree(small, [goals(small)[1]]).answers["c4.plan.0.week"], "client Fridays");
  // The same goal twice would share one plan, so it's left as it was.
  assert.deepEqual(goals(takeSmaller(planned(), 1, "Run a 10k")).length, 3);
  assert.equal(chooseThree(planned(), [RUN, CLIENTS, RUN]).answers["c4.plan.0.week"], "run Tuesdays");
});

test("scenes for the board are short labels from 2031", () => {
  const b = book({ "c3.weekday.morning.text": "I wake up before the alarm and walk the dog by the river. Coffee on the step." });
  const sc = sceneOptions(b);
  assert.equal(sc.length, 2);
  assert.equal(sc[0].words, "I wake up before the alarm");
  assert.equal(shortLabel("coffee on the step."), "Coffee on the step");
});

test("across your life stars their three and names the quiet parts", () => {
  const b = book({ "c4.three": [{ title: "Run a 10k", tag: "Moving" }], "c1.living.money.felt": "Hard" });
  const rows = acrossLife(b);
  assert.equal(rows.length, 8);
  assert.equal(rows.find((r) => r.id === "health")!.star, true);
  assert.equal(rows.find((r) => r.id === "finance")!.weight, 2);
  assert.match(quietThisYear(rows), /little in this year’s plan/);
});

test("season check-ins fall on the Sunday on or before the 21st, and there is no June reset", () => {
  assert.deepEqual(seasonDates(2027), ["2027-03-21", "2027-09-19", "2027-12-19"]);
  // Mon = 0: the next Monday on or after Saturday 19 December 2026.
  assert.equal(nextWeekday(DEC, 0), "2026-12-21");
});

test("the calendar file has their dates, fixed ids, and no monthly check-ins", () => {
  const b = book({
    "c4.three": [{ title: "Run a 10k", tag: "Moving" }],
    "c6.first.0.step": "Run 2k, slowly",
    "c6.first.0.day": "Mon",
    "c6.dates.extra": [{ date: "2027-04-02", label: "Mum’s birthday" }],
  });
  const ds = plannerDates(b, DEC);
  assert.equal(ds.length, 1 + 3 + 1);
  assert.ok(!ds.some((d) => d.date.slice(5, 7) === "06"));
  assert.equal(ds[0].date, "2027-01-04");
  const ics = icsFile(b, DEC);
  assert.match(ics, /UID:test-book-season-0@arborapps.co/);
  assert.match(ics, /SUMMARY:Mum’s birthday\r\nRRULE:FREQ=YEARLY/);
  assert.doesNotMatch(ics, /monthly/i);
  assert.equal(icsFile(b, DEC), icsFile(b, DEC));
  const off = plannerDates({ ...b, answers: { ...b.answers, "c6.dates.seasons": false } }, DEC);
  assert.equal(off.length, 2);
});

test("there are 22 constellations in five kinds, each drawn inside its box", async () => {
  const { CONSTELLATIONS, KINDS } = await import("./constellations.ts");
  assert.equal(CONSTELLATIONS.length, 22);
  assert.equal(new Set(CONSTELLATIONS.map((c) => c.id)).size, 22);
  for (const c of CONSTELLATIONS) {
    assert.ok(KINDS.includes(c.kind), c.id);
    assert.ok(c.stars.length >= 5, c.id);
    for (const [x, y] of c.stars) assert.ok(x >= 0 && x <= 160 && y >= 0 && y <= 160, c.id);
  }
});

test("the constellation leans on Chapter I, quotes them back, and never cheers a hard year", async () => {
  const { suggestConstellation, chosenConstellation } = await import("./constellations.ts");
  const loss = book({ "c1.remember": [{ month: 2, text: "Grandad died in March. I still miss him." }], "c1.name.title": "The quiet year" });
  const s = suggestConstellation(loss);
  assert.equal(s.id, "candle");
  assert.equal(s.why, "You wrote “Grandad died in March”, and called it “The quiet year”.");
  assert.doesNotMatch(s.why, /!/);

  const work = book({ "c1.remember": [{ month: 4, text: "Got promoted to team lead." }], "c2.values": ["Ambition"] });
  assert.equal(suggestConstellation(work).id, "ladder");

  // "break" is a whole word: breakfast doesn't count as a rest year.
  const breakfast = book({ "c1.little.Mornings.better": "breakfast outside" });
  assert.notEqual(suggestConstellation(breakfast).id, "harbour");

  const quiet = book({ "c1.months": Array.from({ length: 12 }, (_, i) => (i < 5 ? { quiet: true } : { text: "" })) });
  assert.equal(suggestConstellation(quiet).id, "mist");

  assert.equal(suggestConstellation(book()).id, "compass");
  assert.equal(chosenConstellation({ ...work, answers: { ...work.answers, "mark.c2": "kite" } }).c.id, "kite");
});

test("the hard part stays on its page: nothing quotes it, weighs it or picks from it", async () => {
  const { rankConstellations } = await import("./constellations.ts");
  const rest = { "c1.name.title": "The quiet year", "c2.values": ["Family"] };
  const words = "I lost someone, was in hospital, moved house and changed job. I grew.";
  const hard = Object.fromEntries(["what", "helped", "differently", "friend"].map((k) => [`c1.hard.${k}`, words]));
  assert.deepEqual(rankConstellations(book({ ...rest, ...hard })), rankConstellations(book(rest)));
  assert.deepEqual(acrossLife(book({ ...rest, ...hard })), acrossLife(book(rest)));
});
