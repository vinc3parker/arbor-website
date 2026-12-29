"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { cross, current, type Book } from "@/lib/planner/book";
import { leftAt, take } from "@/lib/planner/room";

// Shared pieces of the planner's screens, and the book context every slip
// reads from and writes to.

export const LOGO = "/brand/arbor_mark_reverse.png";

export interface BookCtx {
  book: Book;
  update: (fn: (b: Book) => Book) => void;
  photos: Record<string, string>;
  addPhoto: (file: File) => Promise<string>;
  /** Save it to their Arbor account. Null once it's there. */
  toAccount: (() => void) | null;
  /** From a slip: carry on at another place, turning the page if that's where it is. */
  turnTo?: (k: string) => void;
}

export const Ctx = createContext<BookCtx | null>(null);

export function useBook(): BookCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useBook outside the planner");
  return c;
}

/** Keep a field to its room as they type or paste. What won't fit isn't taken, and the count says so. */
export function keepTo(el: HTMLTextAreaElement | HTMLInputElement, was: string, room?: (t: string) => number): string {
  if (!room) return el.value;
  const { text, caret } = take(was, el.value, room);
  if (caret == null) return text;
  el.value = text;
  el.setSelectionRange(caret, caret);
  const count = el.closest(".pl-line")?.querySelector(".pl-left");
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) count?.animate({ transform: ["none", "translateX(-4px)", "translateX(4px)", "translateX(-2px)", "none"] }, { duration: 300, easing: "ease-in-out" });
  return text;
}

/** How much more a line will take, once it's nearly full. */
export function Left({ n }: { n: number }) {
  const k = Math.floor(n);
  if (k > 20) return null;
  const full = "That’s all there’s room for";
  return (
    <>
      <span className="pl-left" data-full={k <= 0 || undefined} aria-hidden="true">{k < 0 ? `About ${-k} letters too long for the page` : k === 0 ? full : k === 1 ? "Room for 1 more letter" : `Room for ${k} more letters`}</span>
      <span className="pl-sr" role="status">{k <= 0 ? full : "Nearly full"}</span>
    </>
  );
}

/** A textarea that grows with its text, on ruled lines. `room` says how many letters would be left if it said that. */
export function Ink({ value, onChange, lines = 1, placeholder, label, readOnly, id, room, next }: { room?: (t: string) => number; next?: boolean; value: string; onChange?: (v: string) => void; lines?: number; placeholder?: string; label: string; readOnly?: boolean; id?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  // A phone's keyboard holds a word until it's finished, and mustn't have it changed under it.
  const held = useRef<string | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.max(lines * 28, Math.ceil(el.scrollHeight / 28) * 28) + "px";
  }, [value, lines]);
  return (
    <textarea
      ref={ref}
      id={id}
      className="pl-ink"
      aria-label={label}
      rows={lines}
      value={value}
      placeholder={placeholder}
      readOnly={readOnly}
      enterKeyHint={next ? "next" : undefined}
      onCompositionStart={() => { held.current = value; }}
      onCompositionEnd={(e) => { const was = held.current ?? value; held.current = null; onChange?.(keepTo(e.currentTarget, was, room)); }}
      onChange={(e) => onChange?.(held.current === null ? keepTo(e.target, value, room) : e.target.value)}
    />
  );
}

/** A line of dry ink: it can be crossed out and written beside, never rubbed out. */
export function DryLine({ path, label, lines = 1 }: { path: string; label: string; lines?: number }) {
  const { book, update } = useBook();
  const [crossing, setCrossing] = useState(false);
  const [draft, setDraft] = useState("");
  const c = book.crossings[path];
  const value = current(book, path);
  const room = (t: string) => leftAt(book, path, t, true);
  return crossing ? (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div className="pl-dry pl-struck">{value}</div>
      <Ink label={`Write beside: ${label}`} value={draft} lines={lines} onChange={setDraft} placeholder="Write it again" room={room} />
      <Left n={room(draft)} />
      <div style={{ display: "flex", gap: 14 }}>
        <button type="button" className="pl-link" onClick={() => { if (draft.trim()) update((b) => cross(b, path, draft.trim())); setCrossing(false); }}>Keep the new line</button>
        <button type="button" className="pl-link" style={{ color: "var(--ink-3)" }} onClick={() => setCrossing(false)}>Cancel</button>
      </div>
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div className="pl-dry">
        {c && <span className="pl-struck">{c.original} </span>}
        {value || <span style={{ color: "var(--ink-3)" }}> </span>}
      </div>
      {value && (
        <button type="button" className="pl-link" style={{ alignSelf: "flex-start", fontWeight: 400, fontSize: 12 }} onClick={() => { setDraft(value); setCrossing(true); }}>
          Cross out and write beside
        </button>
      )}
    </div>
  );
}

export function Chips({ options, value, onChange, multi, max, label, fits }: { /** Whether the page has room for these together. */ fits?: (v: string[]) => boolean; options: string[]; value: string | string[]; onChange: (v: string | string[]) => void; multi?: boolean; max?: number; label: string }) {
  const sel = Array.isArray(value) ? value : value ? [value] : [];
  return (
    <div className="pl-chips" role="group" aria-label={label}>
      {options.map((o) => {
        const on = sel.includes(o);
        return (
          <button
            key={o}
            type="button"
            className="pl-chip"
            aria-pressed={on}
            disabled={!on && !!fits && !fits([...sel, o])}
            onClick={() => {
              if (!multi) return onChange(on ? "" : o);
              if (on) return onChange(sel.filter((x) => x !== o));
              if (max && sel.length >= max) return;
              onChange([...sel, o]);
            }}
          >
            {multi && on && max && max > 1 && sel.length > 1 && label.includes("first") ? `${sel.indexOf(o) + 1}  ${o}` : o}
          </button>
        );
      })}
    </div>
  );
}

export function useObjectUrls(ids: string[], load: (id: string) => Promise<Blob | null>): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = ids.join(",");
  useEffect(() => {
    let alive = true;
    const made: string[] = [];
    (async () => {
      const out: Record<string, string> = {};
      for (const id of ids) {
        const blob = await load(id).catch(() => null);
        if (blob) {
          out[id] = URL.createObjectURL(blob);
          made.push(out[id]);
        }
      }
      if (alive) setUrls(out);
    })();
    return () => {
      alive = false;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return urls;
}

/** An iPhone or iPad. There a download opens over the planner, so things are kept from the share sheet, which can save them. */
export const onApplePhone = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));

/** Hand them a file to keep. "again" means the phone wants another press first, because making it took a while. */
export async function keepFile(file: File): Promise<"kept" | "closed" | "again"> {
  // The share sheet can only put dates in a folder. Opened as a link, they go to the calendar. Whether they press Add All there, we can't see.
  if (onApplePhone() && file.type === "text/calendar") {
    const url = URL.createObjectURL(file);
    window.location.assign(url);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return "closed";
  }
  if (onApplePhone() && navigator.canShare?.({ files: [file] })) return shareFile(file);
  download(file, file.name);
  return "kept";
}

export async function shareFile(file: File): Promise<"kept" | "closed" | "again"> {
  try {
    await navigator.share({ files: [file] });
    return "kept";
  } catch (e) {
    return (e as Error).name === "NotAllowedError" ? "again" : "closed";
  }
}

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
