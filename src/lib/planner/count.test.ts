import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

// Run with: node --test src/lib/planner/count.test.ts

let sent: { url: string; init: RequestInit }[] = [];
let fails = false;
Object.assign(globalThis, {
  window: { localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, removeEventListener() {} },
  fetch: async (url: string, init: RequestInit) => {
    sent.push({ url, init });
    if (fails) throw new Error("offline");
    return new Response(null, { status: 204 });
  },
});

const { answerVisitChoice } = await import("../visit-count.ts");
const { count, isStep, keptStep, partStep, STEPS } = await import("./count.ts");

beforeEach(() => { sent = []; fails = false; });

test("before they answer, a step is counted, with its name and nothing else", () => {
  count("started");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "/year/count");
  assert.equal(sent[0].init.body, "started");
  assert.equal(sent[0].init.credentials, "omit");
});

test("someone who said no isn't counted, and is again if they change to yes", () => {
  answerVisitChoice("no");
  count("looked");
  assert.equal(sent.length, 0);
  answerVisitChoice("yes");
  count("looked");
  assert.equal(sent.length, 1);
});

test("being offline never gets in the way", async () => {
  fails = true;
  assert.doesNotThrow(() => count("finished"));
  await new Promise((r) => setTimeout(r, 0));
});

test("every part, and everything they can keep, has a step", () => {
  for (const ch of ["c1", "c2", "c3", "c4", "c5", "c6", "c7"] as const) assert.ok(isStep(partStep(ch)), ch);
  for (const o of ["pdf", "booklet", "page19", "calendar", "share", "book_file", "lock_screen"] as const) assert.ok(isStep(keptStep(o)), o);
  assert.equal(isStep("part_8"), false);
  assert.equal(new Set(STEPS).size, STEPS.length);
});
