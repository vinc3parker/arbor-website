"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { frameFor } from "@/lib/planner/board";
import { NotKept } from "@/lib/planner/account";
import { getPhoto } from "@/lib/planner/store";
import { Ctx } from "./ui";

// Getting a photo into the book: from their device, or copied from anywhere.

export const newId = () => `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export interface Kept { photo: string; w: number; h: number; a: number }

/** Keep a photo, and find its shape from the copy that's kept, which every browser can read. */
export async function keepPhoto(file: File, add: (f: File) => Promise<string>): Promise<Kept> {
  const photo = await add(file);
  try {
    const bmp = await createImageBitmap((await getPhoto(photo))!);
    const shape = frameFor(bmp.width, bmp.height);
    bmp.close();
    return { photo, ...shape };
  } catch { return { photo, ...frameFor(0, 0) }; }
}

/** Choose photos from their device. `many` takes as many as they like at once. */
export function PhotoChip({ label, many, onPhotos }: { label: string; many?: boolean; onPhotos: (kept: Kept[]) => void }) {
  const ctx = useContext(Ctx)!;
  const [at, setAt] = useState<{ n: number; of: number } | null>(null);
  const [bad, setBad] = useState(0);
  const [lost, setLost] = useState(false);
  const add = async (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])];
    if (!files.length) return;
    setBad(0);
    setLost(false);
    const kept: Kept[] = [];
    // One at a time: a phone can't hold twenty full-size photos open at once.
    for (const [i, f] of files.entries()) {
      setAt({ n: i + 1, of: files.length });
      try { kept.push(await keepPhoto(f, ctx.addPhoto)); } catch (e) { if (e instanceof NotKept) setLost(true); }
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
      {bad > 0 && <p className="pl-slipnote pl-boardbad" role="alert">{lost ? "That didn’t reach your account. Try adding it again." : bad === 1 ? "One photo wouldn’t open. Try a screenshot of it." : `${bad} photos wouldn’t open. Try screenshots of them.`}</p>}
    </>
  );
}

const isPicture = (f: { type: string }) => f.type.startsWith("image/");
const inField = (at: EventTarget | null) => !!(at as Element | null)?.closest?.("input, textarea, [contenteditable]");

/** Pictures pasted from the keyboard. `none` is told when what they copied was a link to one, or only its page. */
export function usePasted(put: ((files: File[]) => void) | undefined, none?: () => void) {
  const now = useRef({ put, none });
  useEffect(() => { now.current = { put, none }; });
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      if (!now.current.put) return;
      const files = [...(e.clipboardData?.files ?? [])].filter(isPicture);
      if (files.length) { e.preventDefault(); now.current.put(files); } else if (!inField(e.target)) now.current.none?.();
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []);
}

/** The picture they last copied, asked for with a button: a phone has no other way. */
export async function copied(): Promise<File | "none" | "blocked"> {
  try {
    for (const item of await navigator.clipboard.read()) {
      const type = item.types.find((t) => t.startsWith("image/"));
      if (type) return new File([await item.getType(type)], "copied", { type });
    }
    return "none";
  } catch (e) { return e instanceof DOMException && e.name === "NotAllowedError" ? "blocked" : "none"; }
}
