import assert from "node:assert/strict";
import { test } from "node:test";
import { membershipOrigin } from "./subscription.ts";

test("a store membership bought in an app names the app and where to cancel", () => {
  assert.equal(
    membershipOrigin("app_store", "salus"),
    "Bought in Salus, through the App Store. It covers every Arbor app. To cancel, choose Salus in your subscriptions."
  );
  assert.equal(
    membershipOrigin("play_store", "thrive"),
    "Bought in Thrive, through Google Play. It covers every Arbor app. To cancel, choose Thrive in your subscriptions."
  );
});

test("a store membership without a known app names only the store", () => {
  const plain = "Bought through the App Store. It covers every Arbor app.";
  assert.equal(membershipOrigin("app_store"), plain);
  assert.equal(membershipOrigin("app_store", null), plain);
  assert.equal(membershipOrigin("app_store", "nope"), plain);
  assert.equal(membershipOrigin("app_store", "toString"), plain);
  assert.equal(
    membershipOrigin("play_store", undefined),
    "Bought through Google Play. It covers every Arbor app."
  );
});

test("a card membership says it was paid on the website", () => {
  assert.equal(
    membershipOrigin("stripe", "salus"),
    "Paid by card on the Arbor website. It covers every Arbor app."
  );
});

test("trials, access codes and no membership get no line", () => {
  assert.equal(membershipOrigin("trial"), null);
  assert.equal(membershipOrigin("comp"), null);
  assert.equal(membershipOrigin(null), null);
  assert.equal(membershipOrigin(undefined, "salus"), null);
});

test("bought in the app that sent the person here, it leaves out where to cancel", () => {
  assert.equal(
    membershipOrigin("app_store", "aevo", "aevo"),
    "Bought in Aevo, through the App Store. It covers every Arbor app."
  );
  assert.equal(
    membershipOrigin("app_store", "salus", "aevo"),
    "Bought in Salus, through the App Store. It covers every Arbor app. To cancel, choose Salus in your subscriptions."
  );
  assert.equal(
    membershipOrigin("app_store", null, "aevo"),
    "Bought through the App Store. It covers every Arbor app."
  );
  assert.equal(
    membershipOrigin("stripe", null, "aevo"),
    "Paid by card on the Arbor website. It covers every Arbor app."
  );
});
