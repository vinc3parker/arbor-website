"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { agree, loginTo, look, NotKept, type Look, type Why } from "@/lib/planner/account";
import type { ConsentItem } from "@/lib/app-consent";
import { track } from "@/lib/planner/analytics";
import type { Book } from "@/lib/planner/book";
import { toAccount } from "@/lib/planner/store";

/** A sheet over the planner. Escape or Back puts it away, unless it's in the middle of something. */
export function Sheet({ title, busy, onClose, children }: { title: string; busy?: boolean; onClose?: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  return (
    <dialog ref={box} className="pl-elsewhere pl-account" aria-labelledby="pl-account" onCancel={(e) => { e.preventDefault(); if (!busy) onClose?.(); }}>
      <h2 id="pl-account" className="serif">{title}</h2>
      {children}
    </dialog>
  );
}

const SAYS: Record<Why, string> = {
  out: "You’ve been logged out. Log in again and it’ll carry on.",
  agree: "There’s something to agree to first. Try again.",
  changed: "This book has been saved to your account from somewhere else. Open your shelf to see it.",
  gone: "This book was deleted from your account. Try again to save it as a new one.",
  year: "",
  big: "One of the photos is too big to save. Take it off your board and try again.",
  failed: "That didn’t reach your account. Your book is still safe here, so try again in a moment.",
};

/**
 * Saving a book to an Arbor account: log in or join, agree to anything the account still needs, then one press. Being
 * logged in never saves it on its own, because it's theirs to choose.
 */
export function AccountSheet({ book, back, onClose, onKept }: { book: Book; /** Where to come back to after logging in. */ back: string; onClose: () => void; onKept: (book: Book) => void }) {
  const [me, setMe] = useState<Look | null>(null);
  const [ticked, setTicked] = useState<string[]>([]);
  const [at, setAt] = useState<{ done: number; of: number } | null>(null);
  const [why, setWhy] = useState<Why | "">("");
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    let here = true;
    look().then((l) => { if (here) { setMe(l); setWhy(""); } }, () => { if (here) setWhy("failed"); });
    return () => { here = false; };
  }, [asked]);

  const needs = me?.in ? me.agree : [];
  const ready = needs.every((c) => ticked.includes(c.key));
  const taken = why === "year" || (me?.in && me.books.some((k) => k.book.year === book.year && k.book.id !== book.id));

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (at || !ready) return;
    setWhy("");
    setAt({ done: 0, of: 0 });
    try {
      if (needs.length) await agree(ticked);
      const kept = await toAccount(book, (done, of) => setAt({ done, of }));
      track({ name: "planner_output", params: { output: "account" } });
      onKept(kept);
    } catch (err) {
      const w = err instanceof NotKept ? err.why : "failed";
      setAt(null);
      setWhy(w);
      if (w === "out") setMe({ in: false });
      if (w === "agree") setAsked((n) => n + 1);
    }
  };

  const title = `Save ${book.title} to your account`;
  if (!me) return (
    <Sheet title={title} onClose={onClose}>
      <p role="status">{why ? "We couldn’t reach your Arbor account. Your book is still safe here." : "One moment."}</p>
      <div className="pl-slipfoot">
        <button type="button" className="pl-link" onClick={onClose}>Back</button>
        {why && <button type="button" className="pl-btn" onClick={() => { setWhy(""); setAsked((n) => n + 1); }}>Try again</button>}
      </div>
    </Sheet>
  );
  if (!me.in) return (
    <Sheet title={title} onClose={onClose}>
      <p>{why === "out" ? SAYS.out : "It won’t only be in this browser any more. Log in on any phone or computer and it’s there, where you left it."}</p>
      <div className="pl-accountways">
        <a className="pl-btn pl-btn--main" href={loginTo(back)}>Log in</a>
        <a className="pl-btn" href={loginTo(back, true)}>Join Arbor</a>
      </div>
      <p className="pl-accountsmall">Joining is free. You’ll come straight back here.</p>
      <div className="pl-slipfoot"><button type="button" className="pl-link" onClick={onClose}>Not now</button></div>
    </Sheet>
  );
  if (taken) return (
    <Sheet title={`You already have a ${book.title}`} onClose={onClose}>
      <p>There’s one book for each year, and your account has one. This one stays in this browser, and you can save a copy of it.</p>
      <div className="pl-slipfoot"><button type="button" className="pl-btn" onClick={onClose}>Back</button></div>
    </Sheet>
  );
  return (
    <Sheet title={title} busy={!!at} onClose={onClose}>
      <form onSubmit={send} aria-busy={!!at}>
        <p>Your book is private. Your apps only learn the parts you choose. Once it’s all in your account, photos too, it’s cleared from this browser.</p>
        <Agree needs={needs} ticked={ticked} busy={!!at} onTick={setTicked} />
        {why && <p className="pl-accountwrong" role="alert">{SAYS[why]}</p>}
        {me.email && <p className="pl-accountsmall">Saving to {me.email}</p>}
        <div className="pl-slipfoot">
          <button type="button" className="pl-link" disabled={!!at} onClick={onClose}>Not now</button>
          <button type="submit" className="pl-btn" aria-disabled={!ready || !!at}>{!at ? "Save it" : at.of > 1 && at.done < at.of ? `Photo ${at.done + 1} of ${at.of}` : "Saving"}</button>
        </div>
      </form>
    </Sheet>
  );
}

/** What an account needs a yes to. */
export function Agree({ needs, ticked, busy, onTick }: { needs: ConsentItem[]; ticked: string[]; busy: boolean; onTick: (t: string[]) => void }) {
  return needs.map((c) => (
    <label key={c.key} className="pl-agree">
      <input type="checkbox" checked={ticked.includes(c.key)} disabled={busy} onChange={(e) => onTick(e.target.checked ? [...ticked, c.key] : ticked.filter((k) => k !== c.key))} />
      <span><b>{c.title}</b> {c.body}{c.links?.map((l) => <Link key={l.href} href={l.href} target="_blank" rel="noopener">{l.label}</Link>)}</span>
    </label>
  ));
}

/** The book was changed here and somewhere else, and only they know which they want. */
export function Clash({ title, how, onChoose }: { title: string; how: "changed" | "gone"; onChoose: (mine: boolean) => Promise<void> }) {
  const [is, setIs] = useState<"" | "busy" | "failed">("");
  const choose = (mine: boolean) => { if (is === "busy") return; setIs("busy"); onChoose(mine).catch(() => setIs("failed")); };
  return (
    <Sheet title={`${title} was ${how === "gone" ? "deleted" : "changed"} somewhere else`} busy>
      <p>{how === "gone" ? "It isn’t in your account any more, but there’s writing in this copy that hadn’t been saved." : "You’ve written in it here, and on another device or in another tab. Keep one: the other’s changes will be lost."}</p>
      {is === "failed" && <p className="pl-accountwrong" role="alert">That didn’t reach your account. Try again.</p>}
      <div className="pl-accountways" aria-busy={is === "busy"}>
        <button type="button" className="pl-btn pl-btn--main" onClick={() => choose(true)}>Keep this one</button>
        <button type="button" className="pl-btn" onClick={() => choose(false)}>{how === "gone" ? "Delete this one too" : "Open the other"}</button>
      </div>
    </Sheet>
  );
}

/** Between them and their planner: log in, agree to something, or try again. Never an empty shelf, which would look like it was lost. */
export function Gate({ why, needs, year, onAgain, onNew }: { why: "out" | "agree" | "lost"; needs: ConsentItem[]; year: number; onAgain: () => Promise<void>; onNew: () => void }) {
  const [ticked, setTicked] = useState<string[]>([]);
  const [is, setIs] = useState<"" | "busy" | "failed">("");
  const go = (e: FormEvent) => {
    e.preventDefault();
    if (is === "busy" || !needs.every((c) => ticked.includes(c.key))) return;
    setIs("busy");
    (needs.length ? agree(ticked) : Promise.resolve()).then(onAgain).then(() => setIs(""), () => setIs("failed"));
  };
  return (
    <main className="pl-choose pl-gate" id="main">
      <h1 className="serif">{why === "out" ? `Log in to open My ${year}` : why === "agree" ? "Before you open your planner" : "We can’t reach your account"}</h1>
      <form onSubmit={go} aria-busy={is === "busy"}>
        {why === "out" ? <p>It’s in your Arbor account, where you left it.</p>
          : why === "lost" ? <p>Your planner is safe there. Check your connection, then try again.</p>
          : <Agree needs={needs} ticked={ticked} busy={is === "busy"} onTick={setTicked} />}
        {is === "failed" && <p role="alert">That didn’t work. Try again in a moment.</p>}
        {why === "out" ? <a className="pl-btn pl-btn--main" href={loginTo("/year/write")}>Log in</a>
          : <button type="submit" className="pl-btn pl-btn--main" aria-disabled={!needs.every((c) => ticked.includes(c.key))}>{is === "busy" ? "One moment" : why === "agree" ? "Open my planner" : "Try again"}</button>}
        {why !== "lost" && <button type="button" className="pl-link pl-link--light pl-toshelf" onClick={onNew}>Start a new book in this browser</button>}
      </form>
    </main>
  );
}
