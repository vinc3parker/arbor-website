import { AREAS, type AreaId } from "@/lib/year/areas";

// The eight scores as a small tree: a branch for each part of life, longer
// where the score is higher, with a leaf in the guide's colour. A picture to
// look at, never a judgement: an unscored part is a short bud, not a gap.

export function treeBranches(scores: Partial<Record<AreaId, number>>, seeds: Partial<Record<AreaId, number>> = {}) {
  const n = AREAS.length;
  return AREAS.map((area, i) => {
    // Fan the branches from upper left to upper right.
    const deg = -168 + (156 / (n - 1)) * i;
    const angle = deg * (Math.PI / 180);
    const score = scores[area.id];
    const length = 18 + (score ?? 2) * 6.2;
    // Lower branches at the sides, higher in the middle, like a crown.
    const startY = 140 - Math.sin(((i + 0.5) / n) * Math.PI) * 26;
    const x1 = 100;
    const y1 = startY;
    const x2 = x1 + Math.cos(angle) * length;
    const y2 = y1 + Math.sin(angle) * length;
    const cx = x1 + Math.cos(angle) * length * 0.55 + Math.sin(angle) * 8;
    const cy = y1 + Math.sin(angle) * length * 0.55 - Math.cos(angle) * 8;
    const leaf = 6 + (seeds[area.id] ?? 0) * 1.6 + (score ?? 0) * 0.35;
    const lx = x2 + Math.cos(angle) * (leaf + 4);
    const anchor: "middle" | "end" | "start" = Math.abs(Math.cos(angle)) < 0.35 ? "middle" : Math.cos(angle) < 0 ? "end" : "start";
    // Neighbouring labels near the top take turns sitting higher, so they never touch.
    const ly = y2 + Math.sin(angle) * (leaf + 4) + 3 - (anchor === "middle" && i % 2 === 0 ? 9 : 0);
    return { area, x1, y1, x2, y2, cx, cy, leaf, lx, ly, anchor, scored: typeof score === "number" };
  });
}

export function YearTree({
  scores,
  seeds,
  size = 240,
  labels = false,
  className,
  title = "Your eight parts of life as a tree",
}: {
  scores: Partial<Record<AreaId, number>>;
  seeds?: Partial<Record<AreaId, number>>;
  size?: number;
  labels?: boolean;
  className?: string;
  title?: string;
}) {
  const branches = treeBranches(scores, seeds);
  return (
    <svg viewBox="-20 -10 240 210" width={size} height={size} className={className} role="img" aria-label={title}>
      <path d="M92 200 C95 172 96 150 100 112 C104 150 105 172 108 200Z" fill="#5C4A3A" />
      <ellipse cx="100" cy="198" rx="46" ry="5" fill="#0A0A0A" opacity="0.06" />
      {branches.map((b) => (
        <g key={b.area.id} className="year-branch">
          <path
            d={`M${b.x1},${b.y1} Q${b.cx},${b.cy} ${b.x2},${b.y2}`}
            stroke="#5C4A3A"
            strokeWidth={b.scored ? 3.2 : 2}
            strokeLinecap="round"
            fill="none"
          />
          <circle cx={b.x2} cy={b.y2} r={b.leaf} fill={b.area.colour} stroke={b.area.id === "health" ? "#9DBF00" : "none"} />
          {labels && (
            <text x={b.lx} y={b.ly} textAnchor={b.anchor} fontSize="7.5" fill="#4D4D47" fontFamily="Poppins, sans-serif">
              {b.area.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
