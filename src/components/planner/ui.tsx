"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cross, current, isDry, set, type Book } from "@/lib/planner/book";

// Shared pieces of the planner's screens, and the book context every step
// reads from and writes to.

export const LOGO = "/brand/arbor_mark_reverse.png";

export interface BookCtx {
  book: Book;
  update: (fn: (b: Book) => Book) => void;
  photos: Record<string, string>;
  addPhoto: (file: File) => Promise<string>;
}

export const Ctx = createContext<BookCtx | null>(null);

export function useBook(): BookCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useBook outside the planner");
  return c;
}

export function Arbor({ children }: { children: ReactNode }) {
  return (
    <div className="pl-arbor">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO} alt="" />
      <p style={{ margin: 0 }}>{children}</p>
    </div>
  );
}

export function Why({ children }: { children: ReactNode }) {
  return (
    <div className="pl-why">
      <b>Why</b>
      <span>{children}</span>
    </div>
  );
}

export function Paper({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return <div className="pl-paper" style={style}>{children}</div>;
}

/** A textarea that grows with its text, on ruled lines. */
export function Ink({ value, onChange, lines = 1, placeholder, label, readOnly, id }: { value: string; onChange?: (v: string) => void; lines?: number; placeholder?: string; label: string; readOnly?: boolean; id?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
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
      maxLength={2000}
      onChange={(e) => onChange?.(e.target.value)}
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
  return crossing ? (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div className="pl-dry pl-struck">{value}</div>
      <Ink label={`Write beside: ${label}`} value={draft} lines={lines} onChange={setDraft} placeholder="Write it again" />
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

/** A field bound to an answer path. Wet ink edits freely; dry ink (a finished chapter) is a DryLine. */
export function Field({ path, label, lines = 1, ph, sub }: { path: string; label: string; lines?: number; ph?: string; sub?: string }) {
  const { book, update } = useBook();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span className="pl-flabel">{label}</span>
      {sub && <span className="pl-sub">{sub}</span>}
      {isDry(book, path) ? <DryLine path={path} label={label} lines={lines} /> : (
        <Ink label={label} value={typeof book.answers[path] === "string" ? (book.answers[path] as string) : ""} lines={lines} placeholder={ph} onChange={(v) => update((b) => set(b, path, v))} />
      )}
    </div>
  );
}

export function Chips({ options, value, onChange, multi, max, label }: { options: string[]; value: string | string[]; onChange: (v: string | string[]) => void; multi?: boolean; max?: number; label: string }) {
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

export function Tabs({ tabs, at, onPick, done }: { tabs: { id: string; label: string }[]; at: number; onPick: (i: number) => void; done?: (i: number) => boolean }) {
  return (
    <div className="pl-tabs" role="tablist">
      {tabs.map((t, i) => (
        <button key={t.id} type="button" role="tab" className="pl-tab" aria-selected={i === at} data-done={done?.(i) && i !== at ? "true" : undefined} onClick={() => onPick(i)}>
          {t.label}
        </button>
      ))}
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

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
