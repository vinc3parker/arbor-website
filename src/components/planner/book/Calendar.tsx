import { useState, type CSSProperties } from "react";
import { markOf, onDay, type Held, type Mark } from "@/lib/planner/derive";
import type { Printed } from "@/lib/planner/holidays";

// A month on pages 26 to 29 (docs/arbor-year.md §5.7). There's nothing to write beside it: each day has room for a small
// drawing and a word or two. The holidays are printed in brown, and their own days are in ink.

export const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

/** How many places are empty before the 1st. Weeks start on a Monday. */
export const lead = (year: number, month: number): number => (new Date(year, month, 1).getDay() + 6) % 7;
export const daysIn = (year: number, month: number): number => new Date(year, month + 1, 0).getDate();
export const weeksIn = (year: number, month: number): number => Math.ceil((lead(year, month) + daysIn(year, month)) / 7);

/** One weight of line, on a 24 square. */
const DRAWN: Record<Mark, string> = {
  cake: "M4 20h16v-7H4zM4 16.5c2.7 1.8 5.3 1.8 8 0s5.3-1.8 8 0M12 13V9M12 6.5c-1-1.2 0-2.3 0-3 0 .7 1 1.8 0 3",
  plane: "M21 3L3 10.5l6 2.5 2.5 7zM21 3L9 13",
  rings: "M9 20a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM15 20a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM12 3v2",
  heart: "M12 20S4 15 4 9.5A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 8 2C20 15 12 20 12 20z",
  pen: "M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4",
  glass: "M7 3h10l-1 7a4 4 0 0 1-8 0zM12 14v6M8.5 20h7",
  boot: "M7 3v11l-2 3v3h15v-2c0-3-4-3-6-5l-1-10zM5 17h15",
  flag: "M6 21V4M6 4h12l-3 4 3 4H6",
  pan: "M10 15a6 4 0 1 0 0-8 6 4 0 0 0 0 8zM16 11h6M4 11v2c0 5 12 5 12 0v-2",
  flower: "M12 11a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 6c0-4 5-3 3.5 1 4 0 3 5-1 3.5M12 6c0-4-5-3-3.5 1-4 0-3 5 1 3.5M12 11v10M12 18c3 0 4-1.5 4-3",
  egg: "M12 21c4 0 6.5-2.8 6.5-7S15.5 3 12 3 5.5 9.8 5.5 14 8 21 12 21zM6 12l3 2 3-2 3 2 3-2",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1 1M17.4 17.4l1 1M18.4 5.6l-1 1M6.6 17.4l-1 1",
  tie: "M10 3h4l-1 4 3 9-4 5-4-5 3-9z",
  pumpkin: "M4 13c0-5 3.5-7 8-7s8 2 8 7-3 7-8 7-8-2-8-7zM12 6V3M8.5 11.5v1M15.5 11.5v1M8.5 16c2 1.3 5 1.3 7 0",
  spark: "M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.5 3.5M14.9 14.9l3.5 3.5M18.4 5.6l-3.5 3.5M9.1 14.9l-3.5 3.5",
  tree: "M12 3l5 6h-3l5 7H5l5-7H7zM12 16v5",
  gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-5 0-5-4-2.5-4S12 7 12 7zM12 7c5 0 5-4 2.5-4S12 7 12 7z",
};
export const MarkArt = ({ mark, className, style }: { mark: Mark; className?: string; style?: CSSProperties }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className} style={style} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d={DRAWN[mark]} /></svg>
);

const first = (d: Held) => Number(d.date.slice(8));
const last = (d: Held) => Number((d.to ?? d.date).slice(8));

export function MonthDays({ year, month, printed, own, narrow }: { year: number; month: number; printed: Printed[]; own: Held[]; narrow?: boolean }) {
  const before = lead(year, month);
  const days = Array.from({ length: daysIn(year, month) }, (_, i) => {
    const day = i + 1;
    const mine = own.filter((d) => first(d) === day);
    const off = printed.find((p) => p.day === day);
    const words = mine.map(onDay).filter(Boolean).join(", ");
    return { day, off, mine: words !== "" || mine.length > 0, words: words || (mine.length ? "" : off?.short ?? off?.name ?? ""), marks: [...new Set([...mine.map(markOf), ...(off ? [off.mark] : [])])].slice(0, 2), away: own.some((d) => last(d) > first(d) && day >= first(d) && day <= last(d)) };
  });
  // One they add while the page is open lands on it as they add it.
  const keys = days.flatMap((x) => (x.mine ? x.marks.map((m) => `${x.day}${m}`) : []));
  const [was] = useState(() => new Set(keys));
  const busy = new Set(days.filter((x) => x.marks.length).map((x) => x.day));
  /** How many days a name covers: over the empty ones after it, or back over the ones before if there's more room there. A phone's are narrower, so there it can take a second line instead. */
  const over = (day: number, words: string, mine: boolean) => {
    const col = (before + day - 1) % 7;
    const need = Math.ceil((words.length * (mine ? 6.2 : 5) + 3) / (narrow ? 47 : 63));
    const room = (by: 1 | -1) => { let n = 1; while (n < need && (by > 0 ? col + n < 7 : col - n >= 0) && !busy.has(day + by * n)) n++; return n; };
    const on = room(1);
    const back = on < need ? room(-1) : 0;
    const n = Math.max(on, back);
    for (let i = 1; i < n; i++) busy.add(back > on ? day - i : day + i);
    return { n, back: back > on, two: narrow && n < need && words.includes(" ") };
  };
  const names = days.map((x) => (x.words ? over(x.day, x.words, x.mine) : undefined));
  return (
    <div className="pl-monthdays" data-six={weeksIn(year, month) > 5 || undefined} data-narrow={narrow || undefined} aria-hidden="true">
      <div>{LETTERS.map((x, j) => <span key={j}>{x}</span>)}</div>
      <div>
        {days.map(({ day, off, mine, words, marks, away }) => {
          const at = names[day - 1];
          return (
            <span key={day} data-off={off ? true : undefined} data-away={away || undefined} data-first={day + before <= 7 || undefined} style={day === 1 ? { gridColumnStart: before + 1 } : undefined}>
              {day}
              {marks.map((m, j) => <MarkArt key={m} mark={m} className={mine && !was.has(`${day}${m}`) ? "pl-landed" : undefined} style={{ color: mine && !(off && m === off.mark) ? "#1f1a14" : "#8a4f1c", ...(j && { left: narrow ? 31 : "calc(21px + var(--mark))" }) }} />)}
              {at && <small data-mine={mine || undefined} data-two={at.two || undefined} style={{ maxWidth: `calc(${at.n * 100}% - ${narrow ? 1 : 3}px)`, ...(at.back && { left: "auto", right: 1 }) }}>{words}</small>}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** A ring round a word, as wide as the word is and `by` more on each side. */
export const NameRing = ({ fresh, by = 9, style }: { fresh?: boolean; by?: number; style?: CSSProperties }) => (
  <svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true" className={fresh ? "pl-inked" : undefined} style={{ position: "absolute", left: -by, top: -3, width: `calc(100% + ${by * 2}px)`, height: 28, overflow: "visible", ...style }}>
    <path d="M16 5C38 0 72 0 90 6C104 13 97 24 72 26C44 29 12 27 4 19C-3 11 8 4 30 2" fill="none" stroke="#8a4f1c" strokeWidth={1.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
  </svg>
);
