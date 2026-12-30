import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { Book } from "./book.ts";

// Run with: node --test src/lib/planner/account.test.ts

// A stand-in for the browser and for the account at the other end, keeping books the way Core does.
const kept = new Map<string, string>();
interface Server { in: boolean; who: string; offline: boolean; books: Map<string, { book: Book; savedAt: string }>; photos: Map<string, string>; puts: number; during?: () => void }
let server: Server;
let clock = 0;
const says = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

Object.assign(globalThis, {
  document: { cookie: "sb-local-auth-token=x" },
  localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) },
  FileReader: class {
    result = "";
    onload = () => {};
    readAsDataURL(b: Blob) { b.text().then((t) => { this.result = `data:image/jpeg;base64,${btoa(t)}`; this.onload(); }); }
  },
  fetch: async (url: string, init: RequestInit = {}) => {
    await new Promise((r) => setTimeout(r, 0));
    if (server.offline) throw new Error("offline");
    const body = init.body ? JSON.parse(String(init.body)) : null;
    if (url === "/year/account") return says(200, server.in ? { in: true, who: server.who, email: null, books: [...server.books.values()], agree: [] } : { in: false });
    if (!server.in) return says(401, { error: { code: "OUT" } });
    const [, id, , photo] = url.replace("/year/account/books", "").split("/");
    if (url.includes("/photos")) {
      if (init.method === "PUT") { server.photos.set(photo, body.image); return says(200, { data: { saved: true } }); }
      return says(200, { data: { ids: [...server.photos.keys()] } });
    }
    const there = server.books.get(id);
    if (init.method === "PUT") {
      server.puts++;
      server.during?.();
      if ((there?.savedAt ?? null) !== body.base) return says(409, { error: { code: "BOOK_CHANGED" } });
      if (!there && [...server.books.values()].some((k) => k.book.year === body.book.year)) return says(409, { error: { code: "YEAR_TAKEN" } });
      const savedAt = `t${++clock}`;
      server.books.set(id, { book: body.book, savedAt });
      return says(200, { data: { savedAt } });
    }
    return there ? says(200, { data: there }) : says(404, { error: { code: "NO_BOOK" } });
  },
});

const account = await import("./account.ts");
const { corePath, fitted, held, look, moveIn, newer, NotKept, onlyMoved, save, settle, unsent, uuid } = account;

const book = (says = "hello", more: Partial<Book> = {}) => ({ v: 5, id: "00000000-0000-4000-8000-000000000001", year: 2027, title: "My 2027", at: null, answers: { a: says }, crossings: {}, dry: {}, timeMs: 0, sittings: 1, updatedAt: "2026-12-29T00:00:00Z", ...more }) as unknown as Book;
const there = () => server.books.get(book().id)!;
/** Another device saves it. */
const elsewhere = (b: Book) => server.books.set(b.id, { book: b, savedAt: `t${++clock}` });
const why = (w: string) => (e: unknown) => e instanceof NotKept && e.why === w;
const none = async () => null;

beforeEach(async () => {
  kept.clear();
  server = { in: true, who: "ann", offline: false, books: new Map(), photos: new Map(), puts: 0 };
  await account.remove(book().id, false).catch(() => {}); // lets go of what the test before left
  await look();
});

test("only a book's own addresses go through to Core", () => {
  const id = uuid();
  assert.equal(corePath([id]), `/${id}`);
  assert.equal(corePath([id], "remove"), `/${id}?goals=remove`);
  assert.equal(corePath([id, "photos", id]), `/${id}/photos/${id}`);
  for (const bad of [[], ["..", "projects"], [id, "..", id], [id, "photos", "x"], [id, "goals", id], [`${id}?x=1`]]) assert.equal(corePath(bad), null, bad.join("/"));
});

test("moving in sends the photos first, then the book", async () => {
  const pic = `p-${uuid()}`;
  const seen: number[] = [];
  const at = await moveIn(book("hi", { answers: { pic: { photo: pic } } } as Partial<Book>), async () => new Blob(["x"]), (n) => { seen.push(n); assert.equal(server.books.size, 0); });
  assert.equal(at.id, book().id);
  assert.deepEqual([...server.photos.keys()], [pic.slice(2)]);
  assert.deepEqual(seen, [0, 1]);
  assert.equal(account.isKept(at.id), true);
});

test("a book that doesn't get there isn't said to have", async () => {
  server.offline = true;
  await assert.rejects(moveIn(book(), none, () => {}), why("failed"));
  assert.equal(account.isKept(book().id), false);
  server.offline = false;
  elsewhere(book("another", { id: uuid() }));
  await assert.rejects(moveIn(book(), none, () => {}), why("year"));
});

test("ids from an older browser get new ones, wherever they're written", () => {
  const { book: fit, was } = fitted(book("", { id: "b-abc", answers: { one: { photo: "p-old" }, two: ["p-old"] } } as Partial<Book>));
  const [now] = Object.keys(was);
  assert.match(fit.id, /^[0-9a-f-]{36}$/);
  assert.equal(was[now], "p-old");
  assert.deepEqual(fit.answers, { one: { photo: now }, two: [now] });
});

test("sitting with it open saves nothing, and what's written while a save is on its way goes too", async () => {
  await moveIn(book(), none, () => {});
  await save(book("hello", { timeMs: 15000, updatedAt: "later" }));
  assert.equal(server.puts, 1);
  let once = true;
  server.during = () => { if (once) { once = false; void save(book("two")); } };
  await save(book("one"));
  assert.equal((there().book.answers as Record<string, unknown>).a, "two");
  assert.equal(held(), null);
});

test("writing the account hasn't got is held, comes back, and is let go once it's there", async () => {
  await moveIn(book(), none, () => {});
  server.offline = true;
  await assert.rejects(save(book("on a train")), why("failed"));
  server.offline = false;
  await look();
  const back = unsent([...server.books.values()])!;
  assert.deepEqual([(back.book.answers as Record<string, unknown>).a, back.clash], ["on a train", null]);
  await save(back.book);
  assert.equal(held(), null);
  assert.equal((there().book.answers as Record<string, unknown>).a, "on a train");
});

test("held writing is never shown to someone else who logs in here", async () => {
  await moveIn(book(), none, () => {});
  server.offline = true;
  await assert.rejects(save(book("private")));
  Object.assign(server, { offline: false, who: "bob", books: new Map() });
  await look();
  assert.equal(unsent([]), null);
  assert.equal(held()?.who, "ann", "and it's still there for whoever wrote it");
});

test("held writing never goes over a newer copy without them choosing", async () => {
  await moveIn(book(), none, () => {});
  server.offline = true;
  await assert.rejects(save(book("phone")));
  server.offline = false;
  elsewhere(book("laptop"));
  await look();
  assert.equal(unsent([...server.books.values()])?.clash, "changed");
  await assert.rejects(save(book("phone")), why("changed"));
  assert.equal((there().book.answers as Record<string, unknown>).a, "laptop");
  await settle(book("phone"), true);
  assert.equal((there().book.answers as Record<string, unknown>).a, "phone");
  assert.equal(held(), null);
});

test("taking the other copy leaves theirs as it is", async () => {
  await moveIn(book(), none, () => {});
  elsewhere(book("laptop"));
  await assert.rejects(save(book("phone")), why("changed"));
  const got = await settle(book("phone"), false);
  assert.equal((got!.answers as Record<string, unknown>).a, "laptop");
  assert.equal(held(), null);
  await save(got!);
  assert.equal(server.puts, 2, "and there's nothing left to send");
});

test("a different page open isn't a change to ask about", async () => {
  await moveIn(book(), none, () => {});
  elsewhere(book("laptop"));
  const turned = book("hello", { at: "p9" });
  await assert.rejects(save(turned), why("changed"));
  assert.equal(onlyMoved(turned), true);
  assert.equal(onlyMoved(book("mine")), false);
});

test("a book deleted somewhere else can be kept or let go", async () => {
  await moveIn(book(), none, () => {});
  server.offline = true;
  await assert.rejects(save(book("late")));
  server.offline = false;
  server.books.clear();
  await look();
  assert.equal(unsent([])?.clash, "gone");
  assert.equal((await settle(book("late"), true))?.id, book().id);
  assert.equal((there().book.answers as Record<string, unknown>).a, "late");
  server.books.clear();
  assert.equal(await settle(book("late"), false), null);
  assert.equal(account.isKept(book().id), false);
});

test("coming back to the tab brings in what was written elsewhere, but never over unsent writing", async () => {
  await moveIn(book(), none, () => {});
  assert.equal(await newer(book().id), null);
  elsewhere(book("laptop"));
  assert.equal(((await newer(book().id))!.book.answers as Record<string, unknown>).a, "laptop");
  server.offline = true;
  await assert.rejects(save(book("mine")));
  server.offline = false;
  elsewhere(book("laptop again"));
  assert.equal(await newer(book().id), null);
});

test("logged out part way through, it's held until they log in again", async () => {
  await moveIn(book(), none, () => {});
  server.in = false;
  await assert.rejects(save(book("still writing")), why("out"));
  assert.equal((held()!.book.answers as Record<string, unknown>).a, "still writing");
});
