// Weaves the book cloth for Arbor Planner's covers: a plain weave, thread over thread, lit from the top
// left, with threads as uneven as real linen. A tile of light and dark at low opacity, so it sits on any
// colour. Run `node scripts/make-book-cloth.mjs` to make public/planner/cloth.webp again.
import sharp from "sharp";

const SIZE = 400;
const THREADS = 100;
const TAU = Math.PI * 2;

let seed = 2027;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// Each thread has its own shade and thickness, and swells a little along its length. It repeats at the tile's edge.
const thread = () => ({ shade: (rand() - 0.5) * 0.5, thick: 0.86 + rand() * 0.28, waves: [1, 2, 3, 5].map((f) => [f, rand() * TAU, rand() * 0.16]) });
const warp = Array.from({ length: THREADS }, thread);
const weft = Array.from({ length: THREADS }, thread);
const swell = (t, along) => t.waves.reduce((s, [f, p, a]) => s + a * Math.sin(f * along * TAU + p), 0);

function at(px, py) {
  const u = (((px + SIZE) % SIZE) / SIZE) * THREADS;
  const v = (((py + SIZE) % SIZE) / SIZE) * THREADS;
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const over = (i + j) % 2 === 0;
  const t = over ? warp[i] : weft[j];
  const across = (over ? u - i : v - j) - 0.5;
  const along = (over ? v - j : u - i) - 0.5;
  const sw = swell(t, over ? v / THREADS : u / THREADS);
  const height = Math.sqrt(Math.max(0, 1 - (across / (0.56 * t.thick * (1 + sw))) ** 2)) * (0.45 + 0.55 * Math.cos(along * Math.PI));
  return [height, t.shade + sw * 0.9];
}

const out = Buffer.alloc(SIZE * SIZE * 4);
for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
  const [h, shade] = at(x + 0.5, y + 0.5);
  const slope = at(x + 1.5, y + 0.5)[0] - at(x - 0.5, y + 0.5)[0] + at(x + 0.5, y + 1.5)[0] - at(x + 0.5, y - 0.5)[0];
  const light = Math.max(-1, Math.min(1, slope * 0.32 + (h - 0.55) * 0.55 + shade * 0.5));
  const k = (y * SIZE + x) * 4;
  out[k] = out[k + 1] = out[k + 2] = light > 0 ? 255 : 0;
  out[k + 3] = Math.round(Math.abs(light) * (light > 0 ? 62 : 120));
}
await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 4 } }).webp({ quality: 40, alphaQuality: 45, effort: 6 }).toFile("public/planner/cloth.webp");
