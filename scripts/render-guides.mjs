// Draws the eight guides from Arbor's shared character kit as transparent stills
// for the website (brand guide 4.9 and 6.3). The kit is the source of truth: change a
// guide there, then run this again from the repo root:  node scripts/render-guides.mjs
// Requires: Google Chrome, and the arbor-shared repo at ../../shared.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const KIT = path.join(ROOT, "../../shared/design-system/characters/chunky.js");
const OUT = path.join(ROOT, "public/images/guides/drawn");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// How each guide stands. Items come from the kit, so everyone holds their own prop.
const POSES = {
  aevo: { itemR: "dumbbell", mouth: "grin", armL: 0.5 },
  salus: { itemR: "tea" },
  thrive: { itemR: "clip", mouth: "grin", armL: 0.4 },
  nura: { itemL: "coin", armL: 0.5 },
  wend: { armR: -2.5, mouth: "grin", eyes: "happy" },
  kith: { itemR: "phone", armL: 2.5, mouth: "grin" },
  telos: { itemL: "book" },
  sage: { itemR: "book2" },
};

const SCALE = 2;
const FEET = 1840;
// The same frame for everyone, so their different heights stay true when they stand together.
const FIGURE = { left: 200, top: FEET - 1130, width: 680, height: 1160 };

const page = `<!doctype html><canvas id="c" width="1080" height="1920"></canvas><pre id="out"></pre>
<script>${fs.readFileSync(KIT, "utf8")}</script>
<script>
const out = {};
for (const [id, pose] of Object.entries(${JSON.stringify(POSES)})) {
  x.clearRect(0, 0, W, H);
  person(id, 540, ${FEET}, { s: ${SCALE}, shadow: false, ...pose });
  const { rx, ry } = CH[id].head, b = CH[id].build;
  out[id] = { png: c.toDataURL("image/png"), head: ${FEET} - (b.leg + b.th + ry - 22) * ${SCALE} };
}
document.getElementById("out").textContent = JSON.stringify(out);
</script>`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guides-"));
const file = path.join(dir, "guides.html");
fs.writeFileSync(file, page);
const dom = execFileSync(CHROME, ["--headless=new", "--disable-gpu", `--user-data-dir=${dir}/profile`, "--dump-dom", `file://${file}`], { maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }).toString();
const drawn = JSON.parse(dom.match(/<pre id="out">([\s\S]*?)<\/pre>/)[1]);

fs.mkdirSync(OUT, { recursive: true });
await Promise.all(Object.entries(drawn).flatMap(([id, { png, head }]) => {
  const source = Buffer.from(png.split(",")[1], "base64");
  // Head and shoulders, for the disc beside a guide's words.
  const bust = { left: 140, top: Math.round(head) - 400, width: 800, height: 800 };
  return [
    sharp(source).extract(FIGURE).resize({ width: 480 }).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(OUT, `${id}.webp`)),
    sharp(source).extract(bust).resize({ width: 256 }).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(OUT, `${id}-bust.webp`)),
  ];
}));
fs.rmSync(dir, { recursive: true, force: true });
console.log(`Drew ${Object.keys(drawn).length} guides into ${path.relative(ROOT, OUT)}`);
