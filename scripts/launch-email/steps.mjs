// What each command does. Everything that could reach a real person is checked here before Resend is asked.

import { EMAILS, FROM, REPLY_TO, html, plain } from "./email.mjs";
import { appStoreLink, FREE_PEOPLE, room, sortOut } from "./list.mjs";

/** Everyone who asked to hear when apps open. The planner's people agreed to nothing else, so send nothing else to it. */
export const LIST = "Hear when Arbor apps open";
export const TEST_LIST = "Test, one person";
const told = (app) => `told_${app}`;
const broadcastName = (app) => `${EMAILS[app].name} is open`;

export class Stop extends Error {}
const people = (n) => `${n} ${n === 1 ? "person" : "people"}`;

const message = (app, link) => {
  const { subject } = EMAILS[app];
  return { from: FROM, reply_to: REPLY_TO, subject, html: html(app, link), text: plain(app, link) };
};

function stopIfFull(held, adding = 0) {
  const r = room(held, adding);
  if (!r.fits) {
    throw new Stop(`Stopped before going past the free plan. Resend would hold ${people(r.total)}, and free is ${FREE_PEOPLE}. Nobody has been ${adding ? "added" : "emailed"}. Past ${FREE_PEOPLE} it costs $40 a month, so decide that first.`);
  }
  return r;
}

/** Look only. Changes nothing anywhere. */
export async function check({ api, waitlist, say }) {
  const contacts = await api.contacts();
  const list = await api.findList(LIST);
  const on = list ? await api.onList(list) : [];
  const s = sortOut(await waitlist(), contacts, new Set(on.map((c) => c.id)));
  const r = room(contacts.length, s.add.length);
  say(`Waiting to be added: ${people(s.add.length + s.putOnList.length)}`);
  say(`Already added: ${people(s.already)}`);
  say(`Stopped the emails: ${people(contacts.filter((c) => c.unsubscribed).length)}`);
  for (const [source, n] of Object.entries(s.leftOut)) say(`Left out, because they came from "${source}": ${people(n)}`);
  if (s.notReal) say(`Not a real address: ${s.notReal}`);
  say(r.fits ? `Room left on the free plan after that: ${people(r.left)}` : `Too many for the free plan by ${people(-r.left)}. "add" will refuse.`);
  return s;
}

/** Copy new people from the waitlist to Resend. Emails nobody. */
export async function add({ api, waitlist, say }) {
  const contacts = await api.contacts();
  const found = await api.findList(LIST);
  const on = found ? await api.onList(found) : [];
  const s = sortOut(await waitlist(), contacts, new Set(on.map((c) => c.id)));
  stopIfFull(contacts.length, s.add.length);
  const list = found ?? (await api.list(LIST));
  await api.properties(["source"]);
  for (const p of s.add) await api.addContact(p.email, p.source, list);
  for (const c of s.putOnList) await api.putOnList(c.id, list);
  say(`Added ${people(s.add.length + s.putOnList.length)}. ${people(s.already)} already there. Nobody has been emailed.`);
}

/** The real thing, to one address. */
export async function test({ api, app, link, to, say }) {
  const address = to.trim().toLowerCase();
  const contacts = await api.contacts();
  let me = contacts.find((c) => c.email.toLowerCase() === address);
  if (me?.unsubscribed) throw new Stop("That address has stopped the emails, so Resend won't send to it. To test again, open it under Contacts in Resend and subscribe it.");
  stopIfFull(contacts.length, me ? 0 : 1);
  const list = await api.list(TEST_LIST);
  if (me) await api.putOnList(me.id, list);
  else {
    await api.properties(["source"]);
    me = await api.addContact(address, "test", list);
  }
  const on = await api.onList(list);
  if (on.length !== 1 || on[0].email.toLowerCase() !== address) {
    throw new Stop(`The test list should hold only that address, but Resend shows ${people(on.length)}. If it's 0, wait a minute and try again. If it's more, take the others off "${TEST_LIST}" in Resend.`);
  }
  const b = await api.createBroadcast({ name: `Test: ${broadcastName(app)}`, segment_id: list, ...message(app, link) });
  await api.sendBroadcast(b.id);
  say("Test sent to that one address.");
}

/** The real send. `confirm` must come from a person typing. */
export async function send({ api, app, link, confirm, say, today }) {
  if (!appStoreLink(link)) throw new Stop("The link has to be the app's own App Store page, like https://apps.apple.com/gb/app/name/id123456789.");
  const name = broadcastName(app);
  // A draft never went anywhere. Anything else did, or might have: a cancelled one can stop half way.
  const before = (await api.broadcasts()).find((b) => b.name === name && b.status !== "draft");
  if (before) throw new Stop(`"${name}" has already been sent (Resend says: ${before.status}). Nobody has been emailed again.`);
  const list = await api.findList(LIST);
  const on = list ? (await api.onList(list)).filter((c) => !c.unsubscribed) : [];
  if (!on.length) throw new Stop("Nobody has been added yet. Run \"add\" first.");
  stopIfFull((await api.contacts()).length);
  await api.properties([told(app)]);
  say("Checking nobody has had this one before…");
  for (const c of on) {
    const value = (await api.contact(c.id)).properties?.[told(app)];
    if (value && (typeof value !== "object" || value.value)) throw new Stop("Someone on the list is marked as already told. Nobody has been emailed. Look at that in Resend before trying again.");
  }
  if (!(await confirm(on.length))) throw new Stop("Not sent.");
  const b = await api.createBroadcast({ name, segment_id: list, ...message(app, link) });
  await api.sendBroadcast(b.id);
  say(`Sent to ${people(on.length)}. Writing down who's been told, so leave this open…`);
  let missed = 0;
  for (const c of on) await api.note(c.id, { [told(app)]: today }).catch(() => missed++);
  say(missed ? `Done, but ${people(missed)} couldn't be marked as told. The email went out and won't go twice.` : "Done. Everyone who was emailed is marked as told.");
}
