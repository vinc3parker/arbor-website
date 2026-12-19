import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { periodFor, seasonOf } from "./calendar.ts";
import { newDraft, parseDraft, signsFor, type YearDraft } from "./draft.ts";
import { yearPlanBody } from "./payload.ts";
import { CORNER_TEXT, LEAD_TEXT, focusAreas, headline, resultFor } from "./result.ts";
import { NETWORK_MESSAGE, SAVE_MESSAGE, acceptConsentsAndSave, areasIn, saveFlow, type SaveDeps } from "./saveFlow.ts";

// Run with: node --test src/lib/year/year.test.ts

const SCORES = { health: 5, finance: 6, wellbeing: 7, adventure: 3, organisation: 6, purpose: 7, connections: 8, growth: 5 };

function draftFor(now = new Date("2026-12-16T12:00:00Z")): YearDraft {
  const d = newDraft(now);
  d.id = "5f0c3a52-1d7e-4d2b-9a40-2f7c7e1b9c11";
  d.scores = { ...SCORES };
  d.seeds = { adventure: 5, health: 4, connections: 3 };
  d.vision = {
    adventure: { words: ["Outdoors", "Curious"], images: ["adventure-peaks"] },
    health: { words: ["Strong"], images: [] },
    growth: { words: ["Not focus"], images: [] },
  };
  d.intentions = {
    adventure: { text: "  Walk the coast of Portugal ", kind: "trip", date: "2027-05-20", budget: 900 },
    health: { text: "Run three times a week", kind: "rhythm", timesPerWeek: 3 },
    connections: { text: "Host a dinner every month", kind: "count", target: 12, unit: "" },
    growth: { text: "Not a focus area", kind: "project" },
  };
  d.signs = { adventure: { s1: " Flights booked ", s2: "", s3: "Walked it" } };
  return d;
}

// ── Calendar ───────────────────────────────────────────────────────────────

test("November to January plans the calendar year", () => {
  for (const [day, year] of [["2026-11-01", 2027], ["2026-12-16", 2027], ["2027-01-31", 2027]] as const) {
    const p = periodFor(new Date(`${day}T12:00:00`));
    assert.equal(p.mode, "calendar");
    assert.equal(p.year, year);
    assert.equal(p.title, `Your ${year}`);
    assert.equal(p.from, `${year}-01-01`);
    assert.equal(p.to, `${year}-12-31`);
    assert.deepEqual(p.seasons.map((s) => s.label), ["Jan to Mar", "Apr to Jun", "Jul to Sep", "Oct to Dec"]);
    assert.equal(p.endMonth, "December");
  }
});

test("the rest of the year plans the next twelve months", () => {
  const p = periodFor(new Date("2027-03-10T12:00:00"));
  assert.equal(p.mode, "rolling");
  assert.equal(p.from, "2027-03-01");
  assert.equal(p.to, "2028-02-29");
  assert.equal(p.seasons[3].label, "Dec to Feb");
  assert.equal(seasonOf(p, "2027-07-01")?.key, "s2");
});

// ── Result ─────────────────────────────────────────────────────────────────

test("seeds lead the result, and room to grow breaks the rest", () => {
  assert.deepEqual(resultFor(SCORES, { adventure: 5, health: 4, connections: 3 }), { lead: "adventure", corner: "health" });
  // No seeds: the lowest scores lead.
  assert.deepEqual(resultFor(SCORES, {}), { lead: "adventure", corner: "health" });
  // A full tie falls back to the fixed order.
  assert.deepEqual(resultFor({}, {}), { lead: "health", corner: "finance" });
});

test("every area has a lead and a corner text, and the headline uses the right article", () => {
  for (const text of [...Object.values(LEAD_TEXT), ...Object.values(CORNER_TEXT)]) assert.ok(text.length > 20);
  assert.equal(Object.keys(LEAD_TEXT).length, 8);
  assert.equal(Object.keys(CORNER_TEXT).length, 8);
  assert.equal(headline("Your 2027", "adventure"), "Your 2027 is an Explorer year.");
  assert.equal(headline("Your 2027", "health"), "Your 2027 is a Coach year.");
});

test("focus areas are the seeded ones, or the top three when seeds were skipped", () => {
  assert.deepEqual(focusAreas(SCORES, { connections: 3, adventure: 5 }), ["adventure", "connections"]);
  assert.equal(focusAreas(SCORES, {}).length, 3);
});

// ── Draft ──────────────────────────────────────────────────────────────────

test("a stored draft from another schema version is dropped, not half-read", () => {
  const d = draftFor();
  assert.equal(parseDraft(JSON.stringify(d))?.id, d.id);
  assert.equal(parseDraft(JSON.stringify({ ...d, v: 2 })), null);
  assert.equal(parseDraft("{not json"), null);
  assert.equal(parseDraft(null), null);
});

test("empty season lines are left out", () => {
  assert.deepEqual(signsFor(draftFor(), "adventure"), { s1: "Flights booked", s3: "Walked it" });
});

// ── The body sent to Core ──────────────────────────────────────────────────

test("the save body carries only the focus areas, trimmed, with the right measures", () => {
  const body = yearPlanBody(draftFor());
  assert.equal(body.yearPlanId, "5f0c3a52-1d7e-4d2b-9a40-2f7c7e1b9c11");
  assert.deepEqual(body.result, { lead: "adventure", corner: "health" });
  assert.deepEqual(body.seeds, { health: 4, adventure: 5, connections: 3 });
  assert.deepEqual(Object.keys(body.vision).sort(), ["adventure", "health"]);
  assert.deepEqual(body.intentions.map((i) => i.area), ["health", "adventure", "connections"]);
  const trip = body.intentions.find((i) => i.area === "adventure")!;
  assert.equal(trip.text, "Walk the coast of Portugal");
  assert.equal(trip.date, "2027-05-20");
  assert.deepEqual(trip.cost, { amount: 900, currency: "GBP" });
  assert.deepEqual(trip.signs, { s1: "Flights booked", s3: "Walked it" });
  assert.equal(body.intentions.find((i) => i.area === "health")!.timesPerWeek, 3);
  assert.deepEqual(body.intentions.find((i) => i.area === "connections")!.measure, { target: 12, unit: "times" });
});

test("seeds in only one part are dropped, because Core takes two or more or none", () => {
  const d = draftFor();
  d.seeds = { adventure: 5 };
  assert.deepEqual(yearPlanBody(d).seeds, {});
});

test("no answers leave the browser that the person didn't give", () => {
  const body = yearPlanBody(newDraft(new Date("2026-12-16T12:00:00Z")));
  assert.deepEqual(body.scores, {});
  assert.deepEqual(body.intentions, []);
  assert.deepEqual(body.vision, {});
});

// Core's year-plan tests read this same file (year-plan-body.json), so a
// change to the body on either side shows up as a failing test.
test("the save body matches the contract fixture Core tests against", () => {
  const file = new URL("./fixtures/year-plan-body.json", import.meta.url);
  const body = JSON.parse(JSON.stringify(yearPlanBody(draftFor())));
  // UPDATE_FIXTURE=1 rewrites it after a deliberate change; copy it to Core too.
  if (process.env.UPDATE_FIXTURE) writeFileSync(file, `${JSON.stringify(body, null, 2)}\n`);
  assert.deepEqual(body, JSON.parse(readFileSync(file, "utf8")));
});

// ── Saving ─────────────────────────────────────────────────────────────────

type Consent = { key: string; version: string | null };

function fakeDeps(over: Partial<SaveDeps<string, Consent>> = {}) {
  const calls: string[] = [];
  const deps: SaveDeps<string, Consent> = {
    async saveYearPlan(token) {
      calls.push(`save:${token}`);
      return { goals: [1, 2, 3], signs: 2, lifeShape: "set" };
    },
    async neededConsents() {
      calls.push("consents");
      return [];
    },
    async recordConsents(_t, consents) {
      calls.push(`record:${consents.map((c) => c.key).join(",")}`);
    },
    async appCards(areas) {
      return areas.map((a) => `card:${a}`);
    },
    ...over,
  };
  return { deps, calls };
}

const coreError = (code: string, status: number) => Object.assign(new Error(code), { code, status });

test("a save returns the counts and a card for each area touched", async () => {
  const { deps } = fakeDeps();
  const plan = yearPlanBody(draftFor());
  const out = await saveFlow(deps, "tok", "a@example.com", plan);
  assert.deepEqual(out, {
    status: "saved",
    goals: 3,
    signs: 2,
    lifeShape: "set",
    cards: ["card:health", "card:adventure", "card:connections"],
    email: "a@example.com",
  });
  assert.deepEqual(areasIn(plan), ["health", "adventure", "connections"]);
});

test("missing account consents turn into the consent step", async () => {
  const needed = [{ key: "arbor_connected", version: "2026-10" }];
  const { deps } = fakeDeps({
    async saveYearPlan() {
      throw coreError("CONSENT_REQUIRED", 403);
    },
    async neededConsents() {
      return needed;
    },
  });
  assert.deepEqual(await saveFlow(deps, "tok", null, {}), { status: "consent", consents: needed });
});

test("an expired session goes back to sign in, and other failures keep the year on the device", async () => {
  const failing = (err: unknown) => fakeDeps({ async saveYearPlan() { throw err; } }).deps;
  assert.deepEqual(await saveFlow(failing(coreError("UNAUTHORIZED", 401)), "t", null, {}), { status: "signin" });
  assert.deepEqual(await saveFlow(failing(coreError("NETWORK", 0)), "t", null, {}), { status: "error", message: NETWORK_MESSAGE });
  assert.deepEqual(await saveFlow(failing(coreError("YEAR_PLAN_FAILED", 502)), "t", null, {}), { status: "error", message: SAVE_MESSAGE });
  assert.deepEqual(await saveFlow(failing(new TypeError("boom")), "t", null, {}), { status: "error", message: SAVE_MESSAGE });
});

test("consents are only recorded when every required one is ticked, then the year saves", async () => {
  const needed = [{ key: "arbor_core", version: "1" }, { key: "arbor_connected", version: "2" }];
  const { deps, calls } = fakeDeps({ async neededConsents() { calls.push("consents"); return needed; } });

  const partly = await acceptConsentsAndSave(deps, "tok", null, {}, ["arbor_core"]);
  assert.deepEqual(partly, { status: "consent", consents: needed });
  assert.ok(!calls.some((c) => c.startsWith("record") || c.startsWith("save")));

  const all = await acceptConsentsAndSave(deps, "tok", null, {}, ["arbor_core", "arbor_connected"]);
  assert.equal(all.status, "saved");
  assert.deepEqual(calls.slice(-2), ["record:arbor_core,arbor_connected", "save:tok"]);
});
