import type { CSSProperties } from "react";
import type { Book } from "@/lib/planner/book";
import { MONTH_SHORT, months, pastYear, ringMoments } from "@/lib/planner/derive";
import { cut } from "@/lib/planner/room";

// Part I's mark (docs/arbor-year.md §7): their year as a ring. A segment for each month, darker once it's written, with a
// dot for a month with a photo. It draws itself on page 3 when Part I is finished (data-ring, planner.css). The three moments they'll remember are amber, each with its words beside it.

const C = 120;
const at = (r: number, deg: number) => [C + r * Math.cos((deg * Math.PI) / 180), C + r * Math.sin((deg * Math.PI) / 180)].map((v) => Math.round(v * 100) / 100);
const segment = (i: number) => {
  const [a, z] = [i * 30 - 88.5, i * 30 - 61.5];
  return `M ${at(100, a).join(" ")} A 100 100 0 0 1 ${at(100, z).join(" ")} L ${at(78, z).join(" ")} A 78 78 0 0 0 ${at(78, a).join(" ")} Z`;
};
const middle = (i: number) => i * 30 - 75;

export function YearRing({ b }: { b: Book }) {
  const told = ringMoments(b);
  const amber = new Set(told.map((m) => m.month));
  return (
    <div style={{ position: "relative", width: "100%" }}>
      <svg viewBox="0 0 240 240" width="52%" style={{ display: "block", margin: "0 auto", overflow: "visible" }} role="img" aria-label={`${pastYear(b)} as a ring, with a segment for each month`}>
        {months(b).map((m, i) => {
          const [x, y] = at(64, middle(i));
          const [px, py] = at(89, middle(i));
          return (
            <g key={i}>
              <path className="pl-seg" style={{ "--i": i } as CSSProperties} d={segment(i)} fill={amber.has(i) ? "#e0a866" : m.text || m.quiet ? "rgba(60,45,30,.4)" : "rgba(60,45,30,.16)"} />
              {m.photo && m.photo !== "none" && <circle className="pl-told" cx={px} cy={py} r={2.8} fill="#fbf6ea" />}
              <text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fill="#1f1a14" opacity=".7" fontFamily="var(--font-poppins), Poppins, sans-serif">{MONTH_SHORT[i][0]}</text>
            </g>
          );
        })}
        {told.map((m, j) => <polyline key={j} className="pl-told" points={`${at(103, middle(m.month)).join(",")} ${m.right ? 243 : -3},${m.y * 2.4}`} fill="none" stroke="#b9813f" strokeWidth="1" />)}
        <text x={C} y={C + 10} textAnchor="middle" fontSize="30" fill="#1f1a14">{pastYear(b)}</text>
      </svg>
      {told.map((m, j) => (
        <div key={j} className="pl-ringwords pl-told" style={{ top: `${m.y}%`, ...(m.right ? { right: 0, textAlign: "left" } : { left: 0, textAlign: "right" }) }}>{cut(m.text, 90, 14, 3)}</div>
      ))}
    </div>
  );
}
