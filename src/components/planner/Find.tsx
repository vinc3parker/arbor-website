"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TILE_LONGEST, addPieces, four, goesWith, pieces, removePiece } from "@/lib/planner/board";
import type { Book } from "@/lib/planner/book";
import { FROM, MOST_LETTERS, MOST_PAGES, type Found } from "@/lib/planner/find";
import { PhotoChip, copied, keepPhoto, newId, usePasted, type Kept } from "./Photos";
import { useBook } from "./ui";

// Filling one of the four on the board (pages 24 and 25): search for photos, paste one copied from anywhere, use their own, or
// put it in words. Each goes on the board as it's pressed, on the page beside this.

interface Answer { found: Found[]; off?: boolean }
/** What's been searched for since the planner was opened, so going back to one is instant. */
const seen = new Map<string, Promise<Answer>>();
function find(q: string, page: number): Promise<Answer> {
  const key = `${page}|${q.toLowerCase()}`;
  const had = seen.get(key);
  if (had) return had;
  const got = fetch(`/year/photos?${new URLSearchParams({ q, page: String(page) })}`).then((r) => {
    if (!r.ok) throw new Error("photos");
    return r.json() as Promise<Answer>;
  });
  seen.set(key, got);
  got.catch(() => seen.delete(key)); // so they can try again
  return got;
}

/** Three columns, each photo on the shortest, so more can be added without moving the ones that are there. */
function columns(found: Found[]): Found[][] {
  const out: Found[][] = [[], [], []];
  const high = [0, 0, 0];
  for (const f of found) { const i = high.indexOf(Math.min(...high)); out[i].push(f); high[i] += f.h / f.w; }
  return out;
}

const COPY = "Right-click a picture, or press and hold it on a phone, and choose Copy. Then come back and paste it.";
const SAID = {
  none: `That wasn’t a picture. ${COPY}`,
  blocked: "Your browser didn’t allow that. Save the picture instead, and add it from your own photos.",
  bad: "That picture wouldn’t open. Try another, or a screenshot of it.",
  late: "That photo didn’t load. Press it again, or try another.",
};

export function FindSlip({ g }: { g: number }) {
  const { book, update, addPhoto } = useBook();
  const name = four(book)[g];
  const [q, setQ] = useState(name);
  const [asked, setAsked] = useState(name);
  const [found, setFound] = useState<Found[]>([]);
  const [page, setPage] = useState(1);
  const [is, setIs] = useState<"looking" | "here" | "off" | "down">("looking");
  const [more, setMore] = useState(true);
  const [adding, setAdding] = useState<string[]>([]);
  const [gone, setGone] = useState<string[]>([]);
  const [said, setSaid] = useState<keyof typeof SAID>();
  const turn = useRef(0);
  const res = useRef<HTMLDivElement>(null);

  const show = (n: number, to: number, a: Answer | undefined) => {
    // An answer that comes back late isn't to what they're looking for now.
    if (turn.current !== n) return;
    if (!a) { setIs(to > 1 ? "here" : "down"); setMore(false); return; }
    setFound((was) => (to > 1 ? [...was, ...a.found.filter((f) => !was.some((x) => x.id === f.id))] : a.found));
    setMore(a.found.length > 0 && to < MOST_PAGES);
    setIs(a.off ? "off" : "here");
  };
  const look = (text: string, to = 1) => {
    const t = text.trim() || name;
    const n = ++turn.current;
    setSaid(undefined);
    if (to === 1) { setQ(t); setAsked(t); setFound([]); setIs("looking"); res.current?.scrollTo({ top: 0 }); }
    setPage(to);
    find(t, to).then((a) => show(n, to, a), () => show(n, to, undefined));
  };
  // It opens already looking for what they called it.
  useEffect(() => { const n = ++turn.current; find(name, 1).then((a) => show(n, 1, a), () => show(n, 1, undefined)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const all = pieces(book);
  const on = (f: Found) => all.find((p) => p.g === g && p.src === f.id);
  const inWords = (t: string) => all.find((p) => p.g === g && p.kind === "note" && p.text === t);
  const put = (kept: Kept[], src?: string) => update((b: Book) => addPieces(b, g, kept.map((k) => ({ id: newId(), kind: "photo", ...(src ? { src } : {}), ...k }))));
  const words = (t: string) => { const is = inWords(t); update((b) => (is ? removePiece(b, is.id) : addPieces(b, g, [{ id: newId(), kind: "note", text: t }]))); };
  const keep = async (files: File[]) => {
    setSaid(undefined);
    for (const f of files) try { put([await keepPhoto(f, addPhoto)]); } catch { setSaid("bad"); }
  };
  usePasted(keep, () => setSaid("none"));

  const press = async (f: Found) => {
    const it = on(f);
    if (it) { update((b) => removePiece(b, it.id)); return; }
    if (adding.includes(f.id)) return;
    setSaid(undefined);
    setAdding((a) => [...a, f.id]);
    try {
      const r = await fetch(`/year/photos/file?${new URLSearchParams({ u: f.full })}`);
      if (!r.ok) throw new Error("photo");
      const blob = await r.blob();
      put([await keepPhoto(new File([blob], f.id, { type: blob.type }), addPhoto)], f.id);
    } catch { setSaid("late"); }
    setAdding((a) => a.filter((x) => x !== f.id));
  };

  // What they've written that goes with this. It stays as it was when the slip opened, so nothing moves under their finger.
  const [offers] = useState(() => goesWith(book, g));
  const cols = useMemo(() => columns(found.filter((f) => !gone.includes(f.id))), [found, gone]);
  // One that doesn't load is asked for once more, and left out if it still doesn't.
  const missed = (img: HTMLImageElement, f: Found) => {
    if (img.dataset.again) { setGone((x) => [...x, f.id]); return; }
    img.dataset.again = "1";
    setTimeout(() => { img.src = f.thumb; }, 700);
  };
  const off = is === "off";
  const isName = asked.toLowerCase() === name.toLowerCase();
  return (
    <div className="pl-find">
      <div className="pl-slipfor" style={{ textWrap: "balance" }}>{name}. What does it look like in your good life?</div>
      {!off && (
        <form className="pl-findbox" role="search" onSubmit={(e) => { e.preventDefault(); look(q); (document.activeElement as HTMLElement | null)?.blur(); }}>
          <svg viewBox="0 0 17 17" aria-hidden="true"><circle cx="7.2" cy="7.2" r="5.2" /><path d="M11.2 11.2l4 4" /></svg>
          <input type="search" aria-label="Search for photos" placeholder="Search for photos" value={q} maxLength={MOST_LETTERS} enterKeyHint="search" autoComplete="off" onChange={(e) => setQ(e.target.value)} />
          {/* Pixabay asks that people see where the photos are from whenever they're shown, so it stays by the results on a phone too. */}
          <a href={FROM.url} target="_blank" rel="noopener noreferrer">from {FROM.name}</a>
        </form>
      )}
      {(off || offers.length > 0) && (
        <div className={off ? "pl-chips" : "pl-findtries"} role="group" aria-label={off ? "Put it in words" : "Search for something you’ve written"}>
          {(off ? offers : [name, ...offers]).map((t) => <button key={t} type="button" className="pl-chip" aria-pressed={off ? !!inWords(t) : t === asked} onClick={() => (off ? words(t) : look(t))}>{t}</button>)}
        </div>
      )}
      {!off && (
        <div ref={res} className="pl-findres" data-none={is === "down" || (is === "here" && !found.length) || undefined} aria-busy={is === "looking"}>
          <span className="pl-sr" role="status">{is === "looking" ? "Looking" : `${found.length} photos of ${asked}`}</span>
          {is === "looking" && <div className="pl-findcols" aria-hidden="true">{[[1.3, 0.8, 1], [0.8, 1.2, 1], [1, 1, 0.8]].map((c, i) => <div key={i}>{c.map((a, j) => <i key={j} style={{ aspectRatio: a }} />)}</div>)}</div>}
          {is === "here" && found.length > 0 && (
            <div className="pl-findcols">
              {cols.map((c, i) => (
                <div key={i}>
                  {c.map((f) => (
                    <button key={f.id} type="button" aria-pressed={!!on(f)} aria-label={f.alt} aria-busy={adding.includes(f.id)} style={{ aspectRatio: f.w / f.h }} onClick={() => press(f)}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- a search result, shown while they choose and never kept from here */}
                      <img src={f.thumb} alt="" loading="lazy" draggable={false} onError={(e) => missed(e.currentTarget, f)} />
                      {on(f) && <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" /><path d="M7 12.4l3.4 3.4L17 9" /></svg>}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
          {is === "here" && !found.length && <p className="pl-slipnote">Nothing came back for “{asked}”. Try one or two plain words.</p>}
          {is === "down" && <p className="pl-slipnote" role="alert">The search isn’t answering. <button type="button" className="pl-link" onClick={() => look(asked)}>Try again</button>, or add a photo another way.</p>}
          {is === "here" && found.length > 0 && more && <button type="button" className="pl-link pl-findmore" onClick={() => look(asked, page + 1)}>Show more</button>}
        </div>
      )}
      <div className="pl-chips">
        <PhotoChip label="Your photos" many onPhotos={(kept) => { setSaid(undefined); put(kept); }} />
        {typeof navigator !== "undefined" && !!navigator.clipboard?.read && <button type="button" className="pl-chip" onClick={async () => { const c = await copied(); if (typeof c === "string") setSaid(c); else keep([c]); }}>Paste a picture</button>}
        {!off && <button type="button" className="pl-chip" disabled={isName || asked.length > TILE_LONGEST} aria-pressed={!!inWords(asked)} onClick={() => words(asked)}>In words</button>}
      </div>
      {off && <OwnWords onAdd={words} />}
      {said && <p className="pl-slipnote" role="alert">{SAID[said]}</p>}
      {!(off && said) && <p className="pl-slipnote">Copy a picture from Pinterest or anywhere else and paste it here.</p>}
    </div>
  );
}

function OwnWords({ onAdd }: { onAdd: (t: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form className="pl-addown" onSubmit={(e) => { e.preventDefault(); if (v.trim()) onAdd(v.trim()); setV(""); }}>
      <input className="pl-ink" aria-label="A few words of your own" placeholder="A few words of your own" value={v} maxLength={TILE_LONGEST} enterKeyHint="done" onChange={(e) => setV(e.target.value)} />
      <button type="submit" className="pl-link" disabled={!v.trim()}>Add</button>
    </form>
  );
}
