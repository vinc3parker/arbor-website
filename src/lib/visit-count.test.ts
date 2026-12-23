import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

// Run with: node --test src/lib/visit-count.test.ts

const store = new Map<string, string>();
let blocked = false;
Object.assign(globalThis, {
  window: {
    localStorage: {
      getItem: (k: string) => {
        if (blocked) throw new Error("blocked");
        return store.get(k) ?? null;
      },
      setItem: (k: string, v: string) => {
        if (blocked) throw new Error("blocked");
        store.set(k, v);
      },
    },
    addEventListener() {},
    removeEventListener() {},
  },
});

let n = 0;
/** A fresh copy each time, as if the page had just loaded. */
const load = () => import(`./visit-count.ts?${n++}`) as Promise<typeof import("./visit-count.ts")>;

beforeEach(() => {
  store.clear();
  blocked = false;
});

test("nobody is counted until they say yes", async () => {
  assert.equal((await load()).visitChoice(), "unasked");
});

test("anything unexpected in storage means asking again, never yes", async () => {
  store.set("arbor-count-visits", "true");
  assert.equal((await load()).visitChoice(), "unasked");
});

test("an answer is remembered on the next visit and can be changed", async () => {
  const first = await load();
  first.answerVisitChoice("yes");
  const second = await load();
  assert.equal(second.visitChoice(), "yes");
  let heard = 0;
  second.subscribe(() => heard++);
  second.reopenVisitChoice();
  assert.equal(second.isReopened(), true);
  assert.equal(second.visitChoice(), "yes");
  second.answerVisitChoice("no");
  assert.equal(second.isReopened(), false);
  assert.equal(heard, 2);
  assert.equal((await load()).visitChoice(), "no");
});

test("blocked storage still keeps the answer for this visit", async () => {
  blocked = true;
  const m = await load();
  assert.equal(m.visitChoice(), "unasked");
  m.answerVisitChoice("no");
  assert.equal(m.visitChoice(), "no");
});

test("sign-in handoff pages are left out, and nothing else is", async () => {
  const { isSignInHandoff } = await load();
  for (const p of ["/app/thrive/callback", "/app-auth", "/app-auth/consent", "/auth/confirm"]) assert.equal(isSignInHandoff(p), true, p);
  for (const p of ["/", "/app-downloads", "/year", "/aevo", "/login"]) assert.equal(isSignInHandoff(p), false, p);
});

test("only Google Analytics cookies are cleared", async () => {
  const { analyticsCookies } = await load();
  assert.deepEqual(analyticsCookies("_ga=1; sb-auth=2; _ga_K74WZKGYCY=3; _gallery=4"), ["_ga", "_ga_K74WZKGYCY"]);
});

test("Google is told to keep advertising off before anything else", async () => {
  const w = globalThis.window as unknown as { dataLayer?: IArguments[] };
  delete w.dataLayer;
  (await load()).countOnly();
  const [consent, ...sets] = w.dataLayer!.map((entry) => Array.from(entry));
  assert.deepEqual(consent.slice(0, 2), ["consent", "default"]);
  const answer = consent[2] as Record<string, string>;
  assert.equal(answer.ad_storage, "denied");
  assert.equal(answer.ad_user_data, "denied");
  assert.equal(answer.ad_personalization, "denied");
  assert.deepEqual(sets, [
    ["set", "allow_google_signals", false],
    ["set", "allow_ad_personalization_signals", false],
  ]);
});
