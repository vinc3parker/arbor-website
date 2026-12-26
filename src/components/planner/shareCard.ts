import { chaptersWritten, longDate, timeLabel, type Book } from "@/lib/planner/book";
import { COVER_NAMES } from "@/lib/planner/content";
import { LAST_PAGE } from "@/lib/planner/places";
import { CLOTH, COVER_H, COVER_W, coverArt, type CoverArt } from "@/lib/planner/covers";

// The share card (docs/arbor-year.md §9), drawn on this device. Safe fields
// only: the cover, the time it took, chapters, pages and the sealed date.
// Never a word of what they wrote.

// The first 2027 set, for books begun with one.
const COVER_COLOUR: Record<string, [string, string]> = {
  contour: ["#74876a", "rgba(240,232,210,.4)"],
  tide: ["#22405a", "rgba(226,238,244,.42)"],
  marmalade: ["#d0702a", "#f3c68c"],
  meadow: ["#ebe2c8", "#c4566b"],
  kiln: ["#b0513a", "#cf7a55"],
  weave: ["#2f3f4f", "rgba(236,226,200,.2)"],
};

/** The cloth, or nothing if it can't load: the card is still drawn, on a plain board. */
const loadCloth = () => new Promise<HTMLImageElement | null>((res) => {
  const img = new Image();
  img.onload = () => res(img);
  img.onerror = () => res(null);
  img.src = CLOTH;
});

/** The book as Cover.tsx draws it: cloth, the design pressed in or laid on, the groove, the light and the pages. */
function drawBook(x: CanvasRenderingContext2D, art: CoverArt, year: number, cloth: HTMLImageElement | null, [cx, cy, cw, ch]: number[], serif: string, sans: string) {
  const em = cw / 13;
  const board = new Path2D();
  board.roundRect(0, 0, cw, ch, [em * 0.12, em * 0.42, em * 0.42, em * 0.12]);
  const slab = (by: number, fill: string) => { x.save(); x.translate(by * em, by * em); x.fillStyle = fill; x.fill(board); x.restore(); };
  const weave = (alpha: number) => {
    const p = cloth && x.createPattern(cloth, "repeat");
    if (!cloth || !p) return;
    p.setTransform(new DOMMatrix().scale((em * 10) / cloth.width));
    x.save(); x.globalAlpha = alpha; x.fillStyle = p; x.fillRect(0, 0, cw, ch); x.restore();
  };
  const wash = (g: CanvasGradient, stops: [number, string][]) => { for (const [at, tone] of stops) g.addColorStop(at, tone); x.fillStyle = g; x.fillRect(0, 0, cw, ch); };

  x.save();
  x.translate(cx, cy);
  for (const [blur, dx, dy] of [[2.2, 1.1, 1.9], [0.5, 0.6, 0.75]]) {
    x.save();
    x.shadowColor = "rgba(12,6,3,.5)"; x.shadowBlur = blur * em; x.shadowOffsetX = dx * em; x.shadowOffsetY = dy * em;
    x.fillStyle = art.ground; x.fill(board);
    x.restore();
  }
  slab(0.42, art.ground);
  slab(0.42, "rgba(0,0,0,.42)");
  for (const [by, tone] of [[0.32, "#a59372"], [0.28, "#efe4cd"], [0.23, "#cfc0a2"], [0.19, "#f1e7d2"], [0.14, "#cfc0a2"], [0.1, "#f1e7d2"], [0.05, "#b9a888"]] as const) slab(by, tone);
  slab(0, art.ground);

  x.clip(board);
  weave(1);
  x.save();
  x.scale(cw / COVER_W, ch / COVER_H);
  x.lineCap = "round";
  for (const s of art.shapes) {
    const p = new Path2D(s.d);
    const draw = (tone?: string, dx = 0, dy = 0) => {
      x.save(); x.translate(dx, dy);
      if (s.fill) { x.fillStyle = tone ?? s.fill; x.fill(p); }
      if (s.stroke) { x.strokeStyle = tone ?? s.stroke; x.lineWidth = s.width ?? 1; x.stroke(p); }
      x.restore();
    };
    if (art.finish === "pressed") { draw("rgba(255,255,255,.2)", 0.8, 1); draw("rgba(0,0,0,.42)", -0.7, -0.9); draw(); continue; }
    // A canvas shadow is measured in real pixels, not the drawing's.
    const k = cw / COVER_W;
    x.save();
    x.shadowColor = "rgba(42,12,5,.36)"; x.shadowBlur = 7.2 * k; x.shadowOffsetX = 2.5 * k; x.shadowOffsetY = 4.5 * k; draw();
    x.shadowColor = "rgba(42,12,5,.45)"; x.shadowBlur = 1.4 * k; x.shadowOffsetX = 0.8 * k; x.shadowOffsetY = 1.2 * k; draw();
    x.restore();
    if (s.fold) { x.fillStyle = "rgba(40,14,6,.13)"; x.fill(new Path2D(s.fold)); }
  }
  x.restore();

  const words = (tone: string, dx = 0, dy = 0) => {
    x.fillStyle = tone;
    x.textAlign = "left"; x.font = `${em * 2.7}px ${serif}`;
    x.fillText("My", cw * 0.115 + dx, em * 3.3 + dy);
    x.fillText(String(year), cw * 0.115 + dx, em * 6.05 + dy);
    x.textAlign = "right"; x.font = `500 ${em * 0.72}px ${sans}`;
    x.fillText("Arbor", cw * 0.93 + dx, em * 2.07 + dy);
  };
  words("rgba(255,255,255,.16)", em * 0.04, em * 0.05);
  words("rgba(0,0,0,.4)", -em * 0.03, -em * 0.04);
  words(art.ink);
  if (art.finish === "pressed") weave(0.55);

  wash(x.createLinearGradient(0, 0, cw, 0), [[0, "rgba(255,255,255,.1)"], [0.03, "rgba(0,0,0,.06)"], [0.052, "rgba(0,0,0,.12)"], [0.066, "rgba(0,0,0,.42)"], [0.074, "rgba(0,0,0,.2)"], [0.084, "rgba(255,255,255,.2)"], [0.1, "rgba(255,255,255,.05)"], [0.13, "rgba(255,255,255,0)"]]);
  wash(x.createLinearGradient(0, ch * 0.2, cw, ch * 0.8), [[0, "rgba(255,244,220,.2)"], [0.18, "rgba(255,244,220,.13)"], [0.38, "rgba(255,244,220,.04)"], [0.52, "rgba(10,5,2,0)"], [0.74, "rgba(10,5,2,.08)"], [1, "rgba(10,5,2,.2)"]]);
  x.restore();
}

export async function shareCard(b: Book): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  const [cloth] = await Promise.all([loadCloth(), document.fonts?.ready]);
  const root = document.querySelector(".pl") ?? document.body;
  const serif = getComputedStyle(root).getPropertyValue("--font-newsreader").trim() || "Georgia";
  const sans = getComputedStyle(root).getPropertyValue("--font-poppins").trim() || "system-ui";

  x.fillStyle = "#231915";
  x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(W * 0.55, 140, 40, W * 0.55, 140, 900);
  g.addColorStop(0, "rgba(255,180,105,.22)");
  g.addColorStop(1, "rgba(255,180,105,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  // The cover.
  const cw = 440;
  const ch = 625;
  const cx = (W - cw) / 2;
  const cy = 150;
  const art = coverArt(b.cover);
  const [bg, fg] = COVER_COLOUR[b.cover] ?? COVER_COLOUR.contour;
  if (art) {
    drawBook(x, art, b.year, cloth, [cx, cy, cw, ch], serif, sans);
    x.textAlign = "center";
  } else {
    x.save();
    x.shadowColor = "rgba(0,0,0,.6)";
    x.shadowBlur = 50;
    x.shadowOffsetY = 24;
    x.fillStyle = bg;
    x.fillRect(cx, cy, cw, ch);
    x.restore();
    x.save();
    x.beginPath();
    x.rect(cx, cy, cw, ch);
    x.clip();
    x.strokeStyle = fg;
    x.fillStyle = fg;
    x.lineWidth = 3;
    for (let i = 0; i < 40; i++) {
      if (b.cover === "contour") { x.beginPath(); x.ellipse(cx + cw * 0.28, cy + ch * 0.38, 30 + i * 30, 22 + i * 24, 0, 0, Math.PI * 2); x.stroke(); }
      else if (b.cover === "kiln") { x.fillRect(cx + i * 30, cy, 6, ch); }
      else if (b.cover === "weave") { x.beginPath(); x.moveTo(cx + i * 30 - ch, cy); x.lineTo(cx + i * 30, cy + ch); x.moveTo(cx + i * 30, cy); x.lineTo(cx + i * 30 - ch, cy + ch); x.stroke(); }
      else for (let j = 0; j < 30; j++) { x.beginPath(); if (b.cover === "tide") x.arc(cx + i * 34, cy + j * 22, 14, 0, Math.PI); else x.arc(cx + i * 44 + (j % 2) * 22, cy + j * 40, b.cover === "meadow" ? 4 : 9, 0, Math.PI * 2); if (b.cover === "tide") x.stroke(); else x.fill(); }
    }
    x.restore();
    x.fillStyle = "rgba(0,0,0,.22)";
    x.fillRect(cx, cy, cw * 0.07, ch);
    x.fillStyle = "#efe6d3";
    x.fillRect(cx + cw * 0.22, cy + ch * 0.22, cw * 0.65, 210);
    x.fillStyle = "#1f1a14";
    x.textAlign = "center";
    const lx = cx + cw * 0.22 + (cw * 0.65) / 2;
    x.font = `500 18px ${sans}`;
    x.fillText("Arbor", lx, cy + ch * 0.22 + 48);
    x.font = `italic 40px ${serif}`;
    x.fillText("My", lx, cy + ch * 0.22 + 100);
    x.font = `76px ${serif}`;
    x.fillText(String(b.year), lx, cy + ch * 0.22 + 178);
  }

  // The facts.
  x.fillStyle = "#f3e7d3";
  x.font = `52px ${serif}`;
  x.fillText(b.sealedAt ? `${b.title}, written and sealed` : `${b.title}, being written`, W / 2, 880);
  x.fillStyle = "#dccbb0";
  x.font = `30px ${sans}`;
  const parts = [`${chaptersWritten(b)} of 7 parts`, `${LAST_PAGE + 1} pages`, timeLabel(b.timeMs)];
  x.fillText(parts.join("  ·  "), W / 2, 950);
  if (b.sealedAt) x.fillText(`Sealed ${longDate(b.sealedAt)}`, W / 2, 1000);
  x.fillStyle = "#e0a866";
  x.font = `italic 34px ${serif}`;
  x.fillText("Written by hand, kept to myself.", W / 2, 1110);
  x.fillStyle = "#a8977d";
  x.font = `500 28px ${sans}`;
  x.fillText(`Arbor Planner  ·  arborapps.co/year  ·  ${COVER_NAMES[b.cover] ?? ""}`, W / 2, 1250);

  return new Promise((res, rej) => c.toBlob((blob) => (blob ? res(blob) : rej(new Error("No card"))), "image/png"));
}
