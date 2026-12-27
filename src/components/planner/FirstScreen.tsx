"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { inApp, ownBrowser } from "@/lib/planner/inApp";
import { openFile } from "@/lib/planner/store";

/** For someone whose browser has lost their book, or who's on another device: a copy they kept, opened again. */
export function OpenSaved() {
  const router = useRouter();
  const [says, setSays] = useState("");
  return (
    <>
      <label className="pl-link pl-link--light pl-opensaved">
        Open a saved book
        <input type="file" accept=".json,application/json" className="pl-sr" onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          const got = await openFile(file);
          if ("says" in got) setSays(got.says);
          else router.push(`/year/write?b=${got.book.id}`);
        }} />
      </label>
      {says && <p className="pl-hint" role="alert">{says}</p>}
    </>
  );
}

const never = () => () => {};
const SEEN = "arbor-planner-inapp";

/** Inside Instagram and the like: open it in their own browser before they begin. */
export function OpenElsewhere() {
  const app = useSyncExternalStore(never, () => inApp(navigator.userAgent), () => "");
  const box = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (app && !sessionStorage.getItem(SEEN)) box.current?.showModal(); }, [app]);
  if (!app) return null;
  const browser = ownBrowser(navigator.userAgent);
  const link = `${window.location.origin}/year`;
  return (
    <dialog ref={box} className="pl-elsewhere" aria-labelledby="pl-elsewhere" onClose={() => sessionStorage.setItem(SEEN, "1")}>
      <h2 id="pl-elsewhere" className="serif">Open this in {browser} first</h2>
      <p>{app}’s browser can lose a book, and it may not let you save one.</p>
      <p>{app === "Instagram" ? <>Press <b>•••</b> at the top, then <b>Open in external browser</b>.</> : <>Look in {app}’s menu for <b>Open in browser</b>, or copy the link and paste it into {browser}.</>}</p>
      <div className="pl-slipfoot">
        <button type="button" className="pl-link" onClick={() => box.current?.close()}>Carry on here</button>
        <button type="button" className="pl-btn" onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true), () => window.prompt("Copy this link", link))}>{copied ? "Link copied" : "Copy the link"}</button>
      </div>
    </dialog>
  );
}
