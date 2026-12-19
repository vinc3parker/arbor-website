"use client";

import { renderToStaticMarkup } from "react-dom/server";
import { useState } from "react";
import { set, type Book } from "@/lib/planner/book";
import { CONSTELLATIONS, KINDS, chosenConstellation, suggestConstellation, type Constellation } from "@/lib/planner/constellations";
import { yearMoments } from "@/lib/planner/derive";
import { track } from "@/lib/planner/analytics";
import { ConstellationArt } from "./ConstellationArt";
import { download, useBook } from "./ui";

// The end of Chapter II: the year you've been living (canvas Ch2-S6).

function short(s: string): string {
  const w = s.split(/\s+/);
  return w.length > 3 ? w.slice(0, 3).join(" ") + "…" : s;
}

/** The share image: the figure on the night sky, its name, and nothing of theirs. */
async function shareImage(c: Constellation, year: number): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const x = canvas.getContext("2d")!;
  x.fillStyle = "#231915";
  x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(W / 2, 200, 40, W / 2, 200, 900);
  g.addColorStop(0, "rgba(255,180,105,.2)");
  g.addColorStop(1, "rgba(255,180,105,0)");
  x.fillStyle = g;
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
  x.fillText(`THE YEAR I’VE BEEN LIVING · ${year - 1}`, W / 2, 1060);
  x.fillStyle = "#f3e7d3";
  x.font = `64px ${serif}`;
  x.fillText(`The ${c.name}`, W / 2, 1140);
  x.fillStyle = "#a8977d";
  x.font = `500 26px ${sans}`;
  x.fillText("Arbor Planner  ·  arborapps.co/year", W / 2, 1270);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("No image"))), "image/png"));
}

export function ConstellationMark() {
  const { book, update } = useBook();
  const [choosing, setChoosing] = useState(false);
  const { c, why } = chosenConstellation(book);
  const suggested = suggestConstellation(book).id;
  // Three moments at most, so the stars stay readable.
  const labels = yearMoments(book).slice(0, 3).map(short);

  const pick = (b: Book, id: string) => set(b, "mark.c2", id === suggested ? undefined : id);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center", alignSelf: "stretch" }}>
      <ConstellationArt c={c} size={340} labels={labels} />
      <div className="serif" style={{ fontSize: 28 }}>The {c.name}</div>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: "var(--text-2)", maxWidth: 420 }}>{c.line}</p>
      <div className="pl-paper" style={{ maxWidth: 440, textAlign: "left", gap: 4, padding: "14px 18px" }}>
        <span className="pl-lbl">{c.id === suggested ? "Why this one" : "Your choice"}</span>
        <span className="serif" style={{ fontStyle: "italic", fontSize: 16, lineHeight: 1.45 }}>{c.id === suggested ? why : "This one goes in your book. Your own moments stay on the stars."}</span>
      </div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
        <button type="button" className="pl-link pl-link--light" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
          {choosing ? "Close" : "Not quite your year? Choose another."}
        </button>
        <button type="button" className="pl-link pl-link--light" style={{ fontWeight: 400 }} onClick={async () => {
          const blob = await shareImage(c, book.year);
          const file = new File([blob], `arbor-${book.year}-${c.id}.png`, { type: "image/png" });
          track({ name: "planner_output", params: { output: "share" } });
          try {
            if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
            else download(blob, file.name);
          } catch { /* closed the share sheet */ }
        }}>Share it</button>
      </div>
      {choosing && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16, alignSelf: "stretch", textAlign: "left" }}>
          {KINDS.map((k) => (
            <div key={k} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span style={{ fontSize: 12, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--amber)" }}>{k}</span>
              <div role="radiogroup" aria-label={k} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))", gap: 8 }}>
                {CONSTELLATIONS.filter((x) => x.kind === k).map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={x.id === c.id} title={x.line} onClick={() => { update((b) => pick(b, x.id)); setChoosing(false); }}
                    style={{ all: "unset", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "8px 4px", borderRadius: 10, border: `1px solid ${x.id === c.id ? "var(--amber)" : "var(--line)"}`, background: "rgba(240,226,200,.03)" }}>
                    <ConstellationArt c={x} size={72} twinkle={false} sky={false} />
                    <span style={{ fontSize: 12 }}>{x.name}{x.id === suggested ? " ·" : ""}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="pl-hint" style={{ margin: 0 }}>The dot marks Arbor’s suggestion.</p>
        </div>
      )}
    </div>
  );
}
