"use client";

import { useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { set } from "@/lib/planner/book";
import { CONSTELLATIONS, KINDS, chosenConstellation, nearestThree, type Constellation } from "@/lib/planner/constellations";
import { track } from "@/lib/planner/analytics";
import { ConstellationArt } from "./ConstellationArt";
import { download, useBook } from "./ui";

// Choosing and sharing the constellation Part II ends with. The book draws it (book/Sky.tsx).

/** The share image: the figure on the night sky, its name, and nothing of theirs. */
async function shareImage(c: Constellation, year: number): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const x = canvas.getContext("2d")!;
  x.fillStyle = "#18202c";
  x.fillRect(0, 0, W, H);
  const svg = renderToStaticMarkup(<ConstellationArt c={c} size={820} twinkle={false} />).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  const img = new Image();
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("svg")); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
  x.drawImage(img, (W - 820) / 2, 150, 820, 820);
  const root = document.querySelector(".pl") ?? document.body;
  const serif = getComputedStyle(root).getPropertyValue("--font-newsreader").trim() || "Georgia";
  const sans = getComputedStyle(root).getPropertyValue("--font-poppins").trim() || "system-ui";
  x.textAlign = "center";
  x.fillStyle = "#e0a866";
  x.font = `500 26px ${sans}`;
  x.fillText(`Who I’ve been in ${year - 1}`, W / 2, 1060);
  x.fillStyle = "#f3e7d3";
  x.font = `64px ${serif}`;
  x.fillText(`The ${c.name}`, W / 2, 1140);
  x.fillStyle = "#a8977d";
  x.font = `500 26px ${sans}`;
  x.fillText("Arbor Planner  ·  arborapps.co/year", W / 2, 1270);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("No image"))), "image/png"));
}

/** One figure to choose: its shape, its name, and what someone who was this did. */
function Shape({ c, on, pick }: { c: Constellation; on: boolean; pick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} className="pl-figure" onClick={pick}>
      <ConstellationArt c={c} size={72} twinkle={false} sky={false} />
      <span><b>The {c.name}</b>You {c.line}.</span>
    </button>
  );
}

/** Which one were they? The three nearest first, then all of them. The sky is opposite, so their stars move as they choose. */
export function ConstellationMark() {
  const { book, update } = useBook();
  const c = chosenConstellation(book);
  // Set as the slip opens, so nothing moves under their finger as they try them.
  const [first] = useState(() => [...new Set([...(c ? [c] : []), ...nearestThree(book)])]);
  const [all, setAll] = useState(false);
  const row = (x: Constellation) => <Shape key={x.id} c={x} on={x.id === c?.id} pick={() => update((b) => set(b, "mark.c2", x.id))} />;
  const share = async (one: Constellation) => {
    const blob = await shareImage(one, book.year);
    const file = new File([blob], `arbor-${book.year}-${one.id}.png`, { type: "image/png" });
    track({ name: "planner_output", params: { output: "share" } });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else download(blob, file.name);
    } catch { /* closed the share sheet */ }
  };
  return (
    <div role="radiogroup" aria-label="Which of these were you this year?" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="serif" style={{ fontSize: 24, lineHeight: 1.2, marginBottom: 4, textWrap: "balance" }}>Which of these were you this year?</div>
      {all ? KINDS.map((k) => <div key={k} style={{ display: "flex", flexDirection: "column", gap: 10 }}><span className="serif" style={{ fontSize: 17, marginTop: 8 }}>{k}</span>{CONSTELLATIONS.filter((x) => x.kind === k).map(row)}</div>) : first.map(row)}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
        <button type="button" className="pl-link pl-link--light" onClick={() => setAll(!all)}>{all ? "Just the nearest" : `See all ${CONSTELLATIONS.length}`}</button>
        {c && <button type="button" className="pl-link pl-link--light" onClick={() => share(c)}>Share it</button>}
      </div>
    </div>
  );
}
