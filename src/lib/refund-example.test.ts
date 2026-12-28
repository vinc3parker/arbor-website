import assert from "node:assert/strict";
import { test } from "node:test";
import { backOnDay5 } from "./refund-example.ts";

// Run with: node --test src/lib/refund-example.test.ts

test("the example matches what Core would give back", () => {
  assert.equal(backOnDay5("£4.99", new Date("2027-01-15T10:00:00Z")), "£4.19"); // 31 days
  assert.equal(backOnDay5("£4.99", new Date("2027-02-15T10:00:00Z")), "£4.10"); // 28
  assert.equal(backOnDay5("£4.99", new Date("2027-01-31T10:00:00Z")), "£4.10"); // to 28 February
  assert.equal(backOnDay5("£11.99", new Date("2027-12-31T10:00:00Z")), "£10.06");
});
