"use client";

import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { chapterOpen, type Book } from "@/lib/planner/book";
import { BOARD, COLOURS, TILE_LONGEST, addPieces, changePiece, frameFor, layOut, movePiece, pieces, putBack, reach, removePiece, settle, tileSize, type NewPiece, type Piece } from "@/lib/planner/board";
import { getPhoto } from "@/lib/planner/store";
import { Ctx } from "../ui";
import { bringAcross, growOf, overKeyboard, slideAtEdge } from "./across";
import { PageCtx } from "./Spot";

// The board's canvas, one page of it. Both pages of the spread share what's picked up and where it is while it's being
// dragged, so a picture can be carried over the fold from one page to the other.
//
// On a phone the board is close up, and a drag slides the book. So a piece is pressed first to pick it up, and only then
// does dragging move it. Held near the side of the screen, it takes the book along (across.ts).

interface Hold { sel: string | null; pan: boolean; live: { id: string; patch: Partial<Piece> } | null; /** The book as it was before it was laid out for them, and the board that made. */ back: { from: Book; made: string } | null }
let hold: Hold = { sel: null, pan: false, live: null, back: null };
const watching = new Set<() => void>();
const say = (next: Partial<Hold>) => { hold = { ...hold, ...next }; watching.forEach((f) => f()); };
const watch = (f: () => void) => { watching.add(f); return () => { watching.delete(f); }; };
const useHold = () => useSyncExternalStore(watch, () => hold, () => hold);

const SERIF = "var(--font-newsreader), Newsreader, Georgia, serif";
const TILE: Record<string, [string, string]> = { sage: ["#74876a", "#f6efe0"], paper: ["#e9dcc0", "#1f1a14"], amber: ["#c98a4b", "#241a15"], dark: ["#3b2a22", "#f3e7d3"] };
const NAMES: Record<string, string> = { paper: "Paper", sage: "Sage", amber: "Amber", dark: "Cocoa" };

/** Where on the spread a pointer is: which page, and where on it in the page's own 559 × 794. */
function pageAt(cx: number, cy: number, only?: number): { p: 0 | 1; x: number; y: number } | undefined {
  const els = [...document.querySelectorAll<HTMLElement>("[data-board]")].filter((el) => only == null || Number(el.dataset.board) === only);
  if (!els.length) return undefined;
  const far = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return cx < r.left ? r.left - cx : cx > r.right ? cx - r.right : 0; };
  const el = els.reduce((a, b) => (far(b) < far(a) ? b : a));
  const r = el.getBoundingClientRect();
  return { p: Number(el.dataset.board) ? 1 : 0, x: ((cx - r.left) / r.width) * BOARD.w, y: ((cy - r.top) / r.height) * BOARD.h };
}

/** Follow the pointer until it lifts. On the window, so it carries on when the piece is drawn on the other page. */
function follow(move: (e: PointerEvent) => void, done: () => void) {
  const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); done(); };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}

const newId = () => `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Keep a photo, and find its shape from the copy that's kept, which every browser can read. */
async function keepPhoto(file: File, add: (f: File) => Promise<string>): Promise<{ photo: string; w: number; h: number; a: number }> {
  const photo = await add(file);
  try {
    const bmp = await createImageBitmap((await getPhoto(photo))!);
    const shape = frameFor(bmp.width, bmp.height);
    bmp.close();
    return { photo, ...shape };
  } catch { return { photo, ...frameFor(0, 0) }; }
}

function Face({ p, url, open }: { p: Piece; url?: string; open: boolean }) {
  const frame: CSSProperties = { position: "absolute", inset: 0, overflow: "hidden", borderRadius: 2, boxShadow: "0 0 0 1px rgba(60,35,15,.12), var(--lift, 0 1px 2px rgba(60,35,15,.22), 0 6px 12px -6px rgba(60,35,15,.4))" };
  if (p.kind === "photo") {
    const at = `${p.ox ?? 50}% ${p.oy ?? 50}%`;
    return (
      <div style={{ ...frame, background: url ? "#d8ccb4" : "repeating-linear-gradient(45deg,rgba(60,45,30,.08) 0 6px,#e9dcc0 6px 12px)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a photo kept on their own device, shown from memory */}
        {url && <img src={url} alt="" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: at, transform: `scale(${p.zoom ?? 1})`, transformOrigin: at, userSelect: "none", pointerEvents: "none" }} />}
      </div>
    );
  }
  const [bg, fg] = TILE[p.colour ?? "paper"] ?? TILE.paper;
  const text = p.text || (open ? "A few words" : "");
  return (
    <div style={{ ...frame, background: bg, color: fg, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 6%", fontFamily: SERIF, fontStyle: "italic", fontSize: tileSize(text, p.w, p.h), lineHeight: 1.15, textWrap: "balance", overflowWrap: "anywhere" }}>
      <span style={p.text ? undefined : { opacity: 0.55 }}>{text}</span>
    </div>
  );
}

/** Choose photos from their device. `many` takes as many as they like at once. */
function PhotoChip({ label, many, onPhotos }: { label: string; many?: boolean; onPhotos: (kept: Awaited<ReturnType<typeof keepPhoto>>[]) => void }) {
  const ctx = useContext(Ctx)!;
  const [at, setAt] = useState<{ n: number; of: number } | null>(null);
  const [bad, setBad] = useState(0);
  const add = async (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])];
    if (!files.length) return;
    setBad(0);
    const kept: Awaited<ReturnType<typeof keepPhoto>>[] = [];
    // One at a time: a phone can't hold twenty full-size photos open at once.
    for (const [i, f] of files.entries()) {
      setAt({ n: i + 1, of: files.length });
      try { kept.push(await keepPhoto(f, ctx.addPhoto)); } catch { /* counted below */ }
    }
    input.value = ""; // so the same one can be chosen again
    setAt(null);
    setBad(files.length - kept.length);
    if (kept.length) onPhotos(kept);
  };
  return (
    <>
      <label className="pl-chip" aria-busy={!!at}>
        <span aria-live="polite">{!at ? label : at.of > 1 ? `Adding ${at.n} of ${at.of}` : "Adding your photo"}</span>
        <input type="file" accept="image/*,.heic,.heif" multiple={many} disabled={!!at} className="pl-sr" onChange={(e) => add(e.currentTarget)} />
      </label>
      {bad > 0 && <p className="pl-slipnote pl-boardbad" role="alert">{bad === 1 ? "One photo wouldn’t open. Try a screenshot of it." : `${bad} photos wouldn’t open. Try screenshots of them.`}</p>}
    </>
  );
}

/** Above the board: more photos, more words, and laying it all out. */
function Bar({ b, style, short }: { b: Book; style: CSSProperties; short: boolean }) {
  const ctx = useContext(Ctx)!;
  const { back } = useHold();
  const [now, laid] = useMemo(() => [pieces(b), pieces(layOut(b))].map((x) => JSON.stringify(x)), [b]);
  const undo = back && back.made === now;
  const add = (more: NewPiece[]) => { ctx.update((was) => addPieces(was, more)); say({ sel: more.length === 1 ? more[0].id : null, pan: false }); };
  return (
    <div className="pl-boardbar pl-noprint" data-boardtool style={style}>
      <PhotoChip label="Add photos" many onPhotos={(kept) => add(kept.map((k) => ({ id: newId(), kind: "photo", ...k })))} />
      <button type="button" className="pl-chip" onClick={() => add([{ id: newId(), kind: "note", text: "", colour: "paper", w: 130, h: 96, a: 1.35 }])}>Add words</button>
      {undo
        ? <button type="button" className="pl-chip" onClick={() => { ctx.update((was) => putBack(was, back.from)); say({ sel: null, back: null }); }}>Put it back</button>
        : now !== laid && <button type="button" className="pl-chip" onClick={() => { say({ sel: null, back: { from: b, made: laid } }); ctx.update(layOut); }}>{short ? "Lay it out" : "Lay it out for me"}</button>}
    </div>
  );
}

/** What can be done to the piece that's picked up. It lies flat under the piece, however the piece is turned. */
function Tools({ p, grow }: { p: Piece; grow: number }) {
  const ctx = useContext(Ctx)!;
  const { pan, live } = useHold();
  const { across } = useContext(PageCtx);
  const box = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLInputElement>(null);
  const own = p.kind === "note" && !p.see;
  const fresh = own && !p.text;
  useEffect(() => { if (fresh) words.current?.focus({ preventScroll: true }); }, [fresh, p.id]);
  // On a phone the book slides so what can be done to it is in sight, wherever it's put down.
  const still = !live;
  useEffect(() => { if (across && still) bringAcross(box.current!, document.querySelector(`[data-piece="${p.id}"]`)); }, [across, still, grow, p.id, p.p, p.x]);
  useEffect(() => { if (across && own) return overKeyboard(box.current!); }, [across, p.id, own]);
  const change = (patch: Partial<Piece>) => ctx.update((was) => changePiece(was, p.id, patch));
  const out = () => { ctx.update((was) => removePiece(was, p.id)); say({ sel: null }); };
  const far = reach(p) + 34 * grow;
  // Under the piece, unless that would cover the foot of the page. Over it if there's no room above either.
  const tall = (own ? 160 : p.kind === "note" ? 110 : 150) * grow;
  const under = p.y + far < Math.min(BOARD.bottom - 60, BOARD.h - 8 - tall);
  const over = !under && p.y - far - tall < 8;
  const half = 146 * grow + 12;
  return (
    <div
      ref={box} className="pl-boardtools pl-noprint" data-boardtool
      style={{ left: Math.min(BOARD.w - half, Math.max(half, p.x)), top: under ? p.y + far : undefined, bottom: under ? undefined : over ? BOARD.h - BOARD.bottom : BOARD.h - (p.y - far), transform: grow > 1 ? `scale(${grow})` : undefined, transformOrigin: under ? "50% 0" : "50% 100%" }}
    >
      {own && <input ref={words} className="pl-boardwords" aria-label="The words" placeholder="A few words" maxLength={TILE_LONGEST} value={p.text ?? ""} onChange={(e) => change({ text: e.currentTarget.value })} />}
      {p.kind === "photo" && (
        <>
          <label className="pl-boardzoom">Closer<input type="range" min={1} max={4} step={0.05} value={p.zoom ?? 1} onChange={(e) => change({ zoom: Number(e.currentTarget.value) })} /></label>
          <button type="button" className="pl-chip" aria-pressed={pan} onClick={() => say({ pan: !pan })}>Move it in its frame</button>
        </>
      )}
      {/* The photo goes in the frame that's there, so nothing else on the board has to move. */}
      <PhotoChip key={p.id} label={p.kind === "photo" ? "Change the photo" : "Add a photo"} onPhotos={([k]) => change({ kind: "photo", photo: k.photo, a: k.a, zoom: 1, ox: 50, oy: 50 })} />
      {p.kind === "photo" && p.text && <button type="button" className="pl-chip" onClick={() => { say({ pan: false }); change({ kind: "note", photo: undefined, a: undefined }); }}>Show the words</button>}
      {p.kind === "note" && (
        <span role="group" aria-label="Its colour" style={{ display: "flex" }}>
          {COLOURS.map((c) => <button key={c} type="button" className="pl-swatch" data-colour={c} aria-label={NAMES[c]} title={NAMES[c]} aria-pressed={(p.colour ?? "paper") === c} onClick={() => change({ colour: c })} />)}
        </span>
      )}
      <button type="button" className="pl-chip" onClick={out}>Take it off</button>
    </div>
  );
}

/** One page of the board. `page` is 0 for the left and 1 for the right. `foot` lies under it, once they've found their way about. */
export function BoardCanvas({ b, page, photos, foot }: { b: Book; page: 0 | 1; photos: Record<string, string>; foot?: ReactNode }) {
  const ctx = useContext(Ctx);
  const { across, pick } = useContext(PageCtx);
  const { sel, pan, live } = useHold();
  const open = !!ctx && !!pick && !b.sealedAt && !b.dry.c5 && chapterOpen(b, "c5");
  const all = pieces(b).map((p) => (live?.id === p.id ? settle({ ...p, ...live.patch }) : p));
  const here = all.filter((p) => p.p === page);
  const picked = open ? here.find((p) => p.id === sel) : undefined;

  // Pressing anywhere else puts the piece down.
  useEffect(() => {
    if (!picked) return;
    const away = (e: PointerEvent) => { if (!(e.target as Element).closest?.("[data-piece],[data-boardtool]")) say({ sel: null, pan: false }); };
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") say({ sel: null, pan: false }); };
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", away); window.removeEventListener("keydown", esc); };
  }, [picked]);

  // Carried over the fold, a piece is drawn afresh on the other page. It takes the keyboard with it, unless they're typing.
  const holding = picked?.id;
  useEffect(() => {
    if (holding && (!document.activeElement || document.activeElement === document.body)) document.querySelector<HTMLElement>(`[data-piece="${holding}"]`)?.focus({ preventScroll: true });
  }, [holding]);

  // Close up on a phone the page is drawn smaller, but what's there to press or read keeps its own size.
  const box = useRef<HTMLDivElement>(null);
  const [grow, setGrow] = useState(1);
  useLayoutEffect(() => {
    if (!across) return;
    const el = box.current!;
    const o = new ResizeObserver(() => setGrow(growOf(el)));
    o.observe(el.closest(".pl-fit") ?? el);
    return () => o.disconnect();
  }, [across]);
  const bigger: CSSProperties = grow > 1 ? { transform: `scale(${grow})` } : {};

  const commit = (id: string) => { const l = hold.live; say({ live: null }); if (l?.id === id) ctx!.update((was) => movePiece(was, id, l.patch)); };

  const drag = (e: ReactPointerEvent, p: Piece) => {
    if (!open || e.button > 0 || (across && sel !== p.id)) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).focus({ preventScroll: true });
    const from = pageAt(e.clientX, e.clientY, p.p);
    const inFrame = pan && sel === p.id && p.kind === "photo";
    say({ sel: p.id, pan: inFrame });
    if (!from) return;
    const [sx, sy] = [e.clientX, e.clientY];
    let moved = false;
    let last: PointerEvent | undefined;
    const slide = across && !inFrame ? slideAtEdge(e.currentTarget, () => last && put(last)) : undefined;
    const put = (m: PointerEvent) => {
      if (!moved && Math.hypot(m.clientX - sx, m.clientY - sy) < 4) return;
      moved = true;
      last = m;
      slide?.at(m.clientX);
      const at = inFrame ? pageAt(m.clientX, m.clientY, p.p) : pageAt(m.clientX, m.clientY);
      if (!at) return;
      if (inFrame) {
        const k = 100 / Math.max(1, (p.zoom ?? 1) - 0.6);
        say({ live: { id: p.id, patch: { ox: (p.ox ?? 50) - ((at.x - from.x) / p.w) * k, oy: (p.oy ?? 50) - ((at.y - from.y) / p.h) * k } } });
      } else say({ live: { id: p.id, patch: { p: at.p, x: at.x - (from.x - p.x), y: at.y - (from.y - p.y) } } });
    };
    follow(put, () => { slide?.stop(); commit(p.id); });
  };

  /** From the middle of the piece to the pointer, as the piece sees it: turned back to upright. */
  const handle = (e: ReactPointerEvent, p: Piece, what: "size" | "turn") => {
    e.preventDefault();
    e.stopPropagation();
    follow((m) => {
      const at = pageAt(m.clientX, m.clientY, p.p);
      if (!at) return;
      const [dx, dy] = [at.x - p.x, at.y - p.y];
      if (what === "turn") {
        const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        const to = ((deg + 540) % 360) - 180;
        say({ live: { id: p.id, patch: { r: Math.abs(to) < 4 ? 0 : to } } });
      } else {
        const a = (-p.r * Math.PI) / 180;
        const [lx, ly] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
        say({ live: { id: p.id, patch: { w: Math.abs(lx) * 2, h: Math.abs(ly) * 2 } } });
      }
    }, () => commit(p.id));
  };

  const keys = (e: KeyboardEvent, p: Piece) => {
    if (!open || e.target !== e.currentTarget) return;
    const step = e.shiftKey ? 1 : 8;
    const by: Record<string, Partial<Piece>> = {
      ArrowLeft: e.altKey ? { r: p.r - 5 } : { x: p.x - step }, ArrowRight: e.altKey ? { r: p.r + 5 } : { x: p.x + step },
      ArrowUp: { y: p.y - step }, ArrowDown: { y: p.y + step },
      "+": { w: p.w * 1.08, h: p.h * 1.08 }, "=": { w: p.w * 1.08, h: p.h * 1.08 }, "-": { w: p.w / 1.08, h: p.h / 1.08 },
    };
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); say({ sel: p.id }); return; }
    if ((e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); ctx!.update((was) => removePiece(was, p.id)); say({ sel: null }); return; }
    const patch = by[e.key];
    if (!patch) return;
    e.preventDefault();
    // Over the fold with the arrows, too.
    const over = patch.x != null && (patch.x < BOARD.left - 1 && p.p === 1 ? { p: 0 as const, x: BOARD.right } : patch.x > BOARD.right + 1 && p.p === 0 ? { p: 1 as const, x: BOARD.left } : null);
    say({ sel: p.id });
    ctx!.update((was) => movePiece(was, p.id, over || patch));
  };

  const name = (p: Piece) => (p.kind === "photo" ? (p.text ? `A photo for “${p.text}”` : "A photo") : p.text ? `“${p.text}”` : "A few words");
  const layer = (
    <div ref={box} data-board={page} style={{ position: "absolute", left: 0, top: 0, width: BOARD.w, height: BOARD.h, pointerEvents: "none" }}>
      {here.map((p, z) => {
        const on = picked?.id === p.id;
        return (
          <div
            key={p.id} data-piece={p.id} className="pl-piece" data-on={on || undefined} data-open={open || undefined}
            {...(open ? { role: "button", tabIndex: 0, "aria-label": `${name(p)}. ${across && !on ? "Press it to pick it up" : "Drag it, or move it with the arrow keys"}.`, "aria-pressed": on } : {})}
            onPointerDown={(e) => drag(e, p)} onKeyDown={(e) => keys(e, p)}
            onClick={open && across && !on ? () => say({ sel: p.id, pan: false }) : undefined}
            style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, transform: `translate(-50%,-50%) rotate(${p.r}deg)`, zIndex: on ? 500 : z + 1, pointerEvents: open ? "auto" : "none", touchAction: across && !on ? undefined : "none", cursor: open ? (on && pan && p.kind === "photo" ? "move" : "grab") : undefined }}
          >
            <Face p={p} url={p.photo ? photos[p.photo] : undefined} open={open} />
            {on && (
              <>
                <span className="pl-boardturn pl-noprint" aria-hidden="true" style={bigger} onPointerDown={(e) => handle(e, p, "turn")} />
                <span className="pl-boardsize pl-noprint" aria-hidden="true" style={bigger} onPointerDown={(e) => handle(e, p, "size")} />
              </>
            )}
          </div>
        );
      })}
      {picked && <Tools p={picked} grow={grow} />}
    </div>
  );
  // How it works, until they've done something to it. Then the line it's all for.
  const hint = open && !b.answers["c5.board"] && (all.length ? "Press anything to add a photo or move it." : "Gather things on page 23 and they come here. Or add your photos.");
  return (
    <>
      {open && page === 1 && <Bar b={b} short={!!across} style={{ ...bigger, transformOrigin: "100% 0", ...(across ? { top: 12, right: 24, maxWidth: 511 / grow } : {}) }} />}
      {layer}
      {page === 0 && <div style={{ position: "absolute", left: 60, right: 56, bottom: 68 }}>{hint ? <div style={{ fontSize: 15 * grow, lineHeight: 1.35, color: "#5b4a36" }}>{hint}</div> : foot}</div>}
    </>
  );
}
