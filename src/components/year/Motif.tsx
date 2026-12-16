import type { MotifShape } from "@/lib/year/areas";

// The vision board's pictures for the first version: flat shapes drawn in
// code in the guide's colour, in the same made-not-generated spirit as the
// characters. A licensed photo library can replace these by id later.

export function MotifArt({ shape, colour, ink }: { shape: MotifShape; colour: string; ink: string }) {
  const soft = `${colour}33`;
  switch (shape) {
    case "sunrise":
      return (
        <g>
          <rect width="100" height="100" fill={soft} />
          <circle cx="50" cy="66" r="24" fill={colour} />
          <rect y="66" width="100" height="34" fill="#F6F5F2" />
          <path d="M0 66 H100" stroke={ink} strokeWidth="2" />
          {[-60, -30, 0, 30, 60].map((a) => (
            <path key={a} d={`M50 66 L${50 + Math.sin((a * Math.PI) / 180) * 44} ${66 - Math.cos((a * Math.PI) / 180) * 44}`} stroke={ink} strokeWidth="1.5" strokeDasharray="2 4" />
          ))}
        </g>
      );
    case "waves":
      return (
        <g>
          <rect width="100" height="100" fill="#F6F5F2" />
          {[40, 56, 72, 88].map((y, i) => (
            <path key={y} d={`M-10 ${y} q 15 -10 30 0 t 30 0 t 30 0 t 30 0`} stroke={i % 2 ? ink : colour} strokeWidth="5" fill="none" strokeLinecap="round" />
          ))}
          <circle cx="76" cy="20" r="9" fill={colour} />
        </g>
      );
    case "peaks":
      return (
        <g>
          <rect width="100" height="100" fill={soft} />
          <path d="M-5 100 L35 38 L55 66 L72 46 L105 100Z" fill={ink} />
          <path d="M35 38 L44 52 L38 50 L32 56 L28 49Z" fill="#F6F5F2" />
          <circle cx="78" cy="22" r="8" fill={colour} />
        </g>
      );
    case "path":
      return (
        <g>
          <rect width="100" height="100" fill="#F6F5F2" />
          <path d="M42 100 C 46 76, 70 70, 58 50 S 46 24, 54 10" stroke={colour} strokeWidth="14" fill="none" strokeLinecap="round" />
          <path d="M42 100 C 46 76, 70 70, 58 50 S 46 24, 54 10" stroke={ink} strokeWidth="1.5" strokeDasharray="3 5" fill="none" />
          <circle cx="22" cy="30" r="10" fill={soft} />
          <circle cx="82" cy="78" r="12" fill={soft} />
        </g>
      );
    case "leaf":
      return (
        <g>
          <rect width="100" height="100" fill={soft} />
          <path d="M22 80 C 22 40, 50 18, 82 18 C 82 52, 60 80, 22 80Z" fill={colour} />
          <path d="M22 80 C 40 62, 56 46, 76 24" stroke={ink} strokeWidth="2" fill="none" />
        </g>
      );
    case "moon":
      return (
        <g>
          <rect width="100" height="100" fill={ink} />
          <circle cx="54" cy="44" r="22" fill={colour} />
          <circle cx="64" cy="38" r="20" fill={ink} />
          {[[20, 20], [80, 70], [26, 74], [84, 22]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="#F6F5F2" />
          ))}
        </g>
      );
    case "window":
      return (
        <g>
          <rect width="100" height="100" fill="#F6F5F2" />
          <rect x="24" y="18" width="52" height="62" rx="26" fill={soft} stroke={ink} strokeWidth="2" />
          <path d="M50 18 V80 M24 52 H76" stroke={ink} strokeWidth="2" />
          <rect x="16" y="80" width="68" height="6" rx="3" fill={colour} />
        </g>
      );
    case "book":
      return (
        <g>
          <rect width="100" height="100" fill={soft} />
          <rect x="20" y="62" width="60" height="12" rx="2" fill={ink} />
          <rect x="26" y="48" width="52" height="12" rx="2" fill={colour} />
          <rect x="18" y="34" width="56" height="12" rx="2" fill="#F6F5F2" stroke={ink} strokeWidth="1.5" />
          <rect x="30" y="22" width="40" height="10" rx="2" fill={colour} opacity="0.6" />
        </g>
      );
    case "stack":
      return (
        <g>
          <rect width="100" height="100" fill="#F6F5F2" />
          {[70, 60, 50, 40].map((y) => (
            <ellipse key={y} cx="44" cy={y} rx="22" ry="7" fill={colour} stroke={ink} strokeWidth="1.5" />
          ))}
          <path d="M66 70 V26 M58 34 L66 26 L74 34" stroke={ink} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "rings":
      return (
        <g>
          <rect width="100" height="100" fill={soft} />
          <circle cx="38" cy="50" r="20" fill="none" stroke={colour} strokeWidth="8" />
          <circle cx="62" cy="50" r="20" fill="none" stroke={ink} strokeWidth="8" opacity="0.85" />
        </g>
      );
    case "spark":
      return (
        <g>
          <rect width="100" height="100" fill="#F6F5F2" />
          <path d="M50 14 L57 43 L86 50 L57 57 L50 86 L43 57 L14 50 L43 43Z" fill={colour} />
          <circle cx="50" cy="50" r="5" fill={ink} />
        </g>
      );
    case "seed":
      return (
        <g>
          <rect width="100" height="100" fill={soft} />
          <rect y="70" width="100" height="30" fill={ink} opacity="0.85" />
          <path d="M50 70 V40" stroke={colour} strokeWidth="3" />
          <path d="M50 52 C 36 52, 30 42, 30 34 C 42 34, 50 42, 50 52Z" fill={colour} />
          <path d="M50 46 C 64 46, 70 36, 70 28 C 58 28, 50 36, 50 46Z" fill={colour} />
          <ellipse cx="50" cy="78" rx="6" ry="4" fill="#F6F5F2" />
        </g>
      );
  }
}

export function Motif({
  shape,
  colour,
  ink,
  className,
  label,
}: {
  shape: MotifShape;
  colour: string;
  ink: string;
  className?: string;
  label?: string;
}) {
  return (
    <svg viewBox="0 0 100 100" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} preserveAspectRatio="xMidYMid slice">
      <MotifArt shape={shape} colour={colour} ink={ink} />
    </svg>
  );
}
