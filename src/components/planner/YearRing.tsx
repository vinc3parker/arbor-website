import type { Book } from "@/lib/planner/book";
import { MONTH_SHORT, littleBetter, littleWorse, months, remembered } from "@/lib/planner/derive";

// Chapter I's mark (docs/arbor-year.md §7): their year as a ring. Each
// segment is a month they wrote; amber for the three they'll remember; a dot
// for a month with a photo. Inside, the little things: solid made a day
// better, dashed wore them down. No words of theirs, so it's safe to share.

export function YearRing({ b, size = 240, ink = false }: { b: Book; size?: number; ink?: boolean }) {
  const ms = months(b);
  const rem = new Set(remembered(b).map((r) => r.month).filter((m) => m != null));
  const line = ink ? "#1f1a14" : "#f3e7d3";
  const faint = ink ? "rgba(60,45,30,.18)" : "rgba(240,226,200,.16)";
  const c = 120;
  const R = 100;
  const r = 78;
  const seg = (i: number) => {
    const a0 = ((i * 30 - 90 + 1.5) * Math.PI) / 180;
    const a1 = (((i + 1) * 30 - 90 - 1.5) * Math.PI) / 180;
    const p = (rad: number, a: number) => `${c + rad * Math.cos(a)} ${c + rad * Math.sin(a)}`;
    return `M ${p(R, a0)} A ${R} ${R} 0 0 1 ${p(R, a1)} L ${p(r, a1)} A ${r} ${r} 0 0 0 ${p(r, a0)} Z`;
  };
  const better = littleBetter(b).length;
  const worse = littleWorse(b).length;
  return (
    <svg viewBox="0 0 240 240" width={size} height={size} role="img" aria-label="Your year as a ring: one segment for each month you wrote">
      {ms.map((m, i) => {
        const written = !!(m.text || m.quiet);
        const mid = ((i * 30 + 15 - 90) * Math.PI) / 180;
        return (
          <g key={i}>
            <path d={seg(i)} fill={rem.has(i) ? "#e0a866" : written ? (ink ? "rgba(60,45,30,.45)" : "rgba(240,226,200,.55)") : faint} />
            {m.photo && <circle cx={c + 111 * Math.cos(mid)} cy={c + 111 * Math.sin(mid)} r={3.2} fill={line} />}
            <text x={c + 64 * Math.cos(mid)} y={c + 64 * Math.sin(mid) + 3.5} textAnchor="middle" fontSize="10" fill={line} opacity=".7" fontFamily="var(--font-poppins), Poppins, sans-serif">{MONTH_SHORT[i][0]}</text>
          </g>
        );
      })}
      {Array.from({ length: Math.min(better, 6) }, (_, i) => <circle key={"b" + i} cx={c} cy={c} r={14 + i * 6} fill="none" stroke="#e0a866" strokeWidth="1.4" />)}
      {Array.from({ length: Math.min(worse, 6) }, (_, i) => <circle key={"w" + i} cx={c} cy={c} r={17 + i * 6} fill="none" stroke={line} strokeOpacity=".5" strokeWidth="1" strokeDasharray="2 3" />)}
    </svg>
  );
}
