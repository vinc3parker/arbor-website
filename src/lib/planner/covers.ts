// The covers (docs/arbor-year.md §3). Each December has three, and each is a
// picture of one year, worked out here rather than drawn by hand: twelve
// growth rings, a sunrise with 52 rays, twelve leaves. They're plain shapes in
// a 300 × 426 box, so the page (SVG) and the pictures made from it draw the same book.

import type { CoverId } from "./book.ts";

export const COVER_W = 300;
export const COVER_H = 426;

export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  /** Half of the shape, in shade: the fold down a paper leaf. */
  fold?: string;
}
/** `pressed` is foil stamped into the cloth; `paper` is cut paper laid on it. */
export interface CoverArt { ground: string; ink: string; finish: "pressed" | "paper"; shapes: Shape[] }

export const CLOTH = "/planner/cloth.webp";

const n = (v: number) => Math.round(v * 10) / 10;

/** A smooth closed line through points around a middle. */
function loop(pts: [number, number][]): string {
  const mid = (a: [number, number], b: [number, number]) => `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`;
  const first = mid(pts[pts.length - 1], pts[0]);
  return `M${first}` + pts.map((p, i) => `Q${n(p[0])} ${n(p[1])} ${mid(p, pts[(i + 1) % pts.length])}`).join("") + "Z";
}

/** Rings: a tree's year. Twelve rings, one a month, uneven as real ones are; the outside one is the year being grown. */
function rings(): CoverArt {
  const [cx, cy] = [206, 340];
  const gaps = [9, 11, 15, 18, 15, 19, 16, 13, 17, 14, 11, 15];
  const width = [5, 3, 4.5, 6.5, 4, 7, 5, 3.5, 6, 4, 3, 8];
  let r = 0;
  const shapes = gaps.map((g, i): Shape => {
    r += g;
    const out = i / 11;
    const pts = Array.from({ length: 48 }, (_, k): [number, number] => {
      const t = (k / 48) * Math.PI * 2;
      const w = 1 + 0.05 * Math.sin(2 * t + 0.8) + out * (0.03 * Math.sin(3 * t + 2) + 0.014 * Math.sin(7 * t + i * 0.35));
      return [cx + r * w * Math.cos(t), cy + r * w * Math.sin(t)];
    });
    return { d: loop(pts), stroke: i === 11 ? "#eeb23d" : "#efe3c8", width: width[i] };
  });
  return { ground: "#1f4334", ink: "#f6ecd6", finish: "pressed", shapes };
}

/** Hours of daylight on a day of the year, at London's latitude, sunrise to sunset. */
export function daylight(day: number): number {
  const rad = Math.PI / 180;
  const lat = 51.5 * rad;
  const tilt = -23.44 * rad * Math.cos((2 * Math.PI * (day + 10)) / 365);
  const c = (Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt));
  return (2 * Math.acos(c)) / rad / 15;
}

/** Daylight: a sunrise. A ray for every week, as long as that week's days: January along the horizon on the left, midsummer straight up. */
function light(): CoverArt {
  const [cx, cy, sun] = [157, 420, 48];
  const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
  const rays = Array.from({ length: 52 }, (_, w): Shape => {
    const h = daylight(w * 7 + 4);
    const summer = (h - 7.8) / 8.9;
    const a = Math.PI * (1 + (w + 0.5) / 52);
    const pt = (r: number, side: number) => `${n(cx + r * Math.cos(a) - side * Math.sin(a))} ${n(cy + r * Math.sin(a) + side * Math.cos(a))}`;
    // Broad rays and fine ones take turns, as they would if you cut them by hand.
    const broad = w % 2 === 0;
    const from = sun + 12;
    const end = from + h * 10.7;
    const half = end * (broad ? 0.04 : 0.011);
    return {
      d: `M${pt(from, -half * 0.3)}L${pt(end - half, -half)}A${n(half)} ${n(half)} 0 0 1 ${pt(end - half, half)}L${pt(from, half * 0.3)}Z`,
      fill: broad ? mix([206, 84, 56], [250, 196, 88], summer) : mix([240, 176, 140], [255, 240, 205], summer),
    };
  });
  const disc = `M${cx - sun} ${cy}a${sun} ${sun} 0 1 1 ${sun * 2} 0a${sun} ${sun} 0 1 1 ${-sun * 2} 0Z`;
  return { ground: "#1b2a4a", ink: "#fbeecb", finish: "pressed", shapes: [...rays, { d: disc, fill: "#ffdf94" }] };
}

/** Leaves: one stem, a leaf for each month, in that month's colours. */
function leaves(): CoverArt {
  const at = (t: number): [number, number] => {
    const p = [[92, 440], [150, 345], [232, 250], [216, 100]];
    const u = 1 - t;
    const f = (k: number) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k];
    return [f(0), f(1)];
  };
  const months: [size: number, colour: string][] = [
    [58, "#f7ead2"], [64, "#f7ead2"], [76, "#f5b8a6"], [84, "#f5b8a6"], [92, "#a9b665"], [96, "#1f4334"],
    [92, "#1f4334"], [80, "#a9b665"], [68, "#eeb23d"], [58, "#eeb23d"], [46, "#6e1f1a"], [42, "#f7ead2"],
  ];
  const shapes: Shape[] = [{ d: `M92 440C150 345 232 250 216 100`, stroke: "#6e1f1a", width: 4 }];
  months.forEach(([len, fill], i) => {
    const t = 0.1 + (i / 11) * 0.9;
    const [x, y] = at(t);
    const [x2, y2] = at(Math.min(1, t + 0.01));
    const [x1, y1] = at(t - 0.01);
    const along = Math.atan2(y2 - y1, x2 - x1);
    const side = i % 2 ? 1 : -1;
    const a = i === 11 ? along : along + side * 0.95;
    const wide = len * 0.36;
    const pt = (u: number, v: number) => `${n(x + u * Math.cos(a) - v * Math.sin(a))} ${n(y + u * Math.sin(a) + v * Math.cos(a))}`;
    const under = `C${pt(len * 0.72, wide * 0.8)} ${pt(len * 0.26, wide * 1.1)} ${pt(2, 0)}Z`;
    shapes.push({
      d: `M${pt(2, 0)}C${pt(len * 0.2, -wide)} ${pt(len * 0.68, -wide * 1.05)} ${pt(len, 0)}${under}`, fill,
      fold: `M${pt(2, 0)}Q${pt(len * 0.5, -wide * 0.12)} ${pt(len, 0)}${under}`,
    });
  });
  return { ground: "#d2583c", ink: "#fbeed8", finish: "paper", shapes };
}

const ART: Partial<Record<CoverId, CoverArt>> = { rings: rings(), daylight: light(), leaves: leaves() };

/** The cover's picture, or null for a cover from the first 2027 set, which still draws its old pattern. */
export const coverArt = (id: CoverId): CoverArt | null => ART[id] ?? null;
