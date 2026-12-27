"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import type { Book } from "@/lib/planner/book";
import { track } from "@/lib/planner/analytics";
import type { LineId } from "@/lib/planner/lines";
import { calm } from "./handoff";
import { Lines } from "./Lines";
import { PICTURE_NAMES, SharePicture, picturesOf, sharePicture, type PictureId, type Shape } from "./SharePicture";
import { download, onApplePhone, shareFile } from "./ui";

/** Choosing a picture to share. They see it as it'll be sent, and it's made while they look, so the press opens the share sheet at once. */
export function ShareIt({ book, photos, heading, onBack, onLine }: { book: Book; photos: Record<string, string>; heading: Ref<HTMLHeadingElement>; onBack: () => void; onLine: (line: LineId | null) => void }) {
  const ids = picturesOf(book);
  const [id, setId] = useState<PictureId>(ids[0]);
  const [shape, setShape] = useState<Shape>("story");
  const [says, setSays] = useState("");
  const [busy, setBusy] = useState(false);
  const bands = useRef<HTMLDialogElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const made = useRef(new Map<string, Promise<File>>());
  // Safari on an iPhone saves a picture from the share sheet, so there's one button there and not two that do the same.
  const phone = onApplePhone();
  const shares = typeof navigator.share === "function" && !!navigator.canShare?.({ files: [new File([""], "a.jpg", { type: "image/jpeg" })] });

  const get = (which: PictureId, as: Shape) => {
    const key = `${which} ${as} ${book.line}`;
    if (!made.current.has(key)) made.current.set(key, sharePicture(book, which, as));
    const file = made.current.get(key)!;
    file.catch(() => made.current.delete(key));
    return file;
  };
  useEffect(() => { const t = setTimeout(() => get(id, shape).catch(() => {}), 350); return () => clearTimeout(t); }, [id, shape, book.line]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape" && !bands.current?.open) onBack(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onBack]);

  /** How far a picture is from the middle of the row. Measured on the screen, because they're shown smaller than they're laid out. */
  const off = (el: Element) => { const [a, b] = [el.getBoundingClientRect(), rail.current!.getBoundingClientRect()]; return a.x + a.width / 2 - b.x - b.width / 2; };
  const show = (i: number, behavior: ScrollBehavior) => { const r = rail.current!; r.scrollTo({ left: r.scrollLeft + off(r.children[i]), behavior }); };
  const pick = (which: PictureId) => { setSays(""); setId(which); show(ids.indexOf(which), calm() ? "instant" : "smooth"); };
  // The pictures change width with their shape, so the one they're on is put back in the middle.
  useEffect(() => { show(ids.indexOf(id), "instant"); }, [shape]); // eslint-disable-line react-hooks/exhaustive-deps
  const settled = useRef<ReturnType<typeof setTimeout>>(undefined);
  const scrolled = () => {
    clearTimeout(settled.current);
    settled.current = setTimeout(() => {
      const r = rail.current;
      if (!r || r.scrollWidth <= r.clientWidth + 2) return;
      const kids = [...r.children];
      const near = kids.reduce((a, b) => (Math.abs(off(b)) < Math.abs(off(a)) ? b : a));
      setId(ids[kids.indexOf(near)]);
    }, 90);
  };

  const send = async (how: "share" | "save") => {
    if (busy) return;
    setBusy(true);
    setSays("");
    try {
      const file = await get(id, shape);
      const got = how === "save" ? (download(file, file.name), "kept") : await shareFile(file);
      if (got === "again") setSays("It’s ready. Press it once more.");
      else if (got === "kept") { track({ name: "planner_output", params: { output: "share" } }); if (how === "save") setSays("Saved with your downloads."); }
    } catch { setSays("That didn’t work. Try it once more."); }
    setBusy(false);
  };

  return (
    <section className="pl-share" aria-labelledby="pl-share">
      <header><h1 id="pl-share" ref={heading} tabIndex={-1} className="serif">Choose a picture</h1><button type="button" className="pl-link pl-link--light" onClick={onBack}>Back</button></header>
      <div ref={rail} className="pl-rail" data-shape={shape} data-count={ids.length} onScroll={scrolled} aria-hidden="true">
        {ids.map((x) => <div key={x} data-on={x === id || undefined} onClick={() => pick(x)}><SharePicture id={x} shape={shape} b={book} photos={photos} /></div>)}
      </div>
      {ids.length > 1 && <div className="pl-pictabs" role="group" aria-label="Which picture">{ids.map((x) => <button key={x} type="button" aria-pressed={x === id} onClick={() => pick(x)}>{PICTURE_NAMES[x]}</button>)}</div>}
      <div className="pl-asrow">
        <div className="pl-as" role="group" aria-label="What shape">{(["story", "post"] as const).map((x) => <button key={x} type="button" aria-pressed={shape === x} onClick={() => { setSays(""); setShape(x); }}>{x === "story" ? "Story" : "Post"}</button>)}</div>
        {id === "book" && <button type="button" className="pl-link pl-link--light pl-swap" onClick={() => { setSays(""); bands.current?.showModal(); bands.current?.querySelector("h2")?.focus(); }}>{book.line ? "Swap band" : "Add a band"}</button>}
      </div>
      <dialog ref={bands} className="pl-elsewhere pl-bands" aria-labelledby="pl-bands" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <h2 id="pl-bands" tabIndex={-1} className="serif">What kind of year is it?</h2>
        <Lines line={book.line} onPick={(line) => { bands.current?.close(); onLine(line); }} label="A line for the band" />
        <div className="pl-slipfoot"><button type="button" className="pl-link" onClick={() => bands.current?.close()}>{book.line ? "Keep this one" : "Leave it plain"}</button></div>
      </dialog>
      <div className="pl-sharego">
        {shares && <button type="button" className="pl-btn pl-btn--main" aria-busy={busy} onClick={() => send("share")}>{phone ? "Share or save it" : "Share"}</button>}
        {!(phone && shares) && <button type="button" className={`pl-btn ${shares ? "pl-btn--ghost" : "pl-btn--main"}`} aria-busy={busy} onClick={() => send("save")}>Save picture</button>}
      </div>
      <p className="pl-hint" role="status">{says}</p>
    </section>
  );
}
