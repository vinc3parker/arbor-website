import type { Constellation } from "@/lib/planner/constellations";

// A constellation as the canvas drew it (approved look, docs/arbor-year.md §7):
// a starry sky, soft fading glows, an uneven twinkle and a very faint dotted
// trail. For the choosing slip and the share image; the book draws its own, with their stars' names (book/Sky.tsx).

function rand(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function ConstellationArt({ c, size = 260, twinkle = true, sky = true }: { c: Constellation; size?: number; twinkle?: boolean; sky?: boolean }) {
  const r = rand(c.id);
  const fg = "#f3e7d3";
  const amber = "#e0a866";
  const pad = 14;
  const bg = sky ? Array.from({ length: 46 }, () => ({ x: -pad + r() * (160 + pad * 2), y: -pad + r() * (160 + pad * 2), rad: 0.5 + r() * 0.9, o: 0.12 + r() * 0.33, d: 3.5 + r() * 3.4, b: r() * 4 })) : [];
  return (
    <svg viewBox={`${-pad} ${-pad} ${160 + pad * 2} ${160 + pad * 2}`} width={size} height={size} role="img" aria-label={`The ${c.name}`} style={{ overflow: "visible", display: "block" }}>
      {bg.map((s, i) => (
        <g key={`b${i}`} opacity={s.o}>
          <circle cx={s.x} cy={s.y} r={s.rad} fill={fg} className={twinkle && i % 3 === 0 ? "pl-tw" : undefined} style={twinkle && i % 3 === 0 ? ({ "--d": `${s.d}s`, "--b": `${s.b}s` } as React.CSSProperties) : undefined} />
        </g>
      ))}
      {c.lines.map(([x1, y1, x2, y2], i) => (
        <line key={`l${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(240,226,200,.38)" strokeWidth={1.4} strokeLinecap="round" strokeDasharray="0.1 6" opacity={0.7} />
      ))}
      {c.stars.map(([x, y, bright], i) => {
        const col = bright ? amber : fg;
        const core = bright ? 4.2 : 2.4;
        const glow = bright ? 17 : 9;
        return (
          <g key={`s${i}`} className={twinkle ? "pl-tw" : undefined} style={twinkle ? ({ "--d": `${3 + r() * 2.2}s`, "--b": `${r() * 3}s` } as React.CSSProperties) : undefined}>
            {Array.from({ length: 8 }, (_, k) => <circle key={k} cx={x} cy={y} r={glow - (k * (glow - core)) / 8} fill={col} opacity={bright ? 0.05 : 0.035} />)}
            <circle cx={x} cy={y} r={core} fill={col} />
          </g>
        );
      })}
    </svg>
  );
}
