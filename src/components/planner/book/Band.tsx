import type { CSSProperties, ReactNode } from "react";
import type { ChapterId } from "@/lib/planner/book";
import { CHAPTERS } from "@/lib/planner/content";

// The band across the top of the page that opens a part (docs/arbor-year.md §7). The same in every book, whatever its
// cover: one block of the book's brown ink, with that part's picture left out of it so the paper shows through.

export const BAND_H = 92;
const W = 559;
export const INK = "#8a4f1c";
const PAPER = "#f6efe0";

const at = (cx: number, cy: number, r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
};

/** I. The year as a ring, a piece for each month, with the three worth remembering standing out. */
const ring = Array.from({ length: 12 }, (_, i) => {
  const [a, b] = [i * 30 + 2.2, i * 30 + 27.8];
  return <path key={i} opacity={[1, 7, 10].includes(i) ? 1 : 0.55} d={`M${at(468, 46, 66, a)}A66 66 0 0 1 ${at(468, 46, 66, b)}L${at(468, 46, 36, b - 1.6)}A36 36 0 0 0 ${at(468, 46, 36, a + 1.6)}Z`} />;
});

/** II. Stars joined into a figure, as on the page that ends the part. */
const STARS: [x: number, y: number, r: number][] = [[368, 70, 4], [406, 34, 6], [446, 56, 4.6], [480, 20, 8.5], [513, 46, 5], [546, 16, 6], [498, 79, 4.4], [428, 84, 3.2]];
const stars = <>
  <path d="M368 70L406 34L446 56L480 20L513 46L546 16M446 56L498 79L513 46M446 56L428 84" fill="none" stroke={PAPER} strokeWidth={1.4} opacity={0.6} />
  {STARS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}
</>;

/** III. Five hills, a year behind each. */
const HILLS = [
  "M330 92C392 70 418 22 470 16C512 12 536 26 559 22V92Z",
  "M352 92C404 82 432 46 480 42C520 39 540 34 559 38V92Z",
  "M330 92C388 88 424 58 462 60C508 62 530 56 559 52V92Z",
  "M372 92C420 88 450 74 492 72C522 71 542 74 559 68V92Z",
  "M348 92C410 90 450 82 500 84C526 85 544 84 559 82V92Z",
];
const hills = HILLS.map((d, i) => <path key={d} d={d} fill={["#9f6d42", "#b48a68", "#caa88e", "#e0cbb7", PAPER][i]} />);

/** IV. Three stones, for my three. */
const stones = <>
  <path d="M392 78C391 62 418 55 462 55C508 55 536 62 536 77C536 90 508 96 464 96C420 96 393 92 392 78Z" />
  <path d="M414 43C413 31 436 26 466 26C499 26 517 32 516 42C515 51 494 54 463 54C433 54 415 52 414 43Z" opacity={0.72} />
  <path d="M438 14C438 5 452 1 470 1C488 1 500 6 499 14C498 22 485 25 468 25C450 25 438 22 438 14Z" opacity={0.5} />
</>;

/** V. The board's nine squares. */
const tiles = [0.9, 0.45, 1, 0.3, 1, 0.6, 1, 0.55, 0.35, 0.75, 1, 0.45].map((o, i) => <rect key={i} x={383 + (i % 4) * 45} y={-20 + Math.floor(i / 4) * 45} width={41} height={41} rx={2} opacity={o} />);

/** VI. The days ahead, a week to a row, with one ringed. */
const days = <>
  {Array.from({ length: 35 }, (_, i) => <circle key={i} cx={394 + (i % 7) * 23} cy={8 + Math.floor(i / 7) * 19} r={i === 17 ? 5 : 3.2} opacity={i < 17 ? 0.5 : 1} />)}
  <path d="M473 36C462 33 450 38 450 47C450 56 460 60 468 58C477 56 481 48 477 41C475 37 470 34 463 35" fill="none" stroke={PAPER} strokeWidth={1.8} strokeLinecap="round" />
</>;

/** VII. Three ways back from the end of the year, a stop at a time. */
const back = <>
  {[20, 46, 72].map((y, i) => (
    <g key={y}>
      <path d={`M350 ${y + (i - 1) * 5}C400 ${y + 6} 460 ${y - 6} 530 ${y}`} fill="none" stroke={PAPER} strokeWidth={1.6} opacity={0.6} strokeLinecap="round" />
      {[384, 432, 480].map((x, j) => <circle key={x} cx={x} cy={y + [2.6, 1, -1.4][j]} r={4} opacity={0.6 + j * 0.15} />)}
      <circle cx={530} cy={y} r={7.5} />
    </g>
  ))}
</>;

const PICTURE: Record<ChapterId, ReactNode> = { c1: ring, c2: stars, c3: stones, c4: hills, c6: days, c5: tiles, c7: back };

/** A part that opens across two pages has its name on the left one and its picture on the right: `only` says which this is. */
export function Band({ ch, title, narrow, style, only }: { ch: ChapterId; title: string; narrow?: boolean; style?: CSSProperties; only?: "title" | "picture" | "neither" }) {
  // On a phone the picture slides off the edge a little, further where the title is long, so it stays clear of the words.
  return (
    <div className="pl-band" style={{ position: "relative", height: BAND_H, flex: "none", overflow: "hidden", background: INK, color: PAPER, display: "flex", flexDirection: "column", justifyContent: "center", gap: 3, ...style }}>
      {only !== "title" && only !== "neither" && <svg aria-hidden="true" viewBox={`0 0 ${W} ${BAND_H}`} width={W} height={BAND_H} fill={PAPER} style={{ position: "absolute", top: 0, right: narrow ? (ch === "c1" ? -86 : -52) : 0 }}>{PICTURE[ch]}</svg>}
      {only !== "picture" && only !== "neither" && <>
        <div style={{ position: "relative", fontSize: 17, lineHeight: 1.25 }}>Part {CHAPTERS.find((c) => c.id === ch)!.num}</div>
        <div style={{ position: "relative", fontSize: narrow ? 28 : 34, lineHeight: 1.1 }}>{title}</div>
      </>}
    </div>
  );
}
