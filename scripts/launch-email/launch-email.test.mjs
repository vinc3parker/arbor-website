import assert from "node:assert/strict";
import { test } from "node:test";
import { html, plain, STOP } from "./email.mjs";
import { appStoreLink, FREE_PEOPLE, mayHear, sortOut } from "./list.mjs";
import { resend } from "./resend.mjs";
import * as steps from "./steps.mjs";

const LINK = "https://apps.apple.com/gb/app/aevo-by-arbor/id123456789";

/** A pretend Resend that keeps what it's told, and works out who each broadcast would reach. */
function pretend(held = []) {
  const db = { contacts: held.map((c, i) => ({ id: `c${i}`, unsubscribed: false, properties: {}, segments: [], ...c })), segments: [], broadcasts: [], properties: [], emailed: [] };
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
  const page = (rows, q) => {
    const from = q.get("after") ? rows.findIndex((r) => r.id === q.get("after")) + 1 : 0;
    const data = rows.slice(from, from + Number(q.get("limit")));
    return json({ data, has_more: from + data.length < rows.length });
  };
  const call = async (url, { method, body }) => {
    const u = new URL(url), [, kind, id, sub, subId] = u.pathname.split("/"), b = body && JSON.parse(body);
    if (kind === "contacts" && method === "GET" && !id) return page(db.contacts.filter((c) => !u.searchParams.get("segment_id") || c.segments.includes(u.searchParams.get("segment_id"))).map((c) => ({ ...c, properties: undefined })), u.searchParams);
    const c = db.contacts.find((x) => x.id === id);
    if (kind === "contacts" && method === "GET") return json(c);
    if (kind === "contacts" && method === "PATCH") { Object.assign(c.properties, b.properties); return json({ id }); }
    if (kind === "contacts" && sub === "segments") { if (!c.segments.includes(subId)) c.segments.push(subId); return json({ id: subId }); }
    if (kind === "contacts") { const n = { id: `c${db.contacts.length}`, email: b.email, unsubscribed: false, properties: b.properties, segments: b.segments.map((s) => s.id) }; db.contacts.push(n); return json({ id: n.id }); }
    if (kind === "broadcasts" && sub === "send") {
      const x = db.broadcasts.find((y) => y.id === id); x.status = "sent";
      db.emailed.push(...db.contacts.filter((y) => !y.unsubscribed && y.segments.includes(x.segment_id)).map((y) => y.email));
      return json({ id });
    }
    const rows = kind === "contact-properties" ? db.properties : db[kind];
    if (method === "GET") return page(rows, u.searchParams);
    const n = { id: `${kind}${rows.length}`, status: "draft", ...b }; rows.push(n); return json(n);
  };
  return { db, api: resend("re_test", call, 0) };
}
const quiet = () => {};
const from = (rows) => async () => rows;
const go = { app: "aevo", link: LINK, say: quiet, today: "2027-01-15", confirm: async () => true };

test("only people who were told they'd get it can hear", () => {
  for (const s of ["website", "planner", "planner:aevo", "planner:thrive"]) assert.ok(mayHear(s), s);
  for (const s of ["arbor_year:thrive", "", null, undefined, "planner:", "import"]) assert.ok(!mayHear(s), String(s));
});

test("each person once, whatever case they typed, and nobody made up", () => {
  const s = sortOut([{ email: "A@x.com", source: "website" }, { email: "a@x.com ", source: "planner:aevo" }, { email: "b@arbor.test", source: "website" }, { email: "c@x.com", source: "other" }], [], new Set());
  assert.deepEqual(s.add, [{ email: "a@x.com", source: "website" }]);
  assert.equal(s.notReal, 1);
  assert.deepEqual(s.leftOut, { other: 1 });
});

test("adding twice adds nobody twice, and someone who stopped stays stopped", async () => {
  const { db, api } = pretend([{ email: "stopped@x.com", unsubscribed: true }]);
  const waitlist = from([{ email: "stopped@x.com", source: "website" }, { email: "new@x.com", source: "planner:aevo" }]);
  await steps.add({ api, waitlist, say: quiet });
  await steps.add({ api, waitlist, say: quiet });
  assert.deepEqual(db.contacts.map((c) => c.email), ["stopped@x.com", "new@x.com"]);
  assert.equal(db.contacts[0].unsubscribed, true);
  assert.equal(db.contacts[1].properties.source, "planner:aevo");
  assert.deepEqual(db.emailed, []);
});

test("the stopper: the last free place is fine, one more adds nobody at all", async () => {
  const held = Array.from({ length: FREE_PEOPLE - 1 }, (_, i) => ({ email: `p${i}@x.com` }));
  const full = pretend(held);
  await steps.add({ api: full.api, waitlist: from([{ email: "last@x.com", source: "website" }]), say: quiet });
  assert.equal(full.db.contacts.length, FREE_PEOPLE);
  const over = pretend(held);
  await assert.rejects(steps.add({ api: over.api, waitlist: from([{ email: "a@x.com", source: "website" }, { email: "b@x.com", source: "website" }]), say: quiet }), /Stopped before going past the free plan/);
  assert.equal(over.db.contacts.length, FREE_PEOPLE - 1);
  assert.equal(over.db.segments.length, 0);
});

test("the stopper holds for the test and the real send too", async () => {
  const { db, api } = pretend(Array.from({ length: FREE_PEOPLE + 1 }, (_, i) => ({ email: `p${i}@x.com`, segments: ["segments0"] })));
  db.segments.push({ id: "segments0", name: steps.LIST });
  await assert.rejects(steps.send({ ...go, api }), /free plan/);
  await assert.rejects(steps.test({ ...go, api, to: "me@x.com" }), /free plan/);
  assert.deepEqual(db.emailed, []);
});

test("a test reaches one address, and leaves it able to be on the real list", async () => {
  const { db, api } = pretend();
  await steps.add({ api, waitlist: from([{ email: "someone@x.com", source: "website" }]), say: quiet });
  await steps.test({ ...go, api, to: "Me@x.com" });
  assert.deepEqual(db.emailed, ["me@x.com"]);
  await steps.add({ api, waitlist: from([{ email: "me@x.com", source: "website" }]), say: quiet });
  await steps.send({ ...go, api });
  assert.deepEqual(db.emailed.slice(1).sort(), ["me@x.com", "someone@x.com"]);
});

test("a test won't go if someone else is on the test list", async () => {
  const { db, api } = pretend([{ email: "other@x.com", segments: ["segments0"] }]);
  db.segments.push({ id: "segments0", name: steps.TEST_LIST });
  await assert.rejects(steps.test({ ...go, api, to: "me@x.com" }), /only that address/);
  assert.deepEqual(db.emailed, []);
});

test("the real send goes once, skips anyone who stopped, and says who was told", async () => {
  const { db, api } = pretend();
  await steps.add({ api, waitlist: from([{ email: "a@x.com", source: "website" }, { email: "b@x.com", source: "planner:aevo" }]), say: quiet });
  db.contacts[0].unsubscribed = true;
  await steps.send({ ...go, api });
  assert.deepEqual(db.emailed, ["b@x.com"]);
  assert.equal(db.contacts[0].properties.told_aevo, undefined);
  assert.equal(db.contacts[1].properties.told_aevo, "2027-01-15");
  await assert.rejects(steps.send({ ...go, api }), /already been sent/);
  // Even if Resend has forgotten the broadcast, the mark on the person stops it.
  db.broadcasts.length = 0;
  await assert.rejects(steps.send({ ...go, api }), /already told/);
  assert.equal(db.emailed.length, 1);
});

test("no yes, no App Store link or nobody added: nothing goes", async () => {
  const { db, api } = pretend();
  await assert.rejects(steps.send({ ...go, api }), /Nobody has been added/);
  await steps.add({ api, waitlist: from([{ email: "a@x.com", source: "website" }]), say: quiet });
  await assert.rejects(steps.send({ ...go, api, confirm: async () => false }), /Not sent/);
  await assert.rejects(steps.send({ ...go, api, link: "https://arborapps.co/aevo" }), /App Store/);
  assert.deepEqual(db.emailed, []);
  assert.ok(!appStoreLink("https://apps.apple.com.evil.com/id1"));
});

test("both versions carry the stop link and the button's link", () => {
  for (const v of [html("aevo", LINK), plain("aevo", LINK)]) {
    assert.ok(v.includes(STOP));
    assert.ok(v.includes(LINK));
    assert.ok(!v.includes("!") || v.startsWith("<!DOCTYPE"));
  }
});
