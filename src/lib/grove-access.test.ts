import { afterEach, test } from "node:test";
import assert from "node:assert/strict";

import { mayOpenClubs } from "./grove-access.ts";
import { signIdentity } from "./grove-zone.ts";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

let calls = 0;
const core = (answer: () => Response | Promise<Response>) => {
  calls = 0;
  globalThis.fetch = (async () => { calls++; return answer(); }) as typeof fetch;
};
const says = (clubs: unknown) => () => Response.json({ data: { clubs } });

test("Core's yes lets them in, and is kept for a minute", async () => {
  core(says(true));
  assert.equal(await mayOpenClubs("yes", "t", 1_000), true);
  assert.equal(await mayOpenClubs("yes", "t", 60_000), true);
  assert.equal(calls, 1);
  core(says(false));
  assert.equal(await mayOpenClubs("yes", "t", 61_001), false, "asked again after a minute");
});

test("a no isn't kept, so being asked works straight away", async () => {
  core(says(false));
  assert.equal(await mayOpenClubs("later", "t"), false);
  core(says(true));
  assert.equal(await mayOpenClubs("later", "t"), true);
});

test("anything but a clear yes is a no", async () => {
  for (const answer of [says("true"), says(undefined), () => new Response("no", { status: 401 }), () => new Response("<html>"), () => Promise.reject(new Error("down"))]) {
    core(answer);
    assert.equal(await mayOpenClubs("unsure", "t"), false);
  }
  core(says(true));
  assert.equal(await mayOpenClubs("signed-out", undefined), false);
  assert.equal(calls, 0);
});

test("the note says clubs only when that's all they may open", async () => {
  const read = (identity: string) => JSON.parse(Buffer.from(identity, "base64url").toString());
  const who = { id: "u1", email: "fran@example.com" };
  assert.equal(read((await signIdentity({ ...who, only: "clubs" }, "test")).identity).only, "clubs");
  assert.equal("only" in read((await signIdentity(who, "test")).identity), false);
});
