import { type Book } from "./book.ts";
import { chosenConstellation, type Constellation } from "./constellations.ts";
import { moreOf, values } from "./derive.ts";

// Where everything is in the night sky on page 16 (docs/arbor-year.md §7). The stars with names are what they value. They
// come out scattered, and move into the shape they choose.

export const SKY_W = 559;
export const SKY_H = 794;
const SCALE = 2.5;
const place = (x: number, y: number): [number, number] => [SKY_W / 2 + (x - 80) * SCALE, 340 + (y - 82) * SCALE];

/** Where the named stars come out, before they're joined up. */
const LOOSE: [number, number][] = [[318, 214], [148, 318], [422, 372], [226, 470], [396, 566]];

export interface Star {
  name: string;
  x: number;
  y: number;
  /** How big: their first value is the brightest. */
  r: number;
  /** The one they want more of: still to brighten. */
  faint: boolean;
  /** The middle of its name. */
  tx: number;
  ty: number;
}
export interface Sky { stars: Star[]; others: [number, number][]; trail: [number, number][]; shape?: Constellation }

const trailOf = (c: Constellation): [number, number][] => c.lines.flatMap(([x1, y1, x2, y2]) => {
  const [[ax, ay], [bx, by]] = [place(x1, y1), place(x2, y2)];
  const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 13));
  return Array.from({ length: n - 1 }, (_, i): [number, number] => [ax + ((bx - ax) * (i + 1)) / n, ay + ((by - ay) * (i + 1)) / n]);
}).filter(([x, y]) => c.stars.every(([sx, sy]) => { const [cx, cy] = place(sx, sy); return Math.hypot(x - cx, y - cy) > 11; }));

/** About how wide a name is, in the book's italic. */
export const nameWidth = (name: string, size: number) => name.length * size * 0.47;

/** The sky for their book, with their names at this size. */
export function skyFor(b: Book, size = 18): Sky {
  const shape = chosenConstellation(b);
  const more = moreOf(b);
  const mine = values(b).slice(0, 5);
  // The figure's own bright stars are taken first, so their first value is the one that stands out.
  const spots = shape ? [...shape.stars].sort((p, q) => q[2] - p[2]).map(([x, y]) => place(x, y)) : LOOSE;
  const trail = shape ? trailOf(shape) : [];
  const at = mine.map((name, i) => {
    const [x, y] = spots[i];
    const r = [9.5, 7.6, 6.6, 6, 5.6][i];
    const w = nameWidth(name, size);
    const inside = (cx: number) => Math.min(Math.max(cx, 22 + w / 2), SKY_W - 22 - w / 2);
    const [side, down] = [r + 13 + w / 2, r + 10 + size / 2];
    // Beside its star if there's room, or over or under it: on the page, and clear of the other stars.
    const names = ([[x + side, y], [x - side, y], [inside(x), y + down], [inside(x), y - down]] as const).map(([cx, cy], order) => {
      const box = [cx - w / 2, cy - size / 2, cx + w / 2, cy + size / 2];
      const over = ([px, py]: [number, number], by: number) => px > box[0] - by && px < box[2] + by && py > box[1] - by && py < box[3] + by;
      const off = Math.max(0, 22 - box[0]) + Math.max(0, box[2] - (SKY_W - 22));
      const onStars = spots.slice(0, shape ? undefined : mine.length).filter((p, k) => k !== i && over(p, 9)).length;
      return { cx, cy, box, cost: off * 40 + onStars * 120 + trail.filter((p) => over(p, 1)).length * 6 + order };
    });
    return { name, x, y, r, faint: name === more, names };
  });
  // Every way of setting the names out, for the one where they're clearest of each other.
  type Name = (typeof at)[number]["names"][number];
  let best: Name[] = [];
  let least = Infinity;
  const set = (so: Name[], cost: number) => {
    if (cost >= least) return;
    if (so.length === at.length) { best = so; least = cost; return; }
    for (const n of at[so.length].names) {
      const clash = so.filter(({ box: o }) => n.box[0] < o[2] + 6 && n.box[2] > o[0] - 6 && n.box[1] < o[3] + 2 && n.box[3] > o[1] - 2).length;
      set([...so, n], cost + n.cost + clash * 1000);
    }
  };
  set([], 0);
  const stars = at.map(({ name, x, y, r, faint }, i): Star => ({ name, x, y, r, faint, tx: best[i].cx, ty: best[i].cy }));
  return { stars, others: shape ? spots.slice(mine.length) : [], trail, shape };
}
