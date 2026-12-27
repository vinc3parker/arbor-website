import assert from "node:assert/strict";
import { test } from "node:test";
import { foundLine, typedName, usernameStep, waitLine } from "./username.ts";

test("a name is read as typed, without the @ in front", () => {
  assert.equal(typedName(" @Pat_Plays "), "pat_plays");
  assert.equal(typedName("@@pat"), "pat");
  assert.equal(typedName("  "), "");
});

test("the step keeps where someone was going, query and all", () => {
  const step = new URL(usernameStep("/subscription?trial=ready#trial"), "https://arborapps.co");
  assert.equal(step.pathname, "/account/username");
  assert.equal(step.searchParams.get("next"), "/subscription?trial=ready#trial");
});

test("someone is told when they can change it, only while they can’t", () => {
  const now = Date.parse("2026-12-27T12:00:00Z");
  assert.equal(waitLine("2027-01-25T09:00:00Z", now), "You can change it again on 25 January.");
  assert.equal(waitLine("2026-12-01T09:00:00Z", now), null);
  assert.equal(waitLine(null, now), null);
});

test("each reason someone can’t be found has its own words", () => {
  const said = (["yes", "off", "under_18", "age_unknown"] as const).map((found) => foundLine({ found }));
  assert.equal(new Set(said).size, 4);
  assert.ok(said.every(Boolean));
});
