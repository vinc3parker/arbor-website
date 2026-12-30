import assert from "node:assert/strict";
import { test } from "node:test";
import { bookYear, canSeal, chapterOpen, CHAPTER_IDS, cross, current, dryChapter, isBook, isDry, list, newBook, normalise, rows, seal, set, timeLabel, type Book } from "./book.ts";
import { CHAPTERS, COVER_NAMES, COVERS, DAYS, GOOD_LIFE, MAP, THEN } from "./content.ts";
import { LETTERS, MOST_HOPES, MOST_OFF, branches, choices, kept, layMap, linePath, pictured, putBranches, roomFor, type Hope } from "./map.ts";
import { bookletSides } from "./booklet.ts";
import { coverArt, daylight } from "./covers.ts";
import { icsFile, nextWeekday, shortDay, plannerDates, seasonDates, seasonMonths, weekAhead } from "./dates.ts";
import { BOARD, addPieces, barest, behind, card, changePiece, cropTo, four, fourLeft, fourLike, frameFor, goesWith, goodLife, movePiece, name, pieces, removePiece, sizeTo, slideIn, tileSize, uncrop, unname, type Piece, isFor, leftOut } from "./board.ts";
import { foundIn, isTheirs, searchUrl, searches } from "./find.ts";
import { onItsDay, ordinaryWeek, saidAsDone, couldStart, ofThatDay, waiting, held, leaving, areaOf, milestones, strengths, aboutMe, addIdea, cameBefore, chooseThree, goalOptions, goals, heldDays, heldIn, dateTitle, markOf, onDay, peopleNamed, keptFrom, saidOfMe, listedBefore, littleBetter, littleWorse, livedBefore, moreOf, months, notThisYear, remembered, ringMoments, sceneOptions, sentences, shortLabel, stopPath, stops, takeSmaller, things, threeOptions, withMoment, withoutHardParts, wroteHardParts, theyHappen, roomForThem, habit, habitSays, noticedBefore } from "./derive.ts";
import { alike, proudFor } from "./proud.ts";
import { CONSTELLATIONS, inMyVoice } from "./constellations.ts";
import { isHeic } from "./heic.ts";
import { address, hearSource } from "./hear.ts";
import { inApp, ownBrowser } from "./inApp.ts";
import { LINES, lineText, type LineId } from "./lines.ts";
import { pdf } from "./pdf.ts";
import { readFileSync, writeFileSync } from "node:fs";
import { goalLines, learnable, passOn } from "./learn.ts";
import { BUBBLE, DAY, lay, beside, bubbled, clip, forDay, left, leftAt, spaceFor, spaceIn, take } from "./room.ts";
import { COUNTRIES, countryFrom, countryOf, easter, holidays, printed, printedDays } from "./holidays.ts";
import { LAST_PAGE, lastToWrite, LENGTHS, PLACES, carryOn, chapterOfPage, emptyOn, locked, markPage, pageFrom, finishes, headLeft, placeAfter, placeAt, waits, withMark, written } from "./places.ts";

const DEC = new Date(2026, 11, 19, 10);

function book(answers: Record<string, unknown> = {}): Book {
  const b = newBook("contour", "Sam", DEC);
  return { ...b, id: "test-book", answers };
}

test("the covers are pictures of a year, and an old cover still has its name", () => {
  assert.equal(coverArt("rings")!.shapes.length, 12);
  assert.equal(coverArt("daylight")!.shapes.length, 53); // a ray for each week and the sun
  assert.equal(coverArt("leaves")!.shapes.length, 13); // twelve leaves and the stem
  assert.deepEqual(COVERS.map((c) => c.id).filter((id) => !coverArt(id)), []);
  assert.equal(coverArt("tide"), null);
  assert.equal(COVER_NAMES.tide, "Tide");
  // London: about 16h 38m on 21 June and 7h 50m on 21 December.
  assert.ok(Math.abs(daylight(172) - 16.63) < 0.1);
  assert.ok(Math.abs(daylight(355) - 7.83) < 0.1);
});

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
    "c6.leave": [{ t: "late nights", instead: "read" }],
  }), "c1");
  b = cross(b, "c1.months.0.text", "Started at the studio");
  b = cross(b, "c1.remember.0.why", "I was ready");
  b = cross(b, "c1.proud.0.did", "kept running");
  assert.equal(months(b)[0].text, "Started at the studio");
  assert.equal(months(b)[1].quiet, true);
  assert.equal(remembered(b)[0].why, "I was ready");
  assert.deepEqual(rows(b, "c1.proud"), [{ did: "kept running", took: "patience" }]);
  assert.equal(b.crossings["c1.proud.0.did"].original, "kept going");
  // What they first wrote is never changed.
  assert.deepEqual(list(b, "c1.proud"), [{ did: "kept going", took: "patience" }]);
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
  assert.equal(Object.keys(b.dry).length, 7);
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

test("every place to write is on a page of its own chapter, and Next goes through them in page order", () => {
  for (const p of PLACES) assert.ok(p.page >= 3 && p.page <= LAST_PAGE, p.k);
  // A place can be on two pages (a first step is on the one its month is on), but only once on each.
  assert.equal(new Set(PLACES.map((p) => `${p.k}@${p.page}`)).size, PLACES.length);
  for (const c of CHAPTERS) assert.equal(chapterOfPage(placeAt(`finish.${c.id}`, [c.pages[1]])!.page), c.id);
  const full = book({ "c1.name.title": "The quiet year", "c2.portrait": "calm", "c4.sentence": "home", "c2.values": ["Family", "Calm", "Craft"], "c6.three": [{ title: "Run a 10k", tag: "Moving" }] });
  const way = [placeAt("month.0", [4])!];
  for (let p = placeAfter(full, way[0]); p; p = placeAfter(full, p)) way.push(p);
  // The paths go back and forth, but only across the two pages that are open.
  const open = way.map((p) => Math.floor(p.page / 2));
  assert.deepEqual(open, [...open].sort((x, y) => x - y));
  assert.equal(way.at(-1)!.k, "seal");
  assert.equal(way.filter((p) => p.page === 12).map((p) => p.k).join(), "more");
  assert.equal(way.filter((p) => p.k.startsWith("dec.")).length, 1);
});

test("a later chapter's places say which part comes first; notes are always open", () => {
  const b = book();
  assert.equal(locked(b, placeAt("month.0", [4])!), undefined);
  assert.equal(locked(b, placeAt("values", [11])!), "c1");
  assert.equal(locked(b, placeAt("first.0", [33])!), "c6");
  assert.equal(locked(b, placeAt("note.30", [36])!), undefined);
  // The pencil waits on the first empty place, never on one that isn't open.
  assert.equal(emptyOn(b, [4, 5])!.k, "month.0");
  assert.equal(emptyOn(b, [12, 13]), undefined);
});

test("the bookmark follows their writing, never the pages they only look at", () => {
  let b = book();
  assert.equal(markPage(b), 3);
  b = withMark(b, 6);
  assert.equal(markPage(b), 6);
  assert.equal(markPage(withMark(b, 4)), 6); // going back to add to January
  assert.equal(markPage(withMark(b, 15)), 6); // a part that isn't theirs to write yet
  b = dryChapter(b, "c1", DEC);
  assert.equal(markPage(b), 6); // finishing a part leaves it in the last page they filled in
  assert.equal(carryOn(b), undefined);
  assert.equal(emptyOn(b, [10, 11])!.k, "values"); // the pencil leaves a finished part alone
  b = withMark(b, 11);
  assert.equal(markPage(b), 11);
  assert.equal(carryOn(b), 11);
  // Books begun with the old steps, and links to them.
  assert.equal(markPage({ ...b, at: "c2.lived" }), 10);
  assert.equal(pageFrom("c5.start"), 23);
  assert.equal(pageFrom("p2"), undefined);
  assert.equal(pageFrom("contents"), undefined);
  assert.equal(markPage(seal(b, DEC)), LAST_PAGE);
});

test("the line that heads a part waits until its last page is reached", () => {
  let b = book();
  assert.equal(waits(b, "name"), true);
  assert.equal(emptyOn(b, [2, 3]), undefined); // no pencil beside it yet
  b = withMark(b, 7);
  assert.equal(waits(b, "name"), true);
  b = withMark(b, 10);
  assert.equal(waits(b, "name"), false);
  assert.equal(emptyOn(b, [2, 3])!.k, "name");
  assert.equal(waits(b, "sentence"), true);
  assert.equal(waits(b, "month.0"), false);
  // One already written, or in a part that's finished, never shuts.
  assert.equal(waits(book({ "c4.sentence": "calm" }), "sentence"), false);
  assert.equal(waits(dryChapter(book(), "c1", DEC), "name"), false);
});

test("a suggestion adds to what's written, as its own sentence", () => {
  const ideas = ["Went to…", "Met…", "Time", "learning to…", "good at…"];
  assert.equal(addIdea("", "Went to…", ideas), "Went to ");
  assert.equal(addIdea("Went to Spain", "Met…", ideas), "Went to Spain. Met ");
  assert.equal(addIdea("Went to Spain! ", "Met…", ideas), "Went to Spain! Met ");
  // One with nothing after it gives way, but never their own words.
  assert.equal(addIdea("Went to ", "Met…", ideas), "Met ");
  assert.equal(addIdea("Went to Spain. Met ", "Went to…", ideas), "Went to Spain. Went to ");
  assert.equal(addIdea("Someone I Met", "Time", ideas), "Someone I Met. Time");
  assert.equal(addIdea("Time", "Time", ideas), "Time");
  assert.equal(addIdea("good at maps", "learning to…", ideas), "good at maps, learning to ");
});

test("a month is a list, one thing to a line, and each can be picked as a moment", () => {
  const jan = "Went to Cape Town\nFinished working at Aerocuity\n\n Ran Hoka Half ";
  assert.deepEqual(things(jan), ["Went to Cape Town", "Finished working at Aerocuity", "Ran Hoka Half"]);
  assert.deepEqual(sentences(jan), things(jan));
  assert.deepEqual(things(), []);
});

test("a HEIC photo is known by its first bytes, not its name", () => {
  const first = (s: string) => new TextEncoder().encode("\0\0\0\x18" + s);
  assert.equal(isHeic(first("ftypheic")), true);
  assert.equal(isHeic(first("ftypmif1")), true);
  assert.equal(isHeic(first("ftypavif")), false);
  assert.equal(isHeic(new Uint8Array()), false);
});

test("the little things come from each part, a line each", () => {
  const b = book({ "c1.little.Mornings.better": "a run before work\ncoffee outside", "c1.little.Work.better": "whiteboard days" });
  assert.deepEqual(littleBetter(b).map((l) => l.t), ["a run before work", "coffee outside", "whiteboard days"]);
});

test("goal options come from their own words, and the rest wait for later", () => {
  const b = book({
    "c4.rest.moving.a1": "I run three times a week. It clears my head.",
    "c4.work.w1": "Leading a small team",
    "c6.leave": [{ t: "one more episode", instead: "read for twenty minutes" }],
    "c6.three": [{ title: "Leading a small team", tag: "Work" }],
  });
  const opts = goalOptions(b).map((g) => g.title);
  // What they'll do instead of something they're leaving isn't a goal to ring: they leave things after they've chosen.
  assert.deepEqual(opts, ["I run three times a week", "Leading a small team"]);
  assert.deepEqual(notThisYear(b).map((g) => g.title), ["I run three times a week"]);
  // Until they've chosen, nothing has been put off.
  assert.deepEqual(notThisYear({ ...b, answers: { ...b.answers, "c6.three": [] } }), []);
});

test("a goal made smaller stays in the list, chosen or not", () => {
  let b = book({ "c4.work.w1": "Designing for charities", "c6.three": [{ title: "Designing for charities", tag: "Work" }], "c6.honest.0.score": "5" });
  b = takeSmaller(b, 0, "One client by June");
  assert.deepEqual(goals(b), [{ title: "One client by June", tag: "Work" }]);
  assert.equal(b.answers["c6.honest.0.score"], undefined);
  assert.deepEqual(threeOptions(b).map((g) => g.title), ["Designing for charities", "One client by June"]);
  b = set(b, "c6.three", []);
  assert.deepEqual(threeOptions(b).map((g) => g.title), ["Designing for charities", "One client by June"]);
  // A book made before this fix has the smaller goal only among its three.
  const old = book({ "c6.three": [{ title: "One client by June", tag: "Work" }] });
  assert.deepEqual(threeOptions(old).map((g) => g.title), ["One client by June"]);
});

const RUN = { title: "Run a 10k", tag: "Moving" };
const CLIENTS = { title: "Win five clients", tag: "Work" };
const READ = { title: "Read twelve books", tag: "Learning" };
const planned = () => book({
  "c6.three": [RUN, CLIENTS, READ],
  "c7.plan.0.week": "run Tuesdays", "c7.plan.1.week": "client Fridays", "c7.plan.2.week": "ten pages a night",
  "c6.honest.0.score": "8", "c6.honest.1.score": "5", "c6.honest.2.score": "9",
  "c7.first.1.step": "email Priya", "c7.first.2.step": "pick a book",
});

test("taking a goal out moves the others' plans, scores and first steps with them", () => {
  const b = chooseThree(planned(), [RUN, READ]);
  assert.deepEqual(goals(b).map((g) => g.title), ["Run a 10k", "Read twelve books"]);
  assert.equal(b.answers["c7.plan.0.week"], "run Tuesdays");
  assert.equal(b.answers["c7.plan.1.week"], "ten pages a night");
  assert.equal(b.answers["c6.honest.1.score"], "9");
  assert.equal(b.answers["c7.first.1.step"], "pick a book");
  // Nothing is left behind for the next goal to pick up.
  assert.ok(!Object.keys(b.answers).some((k) => /^(c6\.plan|c7\.plan|c6\.honest|c7\.first)\.2\./.test(k)));
  const fresh = chooseThree(b, [RUN, READ, { title: "Learn to swim", tag: "Moving" }]);
  assert.equal(fresh.answers["c7.plan.2.week"], undefined);
});

test("choosing a goal again brings back what was written for it, wherever it lands", () => {
  const start = planned();
  const b = chooseThree(chooseThree(start, [RUN, READ]), [RUN, READ, CLIENTS]);
  assert.equal(b.answers["c7.plan.2.week"], "client Fridays");
  assert.equal(b.answers["c6.honest.2.score"], "5");
  assert.equal(b.answers["c7.first.2.step"], "email Priya");
  assert.equal(b.answers["c6.aside"], undefined);
  // All three out, one at a time, and back in the first order: the same book.
  let c = chooseThree(start, [CLIENTS, READ]);
  c = chooseThree(c, [READ]);
  c = chooseThree(c, []);
  for (const t of [[RUN], [RUN, CLIENTS], [RUN, CLIENTS, READ]]) c = chooseThree(c, t);
  assert.deepEqual(c.answers, start.answers);
});

test("a crossed-out first step moves with its goal, and a smaller goal keeps its plan", () => {
  let b = cross(dryChapter(planned(), "c5"), "c7.first.2.step", "borrow a book");
  b = chooseThree(b, [CLIENTS, READ]);
  assert.equal(current(b, "c7.first.1.step"), "borrow a book");
  assert.equal(b.crossings["c7.first.2.step"], undefined);
  b = chooseThree(chooseThree(b, [CLIENTS]), [READ]);
  assert.equal(b.crossings["c7.first.0.step"].original, "pick a book");
  const small = takeSmaller(planned(), 1, "One client by June");
  assert.equal(small.answers["c7.plan.1.week"], "client Fridays");
  assert.equal(chooseThree(small, [goals(small)[1]]).answers["c7.plan.0.week"], "client Fridays");
  // The same goal twice would share one plan, so it's left as it was.
  assert.deepEqual(goals(takeSmaller(planned(), 1, "Run a 10k")).length, 3);
  assert.equal(chooseThree(planned(), [RUN, CLIENTS, RUN]).answers["c7.plan.0.week"], "run Tuesdays");
});

test("scenes for the board are short labels from 2031", () => {
  const b = book({ "c4.weekday.morning.text": "I wake up before the alarm and walk the dog by the river. Coffee on the step." });
  const sc = sceneOptions(b);
  assert.equal(sc.length, 2);
  assert.equal(sc[0].words, "I wake up before the alarm");
  assert.equal(shortLabel("coffee on the step."), "Coffee on the step");
});

test("season check-ins fall on the Sunday on or before the 21st, and there is no June reset", () => {
  assert.deepEqual(seasonDates(2027), ["2027-03-21", "2027-09-19", "2027-12-19"]);
  // Mon = 0: the next Monday on or after Saturday 19 December 2026.
  assert.equal(nextWeekday(DEC, 0), "2026-12-21");
});

test("the calendar file has their dates, fixed ids, and no monthly check-ins", () => {
  const b = book({
    "c6.three": [{ title: "Run a 10k", tag: "Moving" }],
    "c7.first.0.step": "Run 2k, slowly",
    "c6.plan.0.start": "February",
    "c7.plan.0.days": ["Wed", "Mon"],
    "c6.dates": [{ date: "2027-04-02", label: "Mum’s birthday" }],
  });
  const ds = plannerDates(b, DEC);
  assert.equal(ds.length, 1 + 3 + 1);
  assert.ok(!ds.some((d) => d.date.slice(5, 7) === "06"));
  assert.equal(ds[0].date, "2027-02-01");
  const ics = icsFile(b, DEC);
  assert.match(ics, /UID:test-book-season-0@arborapps.co/);
  assert.match(ics, /SUMMARY:Mum’s birthday\r\nRRULE:FREQ=YEARLY/);
  assert.doesNotMatch(ics, /monthly/i);
  assert.equal(icsFile(b, DEC), icsFile(b, DEC));
  // The first step is on the first of its days, once the month it starts in has come.
  assert.deepEqual([shortDay(ds[0].date), ds[1].title], ["Mon 1 Feb", "Open My 2027 again"]);
  const on = (answers: Record<string, unknown>, now = DEC) => plannerDates({ ...b, answers: { ...b.answers, ...answers } }, now).find((d) => d.kind === "step")!.date;
  assert.deepEqual([on({ "c7.plan.0.days": [] }), on({ "c6.plan.0.start": "" }), on({ "c6.plan.0.start": "September" })], ["2027-02-01", "2027-01-04", "2027-09-01"]);
  // Written part way through a month, it isn't in the past; and adding the file again later doesn't move it.
  assert.equal(on({}, new Date(2027, 1, 9)), "2027-02-10");
  assert.equal(plannerDates(dryChapter(b, "c7", DEC), new Date(2027, 5, 1)).find((d) => d.kind === "step")!.date, "2027-02-01");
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

test("the constellation is who they've been: it goes by Part II, and never by Part I or what they judge themselves for", async () => {
  const { rankConstellations, nearestThree, chosenConstellation, CONSTELLATIONS } = await import("./constellations.ts");
  const three = (a: Record<string, unknown>) => nearestThree(book(a)).map((c) => c.id);
  assert.deepEqual(three({ "c2.values": ["Adventure", "Ambition", "Growth", "Health", "Being there"] }), ["open-road", "ladder", "open-book"]);
  assert.equal(three({ "c2.values": ["Calm"], "c2.others.come": "Advice, and someone who listens", "c2.others.thank": "Always being there for them" })[0], "lantern");
  assert.equal(three({ "c2.self.wellSays": "I finish what I start" })[0], "ladder");
  // With nothing to go on there are still three to choose from.
  assert.deepEqual(three({}), ["compass", "lantern", "sapling"]);

  // The value they want more of is what the year was short of: someone worn out isn't told they rested.
  const worn = { "c2.values": ["Calm", "Family", "Being there"], "c2.portrait": "tired of being the only one" };
  assert.ok(three(worn).includes("harbour"));
  assert.ok(!three({ ...worn, "c2.more": "Calm" }).includes("harbour"));
  const none = rankConstellations(book());
  const partOne = { "c1.name.title": "The quiet year", "c1.name.sentence": "I travelled", "c1.remember": [{ month: 2, text: "Grandad died" }], "c1.proud": [{ did: "Got promoted" }], "c1.taught.1": "I need rest" };
  assert.deepEqual(rankConstellations(book(partOne)), none);
  assert.deepEqual(rankConstellations(book({ "c2.self.judge": "I walked away", "c2.self.judgeHead": "I was lost", "c2.self.judgeFriend": "You were grieving", "c2.others.hidden": "I feel alone" })), none);

  // Arbor never chooses for them.
  assert.equal(chosenConstellation(book({ "c2.values": ["Adventure"] })), undefined);
  assert.equal(chosenConstellation(book({ "mark.c2": "kite" }))?.id, "kite");
  // Each says what a person did, so it follows "This year you".
  for (const c of CONSTELLATIONS) assert.match(c.line, /^[a-z][^.!]+$/, c.id);
});

test("the stars are what they value: every name on the page, and clear of the others", async () => {
  const { CONSTELLATIONS } = await import("./constellations.ts");
  const { SKY_W, nameWidth, skyFor } = await import("./sky.ts");
  const mine = [["Adventure", "Ambition", "Growth", "Health", "Being there"], ["Making a difference", "Independence", "Creativity", "Friendship", "Community"], ["Calm", "Home", "Fun"], ["Being someone they can count", "Making a difference", "Independence", "Creativity", "Being there"]];
  for (const size of [19, 26]) for (const values of mine) for (const id of [undefined, ...CONSTELLATIONS.map((c) => c.id)]) {
    const s = skyFor(book({ "c2.values": values, "c2.more": values[1], "mark.c2": id }), size);
    const at = `${id} ${size} ${values[0]}`;
    assert.deepEqual(s.stars.map((x) => x.name), values, at);
    assert.deepEqual(s.stars.filter((x) => x.faint).map((x) => x.name), [values[1]], at);
    assert.ok(s.stars.every((x, i) => !i || x.r < s.stars[i - 1].r), at);
    if (id) assert.equal(s.stars.length + s.others.length, s.shape!.stars.length, at);
    const box = s.stars.map((x) => [x.tx - nameWidth(x.name, size) / 2, x.ty - size / 2, x.tx + nameWidth(x.name, size) / 2, x.ty + size / 2]);
    box.forEach((p, i) => {
      assert.ok(p[0] >= 8 && p[2] <= SKY_W - 8, `${at}: ${values[i]} runs off the page`);
      box.slice(0, i).forEach((q, k) => assert.ok(p[0] >= q[2] || p[2] <= q[0] || p[1] >= q[3] || p[3] <= q[1], `${at}: ${values[i]} over ${values[k]}`));
    });
  }
});

test("Part II can be finished from its last page of writing, with the night sky still to come", () => {
  assert.equal(lastToWrite("c2"), 15);
  assert.deepEqual(CHAPTERS.map((c) => c.pages[0]), [3, 11, 18, 20, 23, 26, 32]);
  CHAPTERS.slice(1).forEach((c, i) => assert.equal(c.pages[0], CHAPTERS[i].pages[1] + 1));
  let b = dryChapter(book({ "c1.name.title": "The quiet year" }), "c1", DEC);
  b = withMark(b, 14);
  assert.equal(finishes(b, placeAt("portrait", [11])!), undefined);
  b = withMark(b, 15);
  assert.equal(waits(b, "portrait"), false);
  assert.equal(finishes(b, placeAt("portrait", [11])!), "c2");
  assert.equal(finishes(set(b, "c2.portrait", "calm"), placeAt("finish.c2", [17])!), "c2");
});

test("chapters open in order, but never shut someone out of their own writing", () => {
  const open = (b: Book) => CHAPTER_IDS.filter((c) => chapterOpen(b, c)).join(" ");
  let b = book();
  assert.equal(open(b), "c1");
  b = dryChapter(b, "c1", DEC);
  assert.equal(open(b), "c1 c2");
  assert.equal(open({ ...b, answers: { "c6.plan.0.why": "slowing down" } }), "c1 c2 c6");
  assert.equal(canSeal(b), false);
  for (const c of CHAPTER_IDS) b = dryChapter(b, c, DEC);
  assert.equal(canSeal(b), true);
  assert.equal(canSeal(seal(b, DEC)), false);
  assert.equal(open(seal(book(), DEC)), CHAPTER_IDS.join(" "));
});

test("a line takes what its space holds and no more, however it arrives", () => {
  const b = book();
  const room = (t: string) => leftAt(b, "c1.people.0.name", t);
  let typed = "";
  for (const c of "Everyone at the allotment who turned up in the rain that one Sunday in March, and the dog") typed = take(typed, typed + c, room).text;
  const pasted = take("", "Everyone at the allotment who turned up in the rain that one Sunday in March, and the dog", room);
  assert.ok(typed.length > 30 && typed.length < 80, typed);
  assert.ok(room(typed) >= 0 && room(typed) < 4);
  assert.ok(room(pasted.text) >= 0 && pasted.text.length > 30);
  assert.equal(pasted.caret, pasted.text.length);
  // In the middle, what's after it stays, and the pen stays with what they added.
  const mid = take(typed, `Everyone else ${typed.slice(9)}`, room);
  assert.ok(mid.text.endsWith(typed.slice(9)));
  assert.ok(mid.caret! < 16);
  // Capitals take more room than small letters.
  assert.ok(room("MMMMMMMMMM") < room("nnnnnnnnnn"));
});

test("a line already too long can be cut down, but not added to", () => {
  const b = book();
  const room = (t: string) => leftAt(b, "c1.little.mornings.better", t);
  const long = "the first coffee before anyone else is up ".repeat(12);
  assert.ok(room(long) < 0);
  assert.equal(take(long, `${long}x`, room).text, long);
  assert.equal(take(long, long.slice(0, -5), room).text, long.slice(0, -5));
  const shown = clip(long, spaceFor("c1.little.mornings.better"));
  assert.ok(shown.endsWith("…") && left(shown, spaceFor("c1.little.mornings.better")) >= 0);
});

test("a month leaves room for being called quiet, and counts its list as it runs on", () => {
  const path = "c1.months.0.text";
  assert.ok(leftAt(book(), path, "Went to Cape Town\nRan Hoka Half") > 100);
  assert.ok(leftAt(book(), path, "Ran Hoka Half\n".repeat(30)) < 0);
  // A photo takes some of the width.
  const photo = book({ "c1.months": [{ text: "", photo: "p" }] });
  assert.ok(leftAt(photo, path, "Ran Hoka Half") < leftAt(book(), path, "Ran Hoka Half") - 80);
});

test("writing beside a crossed-out line always shows whole, and some of the old one with it", () => {
  const s = spaceFor("c1.hard.what");
  const b = book();
  const fill = (from: string, crossing: boolean) => { let t = ""; for (const c of from.repeat(20)) t = take(t, t + c, (x) => leftAt(b, "c1.hard.what", x, crossing)).text; return t; };
  const was = fill("waiting for news from the hospital ", false);
  const now = fill("the weeks it took to hear anything ", true);
  const [old, line] = beside(was, now, s);
  assert.equal(line, now);
  assert.ok(old.length > 3 && left(`${old} ${line}`, s) >= 0, old);
});

test("the book folds into a booklet: every page once, facing the right one, and the map whole in the middle", () => {
  const n = LAST_PAGE + 1;
  assert.equal(n, 38);
  const sides = bookletSides(n);
  // Two blank pages make up the last sheet: they're a pair just inside the back cover, so nothing else moves.
  assert.deepEqual(sides.slice(0, 4), [[38, 1], [2, null], [null, 3], [4, 37]]);
  assert.deepEqual(sides.at(-1), [20, 21]);
  assert.deepEqual(sides.flat().filter((x) => x !== null).sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i + 1));
  assert.ok(sides.every(([l, r]) => (l ?? 0) % 2 === 0 && (r ?? 1) % 2 === 1));
  // Flipped on the short edge, what's behind each page is the one before or after it. Even pages stay on the left.
  const even = bookletSides(40);
  assert.deepEqual(even.slice(0, 4), [[40, 1], [2, 39], [38, 3], [4, 37]]);
  for (let i = 0; i < even.length; i += 2) { assert.equal(even[i + 1][0], even[i][1]! + 1); assert.equal(even[i + 1][1], even[i][0]! - 1); }
});

test("the calendar opens Part VI: three months to a page, whose birthdays and what else is fixed, each asked once", () => {
  const on = (n: number) => PLACES.filter((p) => p.page === n && p.k.startsWith("held.")).map((p) => p.k);
  assert.deepEqual([26, 27, 28, 29].map(on), [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]].map((m) => m.map((i) => `held.${i}`)));
  assert.equal(26 % 2, 0); // it opens on a left page, so half the year shows at once
  const b = book({ "c6.dates": [{ date: "2027-05-28", to: "2027-05-31", label: "Barcelona", mark: "plane" }, { date: "2027-05-08", label: "" }, { date: "2027-09-12", label: "Dad", mark: "cake" }] });
  assert.deepEqual(heldIn(b, 4).map(heldDays), ["8", "28–31"]);
  // From any month, on is the same way: the birthdays, then the other dates, then their three.
  const next = (k: string) => placeAfter(b, PLACES.find((p) => p.k === k)!)!.k;
  assert.deepEqual(["born", "born.8", "held.0", "held.8"].map(next), ["held.0", "held.0", "three", "three"]);
  assert.deepEqual([placeAt("born", [26])!.empty(book()), placeAt("born", [26])!.empty(b), placeAt("held.0", [26])!.empty(b)], [true, false, false]);
  assert.equal(emptyOn({ ...book({ "c6.x": 1 }), dry: {} }, [28, 29]), undefined);
  // A few days go in their own calendar as one thing, up to the end of the last. A day with nothing by it doesn't. A birthday says whose.
  const dates = plannerDates(b, DEC).filter((d) => d.kind === "date");
  assert.deepEqual(dates.map((d) => [d.date, d.to, d.title]), [["2027-05-28", "2027-05-31", "Barcelona"], ["2027-09-12", undefined, "Dad’s birthday"]]);
  assert.match(icsFile(b, DEC), /DTSTART;VALUE=DATE:20270528\r\nDTEND;VALUE=DATE:20270601/);
  // Dates written when they were in the last part come with them, and one from before there were marks still gets its own.
  const old = normalise(book({ "c7.dates.extra": [{ date: "2027-04-02", label: "Mum’s birthday" }, { date: "2027-04-20", label: "Walk with Dad", later: true }, { date: "2027-04-09", label: "Dentist" }] }));
  assert.deepEqual([heldIn(old, 3).map((d) => [markOf(d), onDay(d), dateTitle(d)]), old.answers["c7.dates.extra"]], [[["cake", "Mum", "Mum’s birthday"], ["flag", "Dentist", "Dentist"], ["boot", "Walk with Dad", "Walk with Dad"]], undefined]);
  assert.deepEqual(peopleNamed(book({ "c4.date.people": [{ name: "Dad", age: "60" }, { name: "" }], "c1.people": [{ name: "dad" }, { name: "Ellie" }] })), ["Dad", "Ellie"]);
});

test("Britain's calendar has the days people plan around, which can be taken out, and no day has two names", () => {
  const plan = (c: string, y: number) => printedDays(c, y).flatMap((m, i) => m.filter((p) => p.id).map((p) => `${p.id} ${i + 1}/${p.day}`)).join(", ");
  assert.equal(plan("GB-EAW", 2027), "pancake 2/9, valentine 2/14, mother 3/7, easter 3/28, father 6/20, halloween 10/31, bonfire 11/5, eve 12/24, newyear 12/31");
  assert.equal(plan("FR", 2027) + plan("US", 2027), "");
  for (const { id } of COUNTRIES) for (let y = 2026; y < 2036; y++) for (const m of printedDays(id, y)) {
    assert.equal(new Set(m.map((p) => p.day)).size, m.length);
    assert.ok(m.every((p) => p.name && (p.short ?? p.name).length <= 18), `${id} ${y}`);
  }
  const names = (b: Book, m: number) => printed(b)[m].map((p) => p.name);
  const b = book({ "c6.country": "GB-EAW", "c6.off": ["mother"] });
  assert.deepEqual([names(b, 2), names(book({ "c6.country": "GB-EAW" }), 2)[0]], [["Good Friday", "Easter Sunday", "Easter Monday"], "Mother’s Day"]);
  assert.deepEqual(printed(book({ "c6.country": "none" })), []);
});

test("holidays are worked out from each country's rules, and a country we don't have gets none", () => {
  const days = (c: string, y = 2027) => holidays(c, y).flatMap((m, i) => m.map((d) => `${i + 1}/${d}`)).join(" ");
  // Against gov.uk's published dates for 2027, with Christmas and Boxing Day themselves as well as the days given for them.
  assert.equal(days("GB-EAW"), "1/1 3/26 3/29 5/3 5/31 8/30 12/25 12/26 12/27 12/28");
  assert.equal(days("GB-SCT"), "1/1 1/2 1/4 3/26 5/3 5/31 8/2 11/30 12/25 12/26 12/27 12/28");
  assert.equal(days("GB-NIR"), "1/1 3/17 3/26 3/29 5/3 5/31 7/12 8/30 12/25 12/26 12/27 12/28");
  assert.equal(days("IE"), "1/1 2/1 3/17 3/29 5/3 6/7 8/2 10/25 12/25 12/26");
  // New Year's Day 2028 is a Saturday, so it's taken on the last day of 2027.
  assert.equal(days("US"), "1/1 1/18 2/15 5/31 6/18 6/19 7/4 7/5 9/6 10/11 11/11 11/25 12/24 12/25 12/31");
  assert.equal(days("CA"), "1/1 3/26 5/24 7/1 9/6 9/30 10/11 11/11 12/25 12/26");
  assert.equal(days("AU"), "1/1 1/26 3/26 3/29 4/25 12/25 12/26 12/27 12/28");
  assert.equal(days("NZ"), "1/1 1/2 1/4 2/6 2/8 3/26 3/29 4/25 4/26 6/7 6/25 10/25 12/25 12/26 12/27 12/28");
  assert.equal(days("ZA"), "1/1 3/21 3/22 3/26 3/29 4/27 5/1 6/16 8/9 9/24 12/16 12/25 12/26 12/27");
  assert.equal(days("FR"), "");
  assert.deepEqual([2024, 2025, 2026, 2028].map((y) => { const e = easter(y); return `${e.getMonth() + 1}/${e.getDate()}`; }), ["3/31", "4/20", "4/5", "4/16"]);

  assert.equal(countryFrom("Europe/London", "en-US"), "GB-EAW");
  assert.equal(countryFrom("Asia/Bangkok", "en-GB"), "GB-EAW");
  assert.equal(countryFrom("America/New_York", "en-GB"), "US");
  assert.equal(countryFrom("Europe/Paris", "fr-FR"), "");
  assert.equal(countryFrom("Europe/Berlin", "en-US"), ""); // an American browser says nothing about where they are
  assert.equal(countryOf(book({ "c6.country": "GB-SCT" }))!.name, "Scotland");
  assert.equal(countryOf(book({ "c6.country": "none" })), undefined);
});

test("what their proud things show them is a list, and older books keep what they wrote", () => {
  const b = book({ "c1.proudSays": "I keep going\nI can do hard things", "c1.proud": [{ did: "Did the marathon. I don’t give myself enough credit" }] });
  assert.deepEqual(aboutMe(b), ["I keep going", "I can do hard things"]);
  const old = book({ "c1.proud": [{ did: "kept going", took: "patience" }], "c1.proudSays": "brave" });
  const place = PLACES.find((p) => p.k === "proudSays")!;
  assert.deepEqual(aboutMe(old), ["brave"]);
  assert.equal(place.empty(old), false);
  assert.equal(place.empty(book()), true);
  assert.ok(leftAt(old, "c1.proud.0.did", "kept going") < leftAt(b, "c1.proud.0.did", "kept going"));
});

test("the one value they want more of becomes a goal they could choose", () => {
  const b = book({ "c2.values": ["Family", "Courage"], "c2.more": "Family", "c2.moreLooks": "seeing Dad once a month. Even for an hour." });
  assert.deepEqual(goalOptions(b)[0], { title: "Seeing Dad once a month", tag: "People" });
  assert.equal(moreOf(set(b, "c2.values", ["Courage"])), ""); // no longer ringed
  assert.equal(goalOptions(set(b, "c2.values", ["Courage"])).length, 0);
  const at = (x: Book, k: string) => PLACES.filter((p) => p.page === 12 && (p.exists?.(x) ?? true) && p.k.startsWith(k)).length;
  assert.deepEqual([at(b, "more"), at(b, "lived")], [1, 0]);
  const old = book({ "c2.values": ["Family", "Courage"], "c2.lived.Family.yes": "Sundays" });
  assert.equal(livedBefore(old), true);
  assert.deepEqual([at(old, "more"), at(old, "lived")], [0, 2]);
});

test("the harder things are asked about in fewer, deeper questions, and older books keep theirs", () => {
  const at = (x: Book) => PLACES.filter((p) => (p.page === 8 || p.page === 9) && (p.exists?.(x) ?? true)).map((p) => p.k);
  assert.deepEqual(at(book()), ["living", "lifted", "wore", "hardest.what", "hardest.friend"]);
  const b = book({ "c1.lifted.what": "coffee on the step\nwalks with Joe", "c1.wore.what": "work after hours, because I can’t say no\nBecause of the trains\nnot enough sleep", "c1.living.money.felt": "Hard", "c1.hard.what": "the move" });
  assert.equal(listedBefore(b), false); // the rings and what happened are on both
  assert.deepEqual(littleBetter(b).map((l) => l.t), ["coffee on the step", "walks with Joe"]);
  // Page 20 has room for the thing, not the reason.
  assert.deepEqual(littleWorse(b).map((l) => l.t), ["work after hours", "Because of the trains", "not enough sleep"]);
  for (const k of ["c1.little.Work.better", "c1.living.money.a1", "c1.hard.helped"]) {
    const old = book({ [k]: "yes", "c1.hard.what": "the move" });
    assert.equal(at(old).length, 15);
    assert.ok(leftAt(old, "c1.hard.what", "the move") < leftAt(b, "c1.hard.what", "the move"));
  }
});

test("the hard parts stay on their page: nothing quotes, weighs or picks from them, and they can be left out of print", async () => {
  const { rankConstellations } = await import("./constellations.ts");
  const rest = { "c1.name.title": "The quiet year", "c2.values": ["Family"], "c1.wore.what": "work after hours" };
  const words = "I lost someone, was in hospital, moved house and changed job. I grew.";
  const b = book({ ...rest, "c1.hard.what": words, "c1.hard.friend": words });
  assert.deepEqual(rankConstellations(b), rankConstellations(book(rest)));
  assert.deepEqual([goalOptions(b), sceneOptions(b)], [goalOptions(book(rest)), sceneOptions(book(rest))]);

  const out = withoutHardParts(b);
  assert.equal(wroteHardParts(b), true);
  assert.equal(wroteHardParts(out), false);
  assert.equal(out.answers["c1.wore.what"], "work after hours");
  assert.equal(b.answers["c1.hard.what"], words); // only the printed copy
  // An older book keeps its older page, with those lines blank.
  assert.equal(listedBefore(withoutHardParts(book({ "c1.hard.helped": "talking to Mum" }))), true);
});

test("a part is finished in one place: the line that heads it, or its box if that's already written", () => {
  const box = placeAt("finish.c1", [10])!, name = placeAt("name", [3])!, last = placeAt("taught.2", [10])!;
  let b = withMark(book(), 10);
  // The last answer and the box both lead to the name, and only the name can finish the part.
  assert.deepEqual([placeAfter(b, last)!.k, placeAfter(b, box)!.k], ["name", "name"]);
  assert.deepEqual([finishes(b, last), finishes(b, box), finishes(b, name)], [undefined, undefined, "c1"]);
  // Not before they've reached the part's last page.
  assert.equal(finishes(book({ "c1.name.title": "Early" }), name), undefined);
  b = set(b, "c1.name.title", "The quiet year");
  assert.equal(headLeft(b, "c1"), undefined);
  assert.deepEqual([placeAfter(b, last)!.k, finishes(b, box)], ["finish.c1", "c1"]);
  b = dryChapter(b, "c1", DEC);
  assert.deepEqual([finishes(b, box), finishes(b, name)], [undefined, undefined]);
  // The map, the board and the last part have no line at the front.
  assert.equal(finishes(book(), placeAt("finish.c5", [25])!), "c5");
  assert.equal(finishes(book(), placeAt("finish.c3", [19])!), "c3");
});

test("the moments beside the ring stay on their side, on the page, and apart", () => {
  const at = (...ms: (number | null)[]) => ringMoments(book({ "c1.remember": ms.map((month, i) => ({ month, text: `moment ${i}` })) }));
  assert.equal(at(null).length, 0);
  assert.deepEqual(at(0, 7, 10).map((m) => [m.month, m.right]), [[0, true], [10, false], [7, false]]);
  for (let x = 0; x < 12; x++) for (let y = 0; y < 12; y++) for (let z = 0; z < 12; z++) {
    const ms = at(x, y, z);
    for (const right of [true, false]) {
      const side = ms.filter((m) => m.right === right).map((m) => m.y).sort((p, q) => p - q);
      side.forEach((v, i) => assert.ok(v >= 15 && v <= 85 && (!i || v - side[i - 1] >= 30.9), `${x} ${y} ${z}: ${side}`));
    }
  }
});

test("each part's pill fills with the questions they've answered, and only finishing fills it", () => {
  let b = book();
  assert.equal(written(b, "c1"), 0);
  let was = 0;
  for (const [k, v] of [["c1.months", [{ text: "a" }, { text: "b" }]], ["c1.taught.1", "x"], ["c1.name.title", "y"]] as const) {
    b = set(b, k, v);
    assert.ok(written(b, "c1") > was && written(b, "c1") < 1);
    was = written(b, "c1");
  }
  assert.equal(written(b, "c2"), 0);
  assert.equal(written(dryChapter(b, "c1", DEC), "c1"), 1);

  // The pills are in order of size by questions, but the longest is never twice the shortest.
  const three = book({ "c6.three": [{ title: "a" }, { title: "b" }, { title: "c" }] });
  const n = (c: (typeof CHAPTERS)[number]) => PLACES.filter((p) => chapterOfPage(p.page) === c.id && (!p.aside || p.last) && !p.k.startsWith("finish.") && (!p.exists || p.exists(three))).length;
  const by = (f: (c: (typeof CHAPTERS)[number]) => number) => [...CHAPTERS].sort((x, y) => f(y) - f(x)).map((c) => c.id);
  assert.deepEqual(by((c) => LENGTHS[c.id]), by(n));
  assert.ok(Math.max(...Object.values(LENGTHS)) < 2 * Math.min(...Object.values(LENGTHS)));
});

test("what kept them from more of it comes back when a goal gets hard, as much as there's room for", () => {
  const b = book({ "c2.values": ["Adventure"], "c2.more": "Adventure", "c2.moreKept": "I kept putting work first because it felt safer. Then the year had gone." });
  const room = (n: number) => (t: string) => t.length <= n;
  assert.equal(keptFrom(b, room(100)), "I kept putting work first because it felt safer. Then the year had gone");
  assert.equal(keptFrom(b, room(50)), "I kept putting work first because it felt safer");
  assert.equal(keptFrom(b, room(30)), "I kept putting work first");
  assert.equal(keptFrom(b, room(5)), "");
  assert.equal(keptFrom(book(), room(100)), "");
});

test("Part II looks inward, then from outside, then at who they want to be, and older answers keep their questions", () => {
  const on = (b: Book, n: number) => PLACES.filter((p) => p.page === n && (!p.exists || p.exists(b))).map((p) => p.k);
  assert.deepEqual(on(book(), 13), ["self.judge", "self.judgeHead", "self.judgeFriend", "self.well", "self.wellHead", "self.wellSays", "self.notice"]);
  assert.deepEqual(on(book(), 14), ["others.come", "others.who", "others.thank", "others.tease", "others.hidden", "others.said"]);
  assert.deepEqual(on(book(), 15), ["room.close", "room.work", "room.when", "known.how"]);
  assert.deepEqual(on(book({ "c2.known.work": "Being fair" }), 15), ["known.close", "known.work", "known.how"]);
  assert.deepEqual(on(book({ "c2.known.how": "Ring people back" }), 15)[0], "room.close");
  const old = book({ "c2.comeTo.friends": "big decisions" });
  assert.deepEqual(on(old, 14), ["come.message", "come.friends", "come.work", "come.easy"]);
  assert.deepEqual([cameBefore(old), strengths(old)], [true, ["Big decisions"]]);

  const b = book({ "c2.others.come": "They come to me for a plan\nAlways late", "c2.known.close": "Turning up", "c2.known.how": "say no to more work. Then ring people back." });
  assert.deepEqual(strengths(b), ["They come to me for a plan", "Always late"]);
  assert.deepEqual(saidOfMe(b), ["Turning up"]);
  assert.deepEqual(saidOfMe(book({ "c2.room.close": "They ring back", "c2.room.work": "They’re fair" })), ["They ring back", "They’re fair"]);
  assert.equal(goalOptions(b)[0].title, "Say no to more work");
});

test("what someone says when they ask can be written in until the book is sealed, and nothing waits for it", () => {
  const b = book({ "c2.others.come": "a plan", "c2.others.who": "Joe", "c2.others.thank": "listening", "c2.others.tease": "being late", "c2.others.hidden": "I worry" });
  const place = (k: string) => PLACES.find((p) => p.k === k)!;
  assert.equal(placeAfter(b, place("others.hidden"))?.k, "others.said");
  assert.equal(placeAfter(b, place("others.said"))?.k, "room.close");
  assert.equal(emptyOn({ ...b, dry: { c1: "2026-12-24" } }, [14, 15])?.k, "room.close");
  const done = dryChapter(b, "c2");
  assert.deepEqual([isDry(done, "c2.others.hidden"), isDry(done, "c2.others.said"), isDry(seal(done), "c2.others.said")], [true, false, true]);
});

test("what they judge themselves for is left out of print with the hard parts", () => {
  const b = book({ "c2.self.judge": "I snapped", "c2.self.judgeHead": "tired", "c2.self.judgeFriend": "you were tired", "c2.self.well": "I kept going", "c2.self.notice": "I need sleep" });
  assert.equal(wroteHardParts(b), true);
  const out = withoutHardParts(b);
  assert.deepEqual(["judge", "judgeHead", "judgeFriend", "well", "notice"].map((k) => current(out, `c2.self.${k}`)), ["", "", "", "I kept going", "I need sleep"]);
});

test("notes from when there were more pages of them are all kept on the first", () => {
  const b = normalise(book({ "notes.28": "one", "notes.30": "three" }));
  assert.equal(current(b, "notes.30"), "one\n\nthree");
  assert.deepEqual([b.answers["notes.28"], current(normalise(b), "notes.30")], [undefined, "one\n\nthree"]);
  assert.equal(normalise(book()).answers["notes.30"], undefined);
  assert.deepEqual(normalise(book({ "notes.30": "one", "notes.2": "two" })).answers, { "notes.30": "one\n\ntwo" });
  assert.deepEqual(normalise(book({ "notes.32": "three", "notes.31": "two", "notes.30": "one" })).answers, { "notes.30": "one\n\ntwo\n\nthree" });
  // One crossed out in a sealed book is still crossed out, and what was written first is still there.
  const c = normalise(cross(seal(book({ "notes.30": "one", "notes.31": "two" })), "notes.31", "too"));
  assert.deepEqual([c.crossings["notes.30"].original, current(c, "notes.30"), Object.keys(c.crossings)], ["one\n\ntwo", "one\n\ntoo", ["notes.30"]]);
  assert.deepEqual(normalise(c), c);
});

test("apps are only offered their own lines, plans ticked and who they are not, and never the hard parts", () => {
  const b = book({
    "c1.hard.what": "SECRET one", "c2.self.judge": "SECRET two", "c2.self.judgeHead": "SECRET three", "c2.self.well": "SECRET four", "c2.self.notice": "SECRET five", "c2.others.who": "SECRET six", "c2.others.thank": "SECRET six", "c2.others.tease": "SECRET six", "c2.others.hidden": "SECRET six", "c2.others.said": "SECRET six",
    "c1.months": [{ text: "SECRET seven" }], "c2.known.how": "SECRET eight", "c2.room.close": "SECRET eight", "c2.room.when": "SECRET eight", "c4.rest.moving.a1": "SECRET nine", "c4.done": [{ t: "SECRET nine", does: "SECRET nine" }], "c4.later": "SECRET nine", "notes.30": "SECRET ten",
    "c6.three": [RUN, READ], "c6.own": [RUN, CLIENTS], "c6.plan.0.start": "January", "c6.plan.0.dec": "I ran the Hoka 10k", "c7.plan.0.week": "Three runs", "c7.plan.0.days": ["Sat", "Tue"], "c7.first.0.step": "Parkrun", "c7.plan.0.least": "SECRET twelve", "c6.leave": [{ t: "SECRET eleven", when: "I’m tired", gave: "SECRET eleven", instead: "I'll read" }], "c6.first.day": "2027-01-02", "c6.first.what": "Ten pages", "c6.first.how": "SECRET thirteen",
    "c6.dates": [{ date: "2027-03-14", label: "Mum's birthday" }, { date: "2027-05-28", to: "2027-05-31", label: "Barcelona", mark: "plane" }, { date: "2027-06-01", label: "" }], "c6.room": [3], "c7.corner.name": "SECRET Joe",
    "c2.values": ["Calm"], "c1.lifted.what": "walks\nmusic", "c1.wore.what": "late work, because I can't say no", "c2.others.come": "a plan",
  });
  const groups = learnable(b);
  const at = (id: string) => groups.find((g) => g.id === id)?.lines.map((l) => l.text);
  assert.doesNotMatch(JSON.stringify(groups), /SECRET/);
  assert.deepEqual([at("three"), at("habits"), at("days")], [["Run a 10k", "Read twelve books"], ["When I’m tired, I'll read"], ["Mum’s birthday, 14 March", "Barcelona, 28 to 31 May"]]);
  assert.deepEqual(groups.flatMap((g) => (g.plan ? g.lines.map((l) => l.app) : [])).slice(-2), ["thrive", "wend"]);
  assert.deepEqual(groups[0].lines[0].more, ["From January, on Tue and Sat", "Most weeks: Three runs", "First: Parkrun", "By December: I ran the Hoka 10k"]);
  // Whatever would be sent is on the screen to be read first, and an unticked line is never in it.
  const plans = new Set(groups.filter((g) => g.plan).flatMap((g) => g.lines.map((l) => l.id)));
  const sent = passOn(b, plans);
  assert.deepEqual(sent.lines.map((l) => l.slot), [...plans]);
  assert.doesNotMatch(JSON.stringify(sent), /SECRET|late work|walks|Calm/);
  for (const l of groups.flatMap((g) => g.lines)) for (const own of Object.entries(l.gives).flatMap(([k, v]) => (["title", "by", "week", "first", "do", "when", "text"].includes(k) && typeof v === "string" ? [v] : []))) assert.ok([l.text, ...l.more].join("\n").includes(own), own);
  assert.deepEqual(passOn(b, new Set()).lines, []);
  assert.deepEqual(groups.filter((g) => !g.plan).map((g) => g.id), ["values", "lifts", "wears", "come"]);
  assert.deepEqual(at("wears"), ["late work"]);
  assert.deepEqual(learnable(book()), []);
  // Core's tests are to read this same file, so the two can't drift apart.
  const file = new URL("./fixtures/pass-on.json", import.meta.url);
  const all = { ...passOn(b, new Set(groups.flatMap((g) => g.lines.map((l) => l.id)))) };
  if (process.env.UPDATE_FIXTURE) writeFileSync(file, `${JSON.stringify(all, null, 2)}\n`);
  assert.deepEqual(all, JSON.parse(readFileSync(file, "utf8")));
  // Only the goals are sent for now, and Core's tests read a copy of this one.
  const goals = new URL("./fixtures/pass-on-goals.json", import.meta.url);
  const three = passOn(b, new Set(goalLines(b).map((l) => l.id)));
  if (process.env.UPDATE_FIXTURE) writeFileSync(goals, `${JSON.stringify(three, null, 2)}\n`);
  assert.deepEqual(three, JSON.parse(readFileSync(goals, "utf8")));
});

test("the hard part stays on its page: nothing quotes it, weighs it or picks from it", async () => {
  const { rankConstellations } = await import("./constellations.ts");
  const rest = { "c1.name.title": "The quiet year", "c2.values": ["Family"] };
  const words = "I lost someone, was in hospital, moved house and changed job. I grew.";
  const hard = Object.fromEntries(["what", "helped", "differently", "friend"].map((k) => [`c1.hard.${k}`, words]));
  assert.deepEqual(rankConstellations(book({ ...rest, ...hard })), rankConstellations(book(rest)));
});
const LIFE5 = {
  "c3.life.purpose": "Arbor as my living\nWork with people I like",
  "c3.life.health": "Run a marathon",
  "c3.life.connections": "Know Dad’s stories\nA family of my own",
};
const WORK = { title: "Arbor as my living", tag: "Work" }, MARATHON = { title: "Run a marathon", tag: "Moving" }, DAD = { title: "Know Dad’s stories", tag: "People" };
test("Part III is the map of their life: a bubble for each part of it across two pages, three to a part and two off each, no dates", () => {
  const on = (b: Book, n: number) => PLACES.filter((p) => p.page === n && (!p.exists || p.exists(b))).map((p) => p.k);
  const c3 = CHAPTERS.find((c) => c.id === "c3")!;
  assert.deepEqual(c3.pages, [18, 19]);
  assert.equal(c3.part, "Part III · What I want from life");
  // Health, Mind, People and Growth down the left page; Purpose, Money, Experiences and Organisation down the right.
  assert.deepEqual(on(book({}), 18).map((k) => MAP[Number(k.slice(5))].name), ["Health", "Mind", "People", "Growth"]);
  assert.deepEqual(on(book({}), 19).map((k) => MAP[Number(k.slice(5))]?.name ?? k), ["Purpose", "Money", "Experiences", "Organisation", "finish.c3"]);
  assert.equal(18 % 2, 0); // the spread opens on a left page, so both show at once
  // A book written before branches could branch reads as it did.
  const b = book(LIFE5);
  assert.deepEqual(branches(b, 0).map((h) => [h.t, h.off.length]), [["Arbor as my living", 0], ["Work with people I like", 0]]);
  assert.deepEqual(branches(b, 3), []);
  assert.deepEqual([MOST_HOPES, MOST_OFF], [3, 2]);
  // Any part can stay empty: Part III can be finished with nothing on the map.
  assert.equal(finishes(book(), placeAt("finish.c3", [19])!), "c3");
  // Finishing the map dries it, and leaves the next part open.
  const dry = dryChapter(b, "c3", DEC);
  assert.ok(isDry(dry, "c3.life.purpose") && !isDry(dry, "c4.scene.see"));
});
test("a branch of the map can branch, and clearing one never takes another with it", () => {
  const health = 1;
  let b = putBranches(book(), health, kept([], { i: health, h: 0 }, "Running"));
  b = putBranches(b, health, kept(branches(b, health), { i: health, h: 0, o: 0 }, "Sub-18 5k"));
  b = putBranches(b, health, kept(branches(b, health), { i: health, h: 1 }, " Still be\tsurfing  at sixty "));
  assert.equal(b.answers["c3.life.health"], "Running\n\tSub-18 5k\nStill be surfing at sixty");
  const all = branches(b, health);
  assert.deepEqual(all.map((h) => [h.t, h.off.map((o) => o.t)]), [["Running", ["Sub-18 5k"]], ["Still be surfing at sixty", []]]);
  // Clearing "Running" would leave the 5k with nothing to hang from, so it stays until that's gone.
  assert.equal(kept(all, { i: health, h: 0 }, "")[0].t, "Running");
  assert.equal(kept(all, { i: health, h: 1 }, " ").length, 1);
  const bare = kept(all, { i: health, h: 0, o: 0 }, "");
  assert.deepEqual(kept(bare, { i: health, h: 0 }, "").map((h) => h.t), ["Still be surfing at sixty"]);
  assert.equal(all[0].off.length, 1); // what was there is never changed underneath them
  // Once it's dry, one line is crossed out and the rest stay as they were.
  const dry = cross(dryChapter(b, "c3", DEC), linePath(health, 1), "Sub-17 5k");
  assert.deepEqual(branches(dry, health)[0].off[0], { t: "Sub-17 5k", line: 1, was: "Sub-18 5k" });
  assert.deepEqual(branches(dry, health).map((h) => h.t), ["Running", "Still be surfing at sixty"]);
  // Part VI offers both, and one that branches off another says what it's part of.
  assert.deepEqual(choices(b, health).map((c) => [c.title, c.off.map((o) => o.title)]), [["Running", ["Running: Sub-18 5k"]], ["Still be surfing at sixty", []]]);
});
test("the whole map fits its page however much is on it, with nothing over anything else", () => {
  const fill = (hope: string, off: string): Hope[] => [0, 1, 2].map(() => ({ t: hope, line: 0, off: [0, 1].map(() => ({ t: off, line: 0 })) }));
  const four = (all: Hope[]) => [1, 3, 2, 4].map((i) => ({ i, all }));
  const clear = (parts: { i: number; all: Hope[] }[]) => {
    const l = layMap(parts);
    const boxes = l.parts.flatMap((p) => p.items);
    for (const [n, a] of boxes.entries()) {
      assert.ok(a.x + a.w <= 522 && a.y - a.tall / 2 >= 145 && a.y + a.tall / 2 <= 700, `${a.t} is on the paper`);
      for (const c of boxes.slice(n + 1)) assert.ok(a.x >= c.x + c.w || c.x >= a.x + a.w || Math.abs(a.y - c.y) >= (a.tall + c.tall) / 2 - 0.01, `${a.t} is clear of ${c.t}`);
    }
    return l;
  };
  assert.equal(clear(four([])).font, 17);
  assert.equal(clear(four([{ t: "Running", line: 0, off: [{ t: "Sub-18 5k", line: 1 }] }])).font, 17);
  assert.ok(clear(four(fill("Get to know Japan", "Speak it well"))).fits);
  // Every place on it, with a line as long as it takes. No part is ever left with no room because of the others.
  const HOPES = ["Be someone my friends ring first", "Something I want for many years", "Still be surfing when I am sixty"], OFF = ["Get to where it is easy", "A month there next April"];
  for (const h of HOPES) for (const o of OFF) {
    assert.ok(h.length <= LETTERS.hope && h.length > LETTERS.hope - 3 && o.length <= LETTERS.off && o.length > LETTERS.off - 3);
    assert.ok(clear(four(fill(h, o))).fits, `${h}, ${o}`);
    assert.ok(roomFor(four(fill(h, o)), { i: 4, h: 2, o: 1 }, o) >= 0);
  }
  // One of all wide letters is held back by the page, not cut off.
  const all = four(fill(HOPES[0], OFF[0]));
  assert.equal(roomFor(all, { i: 4, h: 2 }, "W".repeat(LETTERS.hope)), -1);
  assert.ok(roomFor(four([]), { i: 1, h: 0 }, "x".repeat(LETTERS.hope + 1)) < 0);
});
test("Part IV pictures their life in five years, a day in it, and a letter back that ends on one line", () => {
  const on = (n: number) => PLACES.filter((p) => p.page === n).map((p) => p.k);
  assert.deepEqual(CHAPTERS.find((c) => c.id === "c4")!.pages, [20, 22]);
  assert.deepEqual(on(20), ["scene.purpose", "scene.hour", "date", "scene.people", "scene.last", "later"]);
  assert.deepEqual(on(21), ["scene.body", "list", "weekday.morning", "weekday.daytime", "weekday.evening", "weekday.night", "start"]);
  assert.deepEqual(on(22), ["letter", "letter.worry", "letter.advice", "sentence", "finish.c4"]);
  // That life is pictured before a day of it is asked for.
  assert.equal(placeAfter(book(), placeAt("list", [21])!)!.k, "weekday.morning");
  assert.equal(PLACES.find((p) => p.k === "sentence")!.last, true);
  for (const k of ["purpose", "hour", "people", "last"]) assert.equal(spaceIn(book(), `c4.scene.${k}`).w, 435);
});
test("each part of the life they picture starts from hopes on their map, and the day from both", () => {
  const b = book({ "c3.life.health": "Running\n\tSub-18 5k", "c3.life.purpose": "Arbor as my living" });
  assert.deepEqual(pictured(b), []);
  const got = set(set(b, "c4.got.body", ["Running: Sub-18 5k", "Not on it now", "One too many"]), "c4.got.list", ["Swim in the sea in January"]);
  assert.deepEqual(pictured(got).map((g) => [g.name, g.i < 0]), [["Running: Sub-18 5k", false], ["Not on it now", true], ["Swim in the sea in January", true]]);
  assert.deepEqual([pictured(got, "body").length, pictured(got, "purpose").length], [2, 0]);
  // Every part of the map is in one of the four, so any hope can have happened.
  assert.deepEqual(THEN.flatMap((t) => [...t.from]).sort(), MAP.map((m) => m.id).sort());
  // Two of ordinary length are full size beside the part's name.
  assert.equal(bubbled(["Know Dad’s stories", "A home friends drop in on"], 345), 14.5);
  // Two as long as a hope can be still go on whole.
  const long = "Still be surfing when I am sixty";
  assert.equal(long.length, LETTERS.hope);
  assert.ok(lay(long, Infinity).most * bubbled([long, long], 345) * 2 / 0.985 + 4 * BUBBLE.pad + 6 + BUBBLE.gap <= 345);
});
test("one part of that day can start this year, and comes back when they choose their three", () => {
  const start = placeAt("start", [21])!;
  const b = book({ "c4.weekday.morning.text": "A run by the river" });
  assert.deepEqual([start.empty(book()), start.empty(b), start.empty(set(b, "c4.start", "morning"))], [false, true, false]);
  assert.deepEqual([couldStart(b), couldStart(set(b, "c4.start", "morning")), couldStart(set(b, "c4.start", "evening"))], ["", "A run by the river", ""]);
});
test("what they didn't want to leave until later waits for a day in the year, and then it's let go", () => {
  const b = book({ "c4.later": "Ask Dad about his twenties while I still can", "c6.dates": [{ date: "2027-04-03", label: "Mum’s birthday" }] });
  assert.equal(waiting(b), "Ask Dad about his twenties while I still can");
  assert.equal(waiting(book()), "");
  // By a day it's as much as the line holds, and never left hanging on a small word.
  const label = forDay(waiting(b));
  assert.ok(waiting(b).startsWith(label) && label === "Ask Dad about his twenties" && label.length <= DAY.most! && !/ (while|I|his|about)$/.test(label), label);
  assert.equal(forDay("see Mum more"), "See Mum more");
  const dated = set(b, "c6.dates", [...held(b), { date: "2027-04-17", label, later: true }]);
  assert.equal(waiting(dated), "");
  assert.deepEqual(heldIn(dated, 3).map((d) => d.label), ["Mum’s birthday", label]);
  assert.equal(waiting(normalise(dated)), "");
});
test("a bookmark from before two pages came out of Part IV stays with its page", () => {
  const at = (v: number, p: string | null) => normalise({ ...book(), v, at: p }).at;
  assert.deepEqual(["p3", "p20", "p21", "p22", "p23", "p24", "p25", "p31", "p39"].map((p) => at(1, p)), ["p3", "p20", "p21", "p21", "p22", "p22", "p23", "p31", "p37"]);
  assert.deepEqual([at(2, "p29"), at(1, null), at(1, "c2.values")], ["p31", null, "c2.values"]);
  // The second time, it was the first week, across my life and a page of notes that went.
  assert.deepEqual(["p31", "p33", "p34", "p35", "p36", "p37", "p38"].map((p) => at(2, p)), ["p33", "p35", "p35", "p36", "p36", "p37", "p38"]);
  // The third, the calendar grew by two pages and the notes by two.
  assert.deepEqual(["p26", "p27", "p28", "p33", "p34", "p35"].map((p) => at(3, p)), ["p26", "p28", "p30", "p35", "p36", "p37"]);
  // Then the notes went back to one.
  assert.deepEqual(["p35", "p36", "p37", "p38", "p39"].map((p) => at(4, p)), ["p35", "p36", "p36", "p36", "p37"]);
  const once = normalise({ ...book(), v: 1, at: "p31" });
  assert.equal(normalise(once).at, "p31", "it's only moved the once");
});
test("Part VI ends on what makes room, and Part VII works back to a week and the hard days", () => {
  // A hope becomes a goal with the name it has on the map, and keeps its part of life.
  const b = chooseThree(book(LIFE5), [WORK, DAD]);
  assert.deepEqual([...goals(b), undefined].map(areaOf), ["Purpose", "People", ""]);

  const on = (n: number) => PLACES.filter((p) => p.page === n && !p.aside && (!p.exists || p.exists(b))).map((p) => p.k);
  assert.deepEqual(on(30), ["three", "dec.0", "mine.0", "dec.1", "mine.1", "pick.2"]);
  // One thing goes. An older book's second one is still there.
  assert.deepEqual(on(31), ["leave.0", "finish.c6"]);
  assert.ok(placeAt("leave.1", [31])!.exists!(book({ "c6.leave": [{ t: "late nights" }, { t: "one more episode" }] })));
  assert.deepEqual([on(34), on(35)], [["days.0", "days.1", "tues"], ["least.0", "least.1", "who", "said", "finish.c7"]]);
  // "2027 is for" is gone (Vince, 26 Dec), so leaving something is the last thing in the part.
  assert.ok(!PLACES.some((p) => p.last && chapterOfPage(p.page) === "c6"));
  assert.equal(placeAfter(b, placeAt("leave.0", [31])!)!.k, "finish.c6");
  assert.ok(placeAt("days.1", [34])!.empty(b) && !placeAt("days.1", [34])!.empty(set(b, "c7.plan.1.days", ["Sun"])));
});

test("an ordinary week is written on its days, and what has none yet waits under them", () => {
  const b0 = chooseThree(book(LIFE5), [WORK, DAD, MARATHON]);
  const blank = ordinaryWeek(b0);
  assert.deepEqual([blank.days.flat(), blank.daily, blank.any.map((x) => x.k)], [[], [], ["days.0", "days.1", "days.2", "tues"]]);
  const b = Object.entries({
    "c7.plan.0.week": "Run three times, before work", "c7.plan.0.days": ["Sun", "Tue", "Thu"],
    "c7.plan.1.week": "Ring Dad", "c7.plan.1.days": ["Sun"], "c6.plan.0.start": "January", "c6.plan.1.start": "February",
    "c7.plan.2.week": "Ten minutes of stretches", "c7.plan.2.days": DAYS, "c7.tues": "Breakfast without my phone",
  }).reduce((x, [k, v]) => set(x, k, v), b0);
  const w = ordinaryWeek(b);
  assert.deepEqual(w.days.map((d) => d.map((x) => `${x.no} ${x.says}`)), [[], ["1 Run, before work"], [], ["1 Run, before work"], [], [], ["1 Run, before work", "2 Ring Dad"]]);
  // When it starts is said once, and not for January.
  assert.deepEqual(w.days.flat().map((x) => x.from), ["", "", "", "from February"]);
  assert.deepEqual([w.daily.map((x) => x.says), w.any.map((x) => [x.says, x.from])], [["Ten minutes of stretches"], [["Breakfast without my phone", "from my perfect day"]]]);
  // A goal with days and nothing written has its name.
  assert.equal(ordinaryWeek(set(b0, "c7.plan.0.days", ["Mon"])).days[0][0].says, goals(b0)[0].title);
  assert.deepEqual(ordinaryWeek(book()).any.map((x) => x.k), ["days.0", "tues"]);
});

test("a line on its days only loses a count that they already show", () => {
  assert.deepEqual([
    onItsDay("Run three times, before work", 3), onItsDay("Run 3 times a week", 3), onItsDay("Three times a week, swim", 3), onItsDay("Run twice a week, after work", 2), onItsDay("Call Mum once a week.", 1),
  ], ["Run, before work", "Run", "Swim", "Run, after work", "Call Mum."]);
  for (const [t, n] of [["Run three times, before work", 2], ["Read each page twice", 2], ["Once I'm up, stretch", 1], ["Three runs", 3], ["Three times a week", 3]] as const) assert.equal(onItsDay(t, n), t);
});

test("how they'll know it's a bad week is asked once there's someone to know", () => {
  const b = chooseThree(book(LIFE5), [WORK]);
  const sign = placeAt("sign", [35])!;
  assert.ok(!sign.exists!(b) && sign.exists!(set(b, "c7.corner.name", "Priya")));
  assert.equal(placeAfter(b, placeAt("who", [35])!)!.k, "said");
  assert.equal(placeAfter(set(b, "c7.corner.name", "Priya"), placeAt("who", [35])!)!.k, "sign");
  assert.ok(sign.exists!(set(b, "c7.sign", "I stop cooking"))); // written before there was anyone to name
});

test("that Tuesday comes back in pieces for the week, the part they said could start this year first", () => {
  const b = book({ "c4.weekday.morning.text": "Up before the alarm, a run by the river, and coffee on the way back. Slow", "c4.weekday.evening.text": "Someone round for food, phones in the other room", "c4.weekday.night.text": "Asleep" });
  assert.deepEqual(ofThatDay(b), { start: [], rest: ["Up before the alarm", "A run by the river", "Coffee on the way back", "Someone round for food", "Phones in the other room"] });
  const said = ofThatDay(set(b, "c4.start", "evening"));
  assert.deepEqual([said.start, said.rest.length], [["Someone round for food", "Phones in the other room"], 3]);
  assert.deepEqual(ofThatDay(book()), { start: [], rest: [] });
});

test("a path goes from the goal to one small step, and is asked for in that order", () => {
  const b = { ...chooseThree(book(LIFE5), [WORK, DAD, MARATHON]) };
  // Whenever it starts, a goal gets all three steps.
  for (const start of ["", "February", "September"]) assert.deepEqual(stops(set(b, "c6.plan.0.start", start), 0), ["dec", "way", "week", "first"]);
  const way: string[] = [];
  for (let p = placeAt("way.0", [32]); p && p.k !== "days.0"; p = placeAfter(b, p)) way.push(`${p.k} ${p.page}`);
  assert.deepEqual(way, [0, 1, 2].flatMap((i) => [`way.${i} 32`, `week.${i} 33`, `first.${i} 33`]));
  assert.equal(placeAt("dec.2", [32, 33], book())!.k, "dec.2");
  for (const s of ["way", "first"] as const) assert.equal(spaceIn(b, stopPath(0, s)).w, 205);
  // The goal is written on page 30, and has to fit here as well.
  assert.deepEqual([placeAt("dec.0", [30])!.aside, placeAt("dec.0", [32])!.aside, spaceIn(b, stopPath(0, "dec")).most], [undefined, true, 90]);
  // What it takes most weeks is written here, and page 34 only has its days left to ring.
  const said = set(b, "c7.plan.0.week", "Three runs");
  assert.ok(!placeAt("week.0", [33])!.empty(said) && placeAt("days.0", [34])!.empty(said));
  assert.equal(32 % 2, 0); // the paths open on a left page
});

test("a book finished with September and March on its paths keeps them, and one that isn't gets the new steps", () => {
  const b = set(chooseThree(book(LIFE5), [WORK, DAD]), "c7.plan.0.s1", "halfway");
  assert.deepEqual([stops(b, 0)[1], milestones(b, 1)], ["way", []]);
  const dry = { ...b, dry: { ...b.dry, c7: DEC.toISOString() } };
  assert.deepEqual([stops(dry, 0), stops(dry, 1)], [["dec", "s1", "s0", "first"], ["dec", "way", "week", "first"]]);
  assert.deepEqual([placeAt("s1.0", [32])!.exists!(dry), placeAt("s1.1", [32])!.exists!(dry), placeAt("way.0", [32])!.exists!(dry)], [true, false, false]);
});

test("a goal written as already done is told apart from one that finishes “This year I will”", () => {
  assert.deepEqual(["I’ve run the Bristol half", "I can swim", "Our kitchen’s done", "We moved"].map(saidAsDone), [true, true, true, true]);
  assert.deepEqual(["Run the Bristol half", "Invite Mum round", "Write my book", "Improve my Spanish"].map(saidAsDone), [false, false, false, false]);
});

test("something they were proud of comes back only beside a goal it goes with", () => {
  const proud = { "c1.proud": [{ did: "Looked after Mum when she was ill" }, { did: "Ran 5k without stopping" }, { did: "Asked for a pay rise and got it" }] };
  const goal = (title: string) => ({ title, tag: "" });
  const b = book({ ...proud, "c6.three": ["Old friends round for dinner", "Run a half marathon", "Work for myself"].map(goal) });
  assert.deepEqual([0, 1, 2].map((i) => proudFor(b, i)), ["", "Ran 5k without stopping", "Asked for a pay rise and got it"]);
  // What the goal means by December counts too, and nothing is said twice.
  assert.equal(proudFor(book({ ...proud, "c6.three": [goal("Get fit")], "c6.plan.0.dec": "I’ve run a 10k" }), 0), "Ran 5k without stopping");
  assert.deepEqual([0, 1].map((i) => proudFor(book({ ...proud, "c6.three": [goal("See Mum every month"), goal("Take Mum to Rome")] }), i)), ["Looked after Mum when she was ill", ""]);
  assert.deepEqual([proudFor(book(proud), 0), proudFor(book({ "c6.three": [RUN] }), 0)], ["", ""]);
  // Words that are in anything don't count, and nor does money that only sounds like a run.
  assert.deepEqual([alike("Kept going every week", "See friends every week"), alike("Saved 5k", "Run a 10k"), alike("Raised money for the hospice", "Win five clients")], [false, false, false]);
});

test("page 30 says how many happen, once Part VI is finished", () => {
  const some = (n: number) => book({ "c6.three": [RUN, READ, CLIENTS].slice(0, n) });
  assert.deepEqual([0, 1, 2, 3].map((n) => theyHappen(some(n))), Array(4).fill("In 2027, these three happen"));
  assert.deepEqual([1, 2, 3].map((n) => theyHappen(dryChapter(some(n), "c6"))), ["In 2027, this happens", "In 2027, these two happen", "In 2027, these three happen"]);
  assert.deepEqual([some(1), ...[1, 2, 3].map((n) => dryChapter(some(n), "c6"))].map(roomForThem), ["the three", "it", "the two", "the three"]);
});

test("each of the three has what they've got to help them and when it starts, and both go with it when the three change", () => {
  const [work, run, dad] = [WORK, MARATHON, DAD];
  const none = book(LIFE5);
  // Nothing's asked about a goal they haven't chosen.
  assert.equal(placeAfter(none, placeAt("three", [30])!)!.k, "leave.0");
  let b = chooseThree(none, [work, run]);
  // Each one is chosen, sized and given its reason before the next. A third is asked for, but nothing waits for it.
  const after = (k: string, x = b) => placeAfter(x, placeAt(k, [30])!)!.k;
  assert.deepEqual(["three", "dec.0", "mine.0", "dec.1", "mine.1", "pick.2"].map((k) => after(k)), ["dec.0", "mine.0", "dec.1", "mine.1", "pick.2", "leave.0"]);
  assert.deepEqual([after("mine.0", chooseThree(none, [work])), after("mine.2", chooseThree(none, [work, run, dad]))], ["pick.1", "leave.0"]);
  assert.ok(placeAt("pick.2", [30])!.later && placeAt("dec.0", [30])!.must === "write");
  // Two that swap take their own December lines with them.
  const said = set(b, "c6.plan.0.dec", "It pays the rent");
  assert.equal(chooseThree(said, [run, work]).answers["c6.plan.1.dec"], "It pays the rent");
  assert.ok(placeAt("mine.1", [30])!.empty(b));
  b = set(set(b, "c6.plan.1.why", "The half gets me halfway"), "c6.plan.1.start", "January");
  assert.ok(!placeAt("mine.1", [30])!.empty(b));
  // Taking the first out moves the second up, with its own reason and month.
  const up = chooseThree(b, [run]);
  assert.deepEqual([up.answers["c6.plan.0.why"], up.answers["c6.plan.0.start"], up.answers["c6.plan.1.why"]], ["The half gets me halfway", "January", undefined]);
  // Taken out and chosen again, it gets them back.
  const again = chooseThree(chooseThree(b, [work]), [work, dad, run]);
  assert.deepEqual([again.answers["c6.plan.2.why"], again.answers["c6.plan.2.start"], again.answers["c6.plan.1.start"]], ["The half gets me halfway", "January", undefined]);
  assert.equal(spaceIn(b, "c6.plan.0.why").n, 2);
});

test("finishing Part VI leaves the plan open: the paths, week and hard days are kept with Part VII, and older books' are moved", () => {
  const old = normalise(book({
    "c6.three": [RUN, READ], "c6.plan.0.why": "it can't wait", "c6.plan.0.dec": "a 10k", "c6.plan.1.days": ["Sun"],
    "c6.aside": [{ title: "x", answers: { "c6.plan.#.week": "client Fridays", "c6.plan.#.why": "now" }, crossings: {} }],
  }));
  assert.deepEqual([old.answers["c6.plan.0.dec"], old.answers["c7.plan.1.days"], old.answers["c6.plan.0.why"]], ["a 10k", ["Sun"], "it can't wait"]);
  // December was with the paths for a day. It's back with its goal, and so is one that was put aside or crossed out.
  const back = normalise({ ...book({ "c7.plan.1.dec": "ten books", "c6.aside": [{ title: "x", answers: { "c7.plan.#.dec": "swum" }, crossings: {} }] }), crossings: { "c7.plan.1.dec": { original: "six", text: "ten books" } } } as unknown as Parameters<typeof normalise>[0]);
  assert.deepEqual([back.answers["c6.plan.1.dec"], back.answers["c7.plan.1.dec"], Object.keys(back.crossings), (back.answers["c6.aside"] as { answers: object }[])[0].answers], ["ten books", undefined, ["c6.plan.1.dec"], { "c6.plan.#.dec": "swum" }]);
  assert.deepEqual(Object.keys((old.answers["c6.aside"] as { answers: object }[])[0].answers).sort(), ["c6.plan.#.why", "c7.plan.#.week"]);
  assert.deepEqual(normalise(old).answers, old.answers);
  const dry = dryChapter(old, "c6", DEC);
  assert.ok(isDry(dry, "c6.plan.0.why") && isDry(dry, "c6.leave.0.gave") && !isDry(dry, "c7.plan.0.s1"));
});

test("two things to leave at most, each with what it gave them", () => {
  const b = book({ "c6.leave": [{ t: "" }, { t: "late nights", gave: "quiet", instead: "read" }, { t: "a third" }] });
  assert.deepEqual(leaving(b).map((l) => l.t), ["", "late nights"]);
  assert.ok(placeAt("leave.0", [31])!.empty(b) && !placeAt("leave.1", [31])!.empty(b));
});

const FOUR = { "c5.four": ["Family", "Work I care about", "Health", "Adventure"] };
test("each of the three goes with one of the four they value, asked only when it isn't plain", () => {
  const b = book(FOUR);
  assert.deepEqual(["People", "Work", "Moving", "Spare time", "Little things", "Money"].map((t) => isFor(b, t)), [0, 1, 2, 3, undefined, undefined]);
  // Two that could fit is a question for them, and so is a book from before page 23 asked.
  assert.equal(isFor(book({ "c5.four": ["Family", "Friends"] }), "People"), undefined);
  assert.equal(isFor(book({}), "People"), undefined);
  const three = (...f: (number | undefined)[]) => chooseThree(b, f.map((four, i) => ({ title: `g${i}`, tag: "Work", four })));
  assert.deepEqual(leftOut(three(2, 2, 0)), ["Work I care about", "Adventure"]);
  assert.deepEqual(leftOut(three(2, -1, -1)), ["Family", "Work I care about", "Adventure"]);
  // Nothing's left out until all three are chosen and placed.
  assert.deepEqual([leftOut(three(2, 2)), leftOut(three(2, undefined, 0))], [[], []]);
});

const edges = (p: Piece) => [p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2];
const photos = (n: number, g = 0) => Array.from({ length: n }, (_, i) => ({ id: `k${g}-${i}`, kind: "photo" as const, photo: `p-${g}-${i}`, ...frameFor([4000, 3000, 1000][i % 3], [3000, 4000, 1000][i % 3]) }));

test("Part V opens on four things they value, and each has a place of its own", () => {
  let b = book({ "c2.values": ["Adventure", "Growth"] });
  assert.deepEqual(goodLife(b).slice(0, 4), ["Adventure", "Growth", "Family", "Friends"]);
  // Every word fits its card on one line, and Friends isn't offered as well as Friendship.
  assert.deepEqual(goodLife(book({})), GOOD_LIFE);
  assert.ok(!goodLife(book({ "c2.values": ["Friendship"] })).includes("Friends"));
  b = ["Family", " my garden ", "Family", "Health", "Adventure", "A fifth"].reduce(name, b);
  assert.deepEqual(four(b), ["Family", "My garden", "Health", "Adventure"]);
  // Taking one out leaves the others where they are, and the next one named goes in its place.
  assert.deepEqual(four(unname(b, "Family")), ["", "My garden", "Health", "Adventure"]);
  assert.deepEqual(four(name(unname(b, "Family"), "Friends")), ["Friends", "My garden", "Health", "Adventure"]);
  assert.equal(unname(name(book({}), "Home"), "Home").answers["c5.four"], undefined);
  assert.ok(fourLeft("Work I care about") > 0 && fourLeft("x".repeat(60)) < 0 && name(book({}), "x".repeat(60)).answers["c5.four"] === undefined);
  const on = (n: number) => PLACES.filter((p) => p.page === n).map((p) => p.k);
  assert.deepEqual([on(23), on(24), on(25)], [["four"], ["find.0", "find.1"], ["find.2", "find.3", "finish.c5"]]);
  const find = PLACES.find((p) => p.k === "find.0")!;
  assert.deepEqual([find.exists!(book({})), find.exists!(b), find.name!(b), find.empty(b), find.empty(addPieces(b, 0, photos(1)))], [false, true, "Family", true, false]);
});

test("each empty line on page 23 has an example, and never one they've chosen", () => {
  assert.deepEqual(fourLike(book({})).map((t) => t.split(":")[0]), ["Like family", "Like work I care about", "Like health", "Like adventure"]);
  const b = ["Adventure", "Family"].reduce(name, book({}));
  assert.deepEqual(fourLike(b).map((t) => t.split(":")[0]), ["", "", "Like health", "Like home"]);
  assert.deepEqual(fourLike(book(FOUR)), ["", "", "", ""]);
});

test("what they've written is offered to the one of the four it goes with", () => {
  const b = book({ ...FOUR, "c4.letter.advice": "Ring Dad on Sunday. Don’t wait for more time, because it never turns up.", "c4.scene.last": "Sunday lunch at mine", "c4.scene.body": "I run most mornings", "c4.weekday.morning.text": "Up early, then a run by the river and coffee on the way back." });
  assert.equal(goesWith(b, 0)[0], "Sunday lunch at mine");
  assert.deepEqual(goesWith(b, 2).slice(0, 2), ["I run most mornings", "Ring Dad on Sunday"]);
  assert.ok(goesWith(b, 2).includes("A run by the river") && !goesWith(b, 2).some((t) => /^because/i.test(t)));
  // Not once it's on the board under another of them.
  assert.ok(!goesWith(addPieces(b, 0, [{ id: "k1", kind: "note", text: "Ring Dad on Sunday" }]), 2).includes("Ring Dad on Sunday"));
});

test("the four cards never move, and what's added lands on its own without hiding the name", () => {
  assert.deepEqual(pieces(book(FOUR)), []);
  for (const g of [0, 1, 2, 3]) {
    const c = card(g);
    const all = pieces(addPieces(addPieces(book(FOUR), g, photos(5, g)), g, [{ id: "n", kind: "note", text: "Don’t wait for more time" }]));
    assert.equal(all.length, 6);
    for (const [i, p] of all.entries()) {
      const a = edges(p);
      assert.ok(p.p === c.p && p.g === g && a[0] >= c.x - 1 && a[2] <= c.x + c.w + 1 && a[1] >= c.y - 1 && a[3] <= c.y + c.h + 1, `${g} ${p.id}: ${a}`);
      assert.ok(a[3] < c.y + c.h / 2 - 20 || a[1] > c.y + c.h / 2 + 20, `${g} ${p.id} covers the name`);
      for (const q of all.slice(i + 1).map(edges)) assert.ok(a[2] <= q[0] + 1 || q[2] <= a[0] + 1 || a[3] <= q[1] + 1 || q[3] <= a[1] + 1, `${g} overlap`);
    }
    assert.ok(all[5].colour !== ["dark", "amber", "sage", "paper"][g] && tileSize(all[5].text!, all[5].w, all[5].h) > 8);
    // However many more, each can be seen to be picked up.
    const many = pieces(addPieces(book(FOUR), g, photos(16, g)));
    assert.equal(new Set(many.map((p) => `${p.x},${p.y}`)).size, 16);
  }
});

test("nothing on the board moves but what they move, and it's with whichever card it's put on", () => {
  let b = addPieces(addPieces(book(FOUR), 0, photos(4, 0)), 2, photos(3, 2));
  const at = (x: Book) => new Map(pieces(x).map((p) => [p.id, [p.p, p.x, p.y, p.w, p.h, p.r].join()]));
  const was = at(b);
  b = movePiece(b, "k0-1", { p: 1, x: 900, y: -50, r: 365 });
  const top = pieces(b).at(-1)!;
  assert.deepEqual([top.id, top.p, top.x, top.y, top.r, top.g], ["k0-1", 1, BOARD.right, BOARD.top, 5, 2]);
  const placed = at(b);
  for (const [k, v] of was) if (k !== "k0-1") assert.equal(placed.get(k), v);
  const more = changePiece(addPieces(b, 3, [{ id: "k9", kind: "photo", photo: "p-9", src: "pixabay-9", ...frameFor(4000, 3000) }]), "k9", { zoom: 99, ox: -20 });
  for (const [k, v] of placed) assert.equal(at(more).get(k), v);
  const added = pieces(more).find((p) => p.id === "k9")!;
  assert.deepEqual([added.p, added.g, added.zoom, added.ox], [1, 3, 12, 0]);
  assert.deepEqual(at(removePiece(more, "k9")), placed);
  // Calling one of the four something else, or taking it out, leaves the photos.
  assert.deepEqual(at(name(unname(more, "Family"), "Friends")), at(more));
  assert.equal(barest(more), 1);
});

test("a photo is resized by a corner and cropped by an edge, turned or not, and nothing else about it shifts", () => {
  const near = (a: number, b: number, why = "") => assert.ok(Math.abs(a - b) < 0.01, `${why} ${a} ${b}`);
  // Where a place on the frame is on the page: -1 to 1 each way from its middle.
  const spot = (p: Piece, sx: number, sy: number) => { const a = (p.r * Math.PI) / 180, x = (sx * p.w) / 2, y = (sy * p.h) / 2; return [p.x + x * Math.cos(a) - y * Math.sin(a), p.y + x * Math.sin(a) + y * Math.cos(a)]; };
  // Where the photo's own top left is on the page.
  const corner = (p: Piece) => { const s = behind(p); return spot(p, (s.x / p.w) * 2 - 1, (s.y / p.h) * 2 - 1); };
  for (const r of [0, 30, -100]) {
    const p: Piece = { id: "k", kind: "photo", photo: "p", p: 0, x: 250, y: 300, w: 150, h: 100, r, a: 1.5, zoom: 1, ox: 50, oy: 50 };
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const to = spot({ ...p, w: 300, h: 200 }, sx, sy);
      const q = { ...p, ...sizeTo(p, sx, sy, to[0], to[1]) };
      near(q.w / q.h, 1.5);
      spot(q, -sx, -sy).forEach((v, i) => near(v, spot(p, -sx, -sy)[i], "the far corner"));
      assert.ok(q.w > 200);
    }
    const [x, y] = spot(p, 0.2, 0);
    const c = { ...p, ...cropTo(p, 1, 0, x, y) };
    near(c.w, 90); near(c.h, 100);
    near(behind(c).w, 150); corner(c).forEach((v, i) => near(v, corner(p)[i], "the photo"));
    // From another edge too, then moved behind its frame, and never past the edge of the photo.
    const [x2, y2] = spot(c, 0, -0.5);
    const d = { ...c, ...cropTo(c, 0, -1, x2, y2) };
    near(d.h, 75); corner(d).forEach((v, i) => near(v, corner(p)[i], "the photo"));
    const s = behind({ ...d, ...slideIn(d, 900, 900) });
    assert.ok(s.x <= 0.01 && s.y <= 0.01 && s.x + s.w >= d.w - 0.01 && s.y + s.h >= d.h - 0.01);
    // All of it back, where it was.
    const u = { ...d, ...uncrop(d) };
    [u.x, u.y, u.w, u.h, u.zoom!].forEach((v, i) => near(v, [p.x, p.y, p.w, p.h, 1][i], "whole"));
    // An edge can't go past the photo, or past the other edge.
    const far = { ...p, ...cropTo(p, 1, 0, ...(spot(p, 9, 0) as [number, number])) }, tiny = { ...p, ...cropTo(p, 1, 0, ...(spot(p, -9, 0) as [number, number])) };
    near(far.w, 150); near(tiny.w, 44);
  }
});

test("an older board keeps its photos and tiles, without the names that were pieces of it", () => {
  const old = [{ id: "word-0", kind: "word", i: 0, p: 0, x: 90, y: 90, w: 0, h: 34, r: 0 }, { id: "k1", kind: "photo", photo: "p-1", p: 0, x: 200, y: 300, w: 170, h: 120, r: 4 }, { id: "k2", kind: "note", text: "Slow mornings", colour: "sage", p: 1, x: 300, y: 200, w: 130, h: 96, r: 0 }];
  assert.deepEqual(pieces(book({ ...FOUR, "c5.words": "Body\nMind", "c5.board": old })), old.slice(1));
  // One that laid itself out only kept what was on it, so that's put down afresh.
  const b = book({ ...FOUR, "c5.laid": true, "c5.board": [{ id: "four-0", kind: "note", head: true, g: 0, text: "Family", colour: "dark", p: 0, x: 0, y: 0, w: 1, h: 1, r: 0 }, { id: "k1", kind: "photo", photo: "p-1", src: "pixabay-1", g: 2, p: 0, x: 0, y: 0, w: 170, h: 113, r: 0, a: 1.5 }] });
  const [one, ...rest] = pieces(b);
  assert.deepEqual([rest.length, one.id, one.p, one.g, one.src, one.y > 100], [0, "k1", 1, 2, "pixabay-1", true]);
  assert.deepEqual(pieces(movePiece(b, "k1", {})), [one]);
});

test("photos are looked for in plain words, and only ever fetched from where they are", () => {
  assert.deepEqual(searches("Sunday lunch at mine"), ["sunday lunch", "lunch"]);
  assert.deepEqual(searches("The two of us, somewhere warm"), ["two somewhere warm", "two somewhere", "warm"]);
  assert.deepEqual([searches("Family"), searches("us"), searches("  !? "), searches("é".repeat(300))[0].length], [["family"], ["us"], [], 100]);
  assert.deepEqual([searches("Work I care about")[0], searches(" security ")[0], searches("Growth")], ["creative workspace", "cosy home", ["sprout soil", "sprout"]]);
  const url = new URL(searchUrl("k&y", "a b&c=d", 2));
  assert.deepEqual([url.host, url.searchParams.get("key"), url.searchParams.get("q"), url.searchParams.get("safesearch")], ["pixabay.com", "k&y", "a b&c=d", "true"]);
  const hit = { id: 7, webformatURL: "https://pixabay.com/get/abc_640.jpg", largeImageURL: "https://pixabay.com/get/abc_1280.jpg", webformatWidth: 640, webformatHeight: 427, tags: "family, beach, sea, sun" };
  assert.deepEqual(foundIn({ hits: [hit, { ...hit, largeImageURL: "https://elsewhere.com/x.jpg" }, null, {}] }), [{ id: "pixabay-7", thumb: "https://pixabay.com/get/abc_340.jpg", full: hit.largeImageURL, w: 640, h: 427, alt: "family, beach, sea" }]);
  assert.deepEqual([foundIn(null), foundIn({ hits: "no" })], [[], []]);
  for (const bad of ["http://pixabay.com/get/a.jpg", "https://pixabay.com.evil.com/get/a.jpg", "https://pixabay.com@evil.com/get/a", "https://pixabay.com:8080/get/a", "https://pixabay.com/api/?key=1", "http://localhost:3006/", "file:///etc/passwd", ""]) assert.ok(!isTheirs(bad), bad);
});

test("what they'll have reached by each season check-in goes into the calendar with it", () => {
  const b = { ...book({ "c6.three": [RUN, READ], "c7.plan.0.s0": "run 5k without stopping", "c7.plan.0.s1": "run 8k", "c6.plan.0.dec": "I ran the Hoka 10k", "c7.plan.1.s1": "eight books read" }), dry: { c7: DEC.toISOString() } };
  assert.deepEqual(seasonMonths(2027), ["March", "September", "December"]);
  assert.deepEqual([0, 1, 2].map((i) => milestones(b, i)), [["run 5k without stopping"], ["run 8k", "eight books read"], ["I ran the Hoka 10k"]]);
  const seasons = plannerDates(b, DEC).filter((d) => d.kind === "season");
  assert.deepEqual(seasons.map((d) => d.notes), [["run 5k without stopping"], ["run 8k", "eight books read"], ["I ran the Hoka 10k"]]);
  assert.match(icsFile(b, DEC), /DESCRIPTION:run 8k\\neight books read/);
});

test("the PDF says where each of its parts is, and holds the words under its pictures", async () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const page = { width: 10, height: 14, jpeg, words: [{ t: "it’s", x: 0.1, y: 0.1, w: 0.1, h: 0.03 }, { t: "£5(ish)", x: 0.3, y: 0.1, w: 0.1, h: 0.03 }, { t: "日", x: 0.5, y: 0.1, w: 0.1, h: 0.03 }] };
  const file = pdf([page, { ...page, words: [] }], "My 2027, Zoë’s");
  const raw = Buffer.from(await file.arrayBuffer()).toString("latin1");
  assert.equal(file.type, "application/pdf");
  assert.match(raw, /\/Count 2 /);
  assert.match(raw, /\/MediaBox \[0 0 419\.53 595\.28\]/);
  const table = Number(raw.match(/startxref\n(\d+)/)![1]);
  assert.equal(raw.slice(table, table + 4), "xref");
  const offsets = [...raw.slice(table).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]));
  assert.equal(offsets.length, 9);
  offsets.forEach((o, i) => assert.ok(raw.startsWith(`${i + 1} 0 obj\n`, o), `object ${i + 1}`));
  for (const words of ["(it\\222s )", "(\\2435\\050ish\\051 )", "(? )"]) assert.ok(raw.includes(words), words);
});

test("what their stars say about them can be said by them", () => {
  for (const c of CONSTELLATIONS) {
    const line = inMyVoice(c.line);
    assert.doesNotMatch(line, /\b(you|your|yours|yourself)\b/i, c.id);
    assert.doesNotMatch(line, /\b(to|for|with|of|by|took|needed) I\b/, c.id);
  }
});

test("a link opened inside another app is noticed, and a real browser isn't", () => {
  const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
  assert.deepEqual([" Mobile/15E148 Instagram 412.0", " Mobile/15E148 musical_ly_39", " [FBAN/FBIOS;FBAV/500]"].map((x) => inApp(phone + x)), ["Instagram", "TikTok", "Facebook"]);
  assert.equal(inApp(`${phone} Version/27.2 Mobile/15E148 Safari/604.1`), "");
  assert.equal(inApp("Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36"), "");
  assert.deepEqual([ownBrowser(phone), ownBrowser("Linux; Android 15")], ["Safari", "Chrome"]);
});

test("a book keeps its line, one it doesn't know is taken off, and an older book has none", () => {
  assert.equal(new Set(LINES.map((l) => l.id)).size, LINES.length);
  // Any longer and it's too small to read on the band.
  for (const l of LINES) assert.ok(l.text.length <= 22 && !l.text.endsWith("."), l.text);
  const b = newBook("rings", "Kai", DEC, "locked-in");
  assert.equal(lineText(normalise(b).line), "Locked in");
  assert.equal(newBook("rings", "Kai", DEC).line, null);
  assert.equal(normalise({ ...b, line: "something else" as LineId }).line, null);
  const { line, ...older } = b;
  assert.ok(line);
  assert.equal(normalise(older as Book).line, null);
});

test("a habit noticed on page 13 can be left on page 31, in anyone's words, and an older line still counts", () => {
  const tend = (when: string, does: string) => habit(book({ "c2.tend.when": when, "c2.tend.do": does }));
  assert.equal(habitSays(tend("I’m not certain", "wait until I am")!), "When I’m not certain, I wait until I am");
  assert.equal(habitSays(tend("When Someone offers to help,", "I tend to say we’re fine.")!), "When someone offers to help, I say we’re fine");
  assert.equal(habitSays(tend("Hannah goes quiet", "Check on her")!), "When Hannah goes quiet, I check on her");
  assert.deepEqual([tend("I’m tired", ""), tend("", "go quiet"), habit(book())], [undefined, undefined, undefined]);

  const old = (t: string) => habit(book({ "c2.self.notice": t }));
  assert.deepEqual(old("When I’m not certain, I wait"), { when: "I’m not certain", does: "wait" });
  assert.equal(old("Both times I wanted someone to see me. One of them worked"), undefined);
  assert.deepEqual([noticedBefore(book({ "c2.self.notice": "I need sleep" })), noticedBefore(book({ "c2.tend.when": "I’m tired" }))], [true, false]);
});

test("how they'll help themselves is asked once something's going, and nothing waits for it", () => {
  const on = (b: Book) => PLACES.filter((p) => p.page === 31 && (!p.exists || p.exists(b))).map((p) => p.k);
  const one = book({ "c6.leave": [{ t: "wait until I am", when: "I’m not certain", instead: "go" }] });
  assert.deepEqual(on(book()), ["leave.0", "finish.c6"]);
  assert.deepEqual(on(one), ["leave.0", "begin", "went", "finish.c6"]);
  assert.deepEqual(on(book({ "c6.leave": [{ t: "late nights" }, { t: "one more episode" }] })), ["leave.0", "leave.1", "finish.c6"]);
  assert.equal(placeAfter(one, placeAt("leave.0", [31])!)!.k, "begin");
  assert.equal(placeAfter(one, placeAt("begin", [31])!)!.k, "finish.c6");
  assert.notEqual(emptyOn({ ...one, dry: { c1: "x", c2: "x", c3: "x", c4: "x", c5: "x" } }, [31])?.k, "begin");
});

test("how they'll help themselves goes in the calendar, and how it went can be written in a sealed book", () => {
  assert.deepEqual(weekAhead(new Date(2026, 11, 29)), ["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04"]);
  const b = book({ "c6.first.day": "2026-12-30", "c6.first.what": "Send Dan the price" });
  const [first, march, autumn] = plannerDates(b, DEC);
  assert.deepEqual([first.key, first.date, first.title], ["first-time", "2026-12-30", "Send Dan the price"]);
  assert.match(march.notes!.join(), /page 31: “Send Dan the price”/);
  assert.deepEqual(autumn.notes, []);
  assert.ok(!plannerDates(book({ "c6.first.day": "2026-12-30" }), DEC).some((d) => d.key === "first-time"));
  const done = seal(b);
  assert.deepEqual([isDry(done, "c6.first.what"), isDry(done, "c6.first.how"), isDry(done, "c6.leave")], [true, false, true]);
});

test("an email left at the end says it came from the planner, and nothing else", () => {
  assert.deepEqual([hearSource("aevo"), hearSource(undefined)], ["planner:aevo", "planner"]);
  assert.equal(address("  sam@example.com "), "sam@example.com");
  assert.deepEqual(["", "sam", "sam@", "sam@example", "sam smith@example.com"].map(address), [null, null, null, null, null]);
});
