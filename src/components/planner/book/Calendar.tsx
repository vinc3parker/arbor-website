import { useState, type CSSProperties } from "react";

// A month in small on pages 26 and 27 (docs/arbor-year.md §5.7): its days, the holidays in brown, and a pen ring round what's taken.

export const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const COL = 20;
const ROW = 14.5;
export const GRID_W = COL * 7;

/** How many places are empty before the 1st. Weeks start on a Monday. */
export const lead = (year: number, month: number): number => (new Date(year, month, 1).getDay() + 6) % 7;
export const daysIn = (year: number, month: number): number => new Date(year, month + 1, 0).getDate();

/** One ring to a week. Each sits a little differently, as they would by hand. */
function rings(first: number, last: number, before: number): string[] {
  const out: string[] = [];
  const end = last + before - 1;
  for (let p = first + before - 1; p <= end; ) {
    const row = Math.floor(p / 7);
    const stop = Math.min(end, row * 7 + 6);
    const x = (p % 7) * COL + 1;
    const y = row * ROW;
    const w = (stop - p + 1) * COL - 2;
    const lean = ((p % 3) - 1) * 0.5;
    out.push(`M${x + 7} ${y + 1.4 + lean}C${x + w * 0.4} ${y - 0.7} ${x + w * 0.7} ${y + 0.3} ${x + w - 6} ${y + 1.1}C${x + w + 2} ${y + 3} ${x + w + 1.5} ${y + 12.6} ${x + w - 7} ${y + 13.8}C${x + w * 0.6} ${y + 15} ${x + w * 0.3} ${y + 14.6} ${x + 6} ${y + 13.8}C${x - 2} ${y + 12} ${x - 1} ${y + 2} ${x + 10} ${y + 0.6}`);
    p = stop + 1;
  }
  return out;
}

export function MonthGrid({ year, month, off, taken }: { year: number; month: number; off: number[]; taken: [first: number, last: number][] }) {
  const before = lead(year, month);
  const all = taken.flatMap(([a, z]) => rings(a, z, before));
  // One they add while the page is open is drawn as they add it.
  const [was] = useState(() => new Set(all));
  return (
    <svg viewBox={`0 0 ${GRID_W} 90`} width={GRID_W} height={90} aria-hidden="true" style={{ display: "block", overflow: "visible", flex: "none" }}>
      {Array.from({ length: daysIn(year, month) }, (_, i) => {
        const k = i + before;
        return <text key={i} x={(k % 7) * COL + COL / 2} y={Math.floor(k / 7) * ROW + 11.5} textAnchor="middle" fill={off.includes(i + 1) ? "#a4561a" : "#4d3f30"} style={{ fontFamily: "var(--font-poppins), Poppins, system-ui, sans-serif", fontSize: 12 }}>{i + 1}</text>;
      })}
      {[...new Set(all)].map((d) => <path key={d} d={d} pathLength={1} className={was.has(d) ? undefined : "pl-ringed"} fill="none" stroke="#8a4f1c" strokeWidth={1.4} strokeLinecap="round" />)}
    </svg>
  );
}

/** A ring round a word, as wide as the word is and `by` more on each side. */
export const NameRing = ({ fresh, by = 9, style }: { fresh?: boolean; by?: number; style?: CSSProperties }) => (
  <svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true" className={fresh ? "pl-inked" : undefined} style={{ position: "absolute", left: -by, top: -3, width: `calc(100% + ${by * 2}px)`, height: 28, overflow: "visible", ...style }}>
    <path d="M16 5C38 0 72 0 90 6C104 13 97 24 72 26C44 29 12 27 4 19C-3 11 8 4 30 2" fill="none" stroke="#8a4f1c" strokeWidth={1.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
  </svg>
);
