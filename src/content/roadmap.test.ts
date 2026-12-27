import assert from "node:assert/strict";
import test from "node:test";
import { APP_ROADMAP, anyOut, comingOut, membershipOpen, daysInWords, plannedFor, roadmapNote, standing } from "./roadmap.ts";

const DEC = new Date("2026-12-27T12:00:00Z");
const all = Object.values(APP_ROADMAP).flatMap((a) => a.release ?? []);

test("an app's day shows until it has passed in London, then the site goes back to its stage", () => {
  const { aevo } = APP_ROADMAP, was = { ...aevo };
  try {
    aevo.release = "2027-06-15";
    assert.equal(plannedFor("aevo", { now: DEC }), "15 June 2027");
    assert.equal(standing("aevo", DEC), "Planned for 15 June 2027");
    assert.ok(roadmapNote("aevo", "Aevo", DEC).includes("15 June 2027"));
    assert.ok(plannedFor("aevo", { now: new Date("2027-06-15T22:30:00Z") }));
    // Half past midnight in London, still the 15th in UTC.
    assert.equal(plannedFor("aevo", { now: new Date("2027-06-15T23:30:00Z") }), null);
    assert.equal(standing("aevo", new Date("2027-06-16T12:00:00Z")), was.label);
    assert.ok(!comingOut(new Date("2027-06-16T12:00:00Z")).includes("aevo"));
  } finally { Object.assign(aevo, was); }
});

test("an app that's out stops being planned for, and lets the membership offer back", () => {
  const { aevo } = APP_ROADMAP, was = { ...aevo };
  try {
    aevo.release = "2027-06-15"; aevo.out = true;
    assert.equal(plannedFor("aevo", { now: DEC }), null);
    assert.ok(anyOut());
    assert.ok(membershipOpen(false));
  } finally { delete aevo.out; Object.assign(aevo, was); }
});

test("until an app is out, only someone with an app can start a trial or pay", () => {
  const out = Object.values(APP_ROADMAP).filter((a) => a.out);
  try {
    out.forEach((a) => delete a.out);
    assert.equal(membershipOpen(false), false);
    assert.equal(membershipOpen(true), true);
  } finally { out.forEach((a) => { a.out = true; }); }
});

test("the days are real ones, and read soonest first", () => {
  for (const d of all) assert.equal(new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10), d);
  const days = comingOut(DEC).map((id) => APP_ROADMAP[id].release!);
  assert.deepEqual(days, [...days].sort());
  assert.equal(days.length, all.length);
  assert.equal(daysInWords((id) => id, new Date("2099-01-01")), "");
  assert.match(daysInWords((id) => id, DEC), /^\w+ is planned for \d+ \w+/);
});
