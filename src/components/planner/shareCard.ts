import { chaptersWritten, longDate, timeLabel, type Book } from "@/lib/planner/book";
import { COVERS } from "@/lib/planner/content";

// The share card (docs/arbor-year.md §9), drawn on this device. Safe fields
// only: the cover, the time it took, chapters, pages and the sealed date.
// Never a word of what they wrote.

const COVER_COLOUR: Record<string, [string, string]> = {
  contour: ["#74876a", "rgba(240,232,210,.4)"],
  tide: ["#22405a", "rgba(226,238,244,.42)"],
  marmalade: ["#d0702a", "#f3c68c"],
  meadow: ["#ebe2c8", "#c4566b"],
  kiln: ["#b0513a", "#cf7a55"],
  weave: ["#2f3f4f", "rgba(236,226,200,.2)"],
};

export async function shareCard(b: Book): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  await document.fonts?.ready;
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
  const [bg, fg] = COVER_COLOUR[b.cover] ?? COVER_COLOUR.contour;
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
  x.fillText("ARBOR", lx, cy + ch * 0.22 + 48);
  x.font = `italic 40px ${serif}`;
  x.fillText("My", lx, cy + ch * 0.22 + 100);
  x.font = `76px ${serif}`;
  x.fillText(String(b.year), lx, cy + ch * 0.22 + 178);

  // The facts.
  x.fillStyle = "#f3e7d3";
  x.font = `52px ${serif}`;
  x.fillText(b.sealedAt ? `${b.title}, written and sealed` : `${b.title}, being written`, W / 2, 880);
  x.fillStyle = "#dccbb0";
  x.font = `30px ${sans}`;
  const parts = [`${chaptersWritten(b)} of 6 chapters`, "32 pages", timeLabel(b.timeMs)];
  x.fillText(parts.join("  ·  "), W / 2, 950);
  if (b.sealedAt) x.fillText(`Sealed ${longDate(b.sealedAt)}`, W / 2, 1000);
  x.fillStyle = "#e0a866";
  x.font = `italic 34px ${serif}`;
  x.fillText("Written by hand, kept to myself.", W / 2, 1110);
  x.fillStyle = "#a8977d";
  x.font = `500 28px ${sans}`;
  x.fillText(`Arbor Planner  ·  arborapps.co/year  ·  ${COVERS.find((v) => v.id === b.cover)?.name ?? ""}`, W / 2, 1250);

  return new Promise((res, rej) => c.toBlob((blob) => (blob ? res(blob) : rej(new Error("No card"))), "image/png"));
}
