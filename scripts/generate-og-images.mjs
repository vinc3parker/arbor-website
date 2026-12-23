// Generates branded 1200x630 Open Graph share images for every page.
// Run from repo root:  node scripts/generate-og-images.mjs
// Requires: Google Chrome and sharp. Poppins comes from assets/fonts.
// Outputs to /public.
//
// Layout follows the brand guide: the Arbor card is the cover device, on Honey
// with the Ink logo; app cards sit on Ink with the app's colour as a halo
// (6.1) and the Reverse wordmark bottom-left (6.10). Names, lines and colours
// mirror src/lib/brand.ts — keep them in step.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONTS = path.join(__dirname, "..", "assets", "fonts");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PUBLIC = path.join(__dirname, "..", "public");
const BRAND = path.join(PUBLIC, "brand");

const FONT = "Poppins";
const INK = "#0A0A0A";
const PAPER = "#F6F5F2";
const HONEY = "#EEB23D";
const VIOLET = "#875BFF";

const apps = [
  ["aevo", "Aevo", "Health", "coach", "#D4FF00", "Your coach for training, recovery and a body ready for anything."],
  ["salus", "Salus", "Mind", "companion", "#6FD6C9", "Understand your thoughts and handle the life you are living."],
  ["thrive", "Thrive", "Organisation", "assistant", "#DC143C", "Your time, habits and routines, shaped around who you want to be."],
  ["nura", "Nura", "Money", "money manager", "#FF6B5B", "See how your money is doing and make it work for the life you want."],
  ["wend", "Wend", "Experiences", "explorer", "#F4E7D0", "Make the most of your free time, from holidays to nights in."],
  ["kith", "Kith", "Relationships", "connector", "#FF2D87", "Stay close to your people and meet new ones you will click with."],
  ["telos", "Telos", "Purpose", "mentor", "#F9F6EC", "Find purpose in your work and build a career that feels like yours."],
  ["sage", "Sage", "Growth", "tutor", "#DCE8DB", "Learn what you need to grow, from courses to new curiosities."],
];

const base64 = (file) => fs.readFileSync(file).toString("base64");

const fontFaces = [[400, "Poppins_400Regular.ttf"], [600, "Poppins_600SemiBold.ttf"]]
  .map(([weight, file]) => `@font-face{font-family:Poppins;font-weight:${weight};src:url(data:font/ttf;base64,${base64(path.join(FONTS, file))})}`)
  .join("");

const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const dataUri = (file) =>
  `data:image/png;base64,${base64(path.join(BRAND, file))}`;

/** Greedy word wrap by character count — good enough for short lines. */
function wrap(text, max) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if ((line + " " + word).trim().length > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = (line + " " + word).trim();
    }
  }
  if (line) lines.push(line);
  return lines;
}

function halo(cx, cy, r, colour) {
  return `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${colour}" fill-opacity="0.07" stroke="${colour}" stroke-opacity="0.28" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="${r * 0.66}" fill="${colour}" fill-opacity="0.10" stroke="${colour}" stroke-opacity="0.45" stroke-width="2"/>`;
}

/** The cover device (10.8): Honey, one Violet band at the angle of the mark's legs, and the guides. */
function arborCard() {
  const guides = apps.map(([id], i) =>
    `<image href="data:image/webp;base64,${base64(path.join(PUBLIC, "images/guides/drawn", `${id}.webp`))}" x="${62 + i * 134}" y="376" width="148" height="253"/>`
  ).join("");
  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="${HONEY}"/>
  <polygon points="700,0 1020,0 1355,630 1035,630" fill="${VIOLET}"/>
  <image href="${dataUri("arbor_logo_ink.png")}" x="80" y="56" width="180" height="43"/>
  <text x="76" y="196" font-family="${FONT}" font-weight="600" font-size="76" letter-spacing="-1.5" fill="${INK}">Live more of the</text>
  <text x="76" y="280" font-family="${FONT}" font-weight="600" font-size="76" letter-spacing="-1.5" fill="${INK}">life you choose.</text>
  <text x="80" y="338" font-family="${FONT}" font-size="30" fill="${INK}">A guide for your whole life.</text>
  ${guides}
</svg>`;
}

function appCard([id, name, domain, title, colour, line]) {
  const lines = wrap(line, 38)
    .map(
      (l, i) =>
        `<text x="80" y="${400 + i * 46}" font-family="${FONT}" font-size="32" fill="#A1A1AA">${esc(l)}</text>`
    )
    .join("");

  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <clipPath id="icon"><rect x="900" y="235" width="160" height="160" rx="36"/></clipPath>
  </defs>
  <rect width="1200" height="630" fill="${INK}"/>
  ${halo(980, 315, 250, colour)}
  <image href="${dataUri(`arbor_${id}_icon_full_512.png`)}" x="900" y="235" width="160" height="160" clip-path="url(#icon)"/>

  <text x="80" y="170" font-family="${FONT}" font-weight="500" font-size="26" fill="#A1A1AA">${esc(domain)}, with your ${esc(title)}</text>
  <text x="74" y="310" font-family="${FONT}" font-weight="600" font-size="120" letter-spacing="-1.2" fill="${PAPER}">${esc(name)}</text>
  ${lines}

  <image href="${dataUri("arbor_wordmark_reverse.png")}" x="80" y="536" width="120" height="29"/>
  <text x="1120" y="560" text-anchor="end" font-family="${FONT}" font-size="22" fill="#A1A1AA">arborapps.co/${id}</text>
</svg>`;
}

const cards = [
  { file: "og-image.png", svg: arborCard() },
  ...apps.map((a) => ({ file: `og-${a[0]}.png`, svg: appCard(a) })),
];

fs.mkdirSync(PUBLIC, { recursive: true });

// Chrome draws each card, so the type is Poppins from our own files on any machine.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "og-"));
for (const card of cards) {
  const page = path.join(dir, "card.html");
  const shot = path.join(dir, "card.png");
  fs.writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>${fontFaces}body{margin:0}svg{display:block}</style>${card.svg}`);
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,630", "--virtual-time-budget=2000", `--user-data-dir=${dir}/profile`, `--screenshot=${shot}`, `file://${page}`], { stdio: "ignore", timeout: 30_000 });
  await sharp(shot).png().toFile(path.join(PUBLIC, card.file));
  console.log("wrote", card.file);
}
fs.rmSync(dir, { recursive: true, force: true });

console.log(`Done: ${cards.length} preview images.`);
