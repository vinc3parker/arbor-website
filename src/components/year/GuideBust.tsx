import type { AreaId } from "@/lib/year/areas";

// A guide as a bust in a disc, drawn in code from the chunky-soft shapes in
// shared/design-system/characters (head, hair, colours from `CH`). Flat fills,
// a darker shadow half on the right, dot eyes, soft cheeks, no outline.

type Hair = "buzz" | "long" | "slick" | "shortcurl" | "quiff" | "receding" | "afro" | "bob";
type Head = "square" | "round" | "egg" | "wide" | "oval";

interface Look {
  skin: string;
  skinD: string;
  hair: string;
  top: string;
  topD: string;
  head: Head;
  hairS: Hair;
  extra?: "band" | "glasses" | "glasses2" | "shades" | "beard";
  extraColour?: string;
}

const LOOKS: Record<AreaId, Look> = {
  health: { skin: "#C98E68", skinD: "#A9714F", hair: "#1A1A1A", top: "#D4FF00", topD: "#B5DA00", head: "square", hairS: "buzz", extra: "band", extraColour: "#00D1FF" },
  wellbeing: { skin: "#E5B896", skinD: "#C9997A", hair: "#6B4A3A", top: "#6FD6C9", topD: "#55BCAF", head: "round", hairS: "long" },
  organisation: { skin: "#B9785A", skinD: "#985E43", hair: "#3A2418", top: "#DC143C", topD: "#B00F30", head: "egg", hairS: "slick" },
  finance: { skin: "#8D5A3C", skinD: "#71462E", hair: "#1A1A1A", top: "#FF6B5B", topD: "#E2513F", head: "wide", hairS: "shortcurl" },
  adventure: { skin: "#E2AD86", skinD: "#C48E69", hair: "#B8742E", top: "#5A321E", topD: "#472717", head: "square", hairS: "quiff", extra: "shades" },
  purpose: { skin: "#C68C64", skinD: "#A6704C", hair: "#9A9A96", top: "#0C375C", topD: "#082845", head: "oval", hairS: "receding", extra: "beard" },
  connections: { skin: "#9A6444", skinD: "#7C4D32", hair: "#2E1A12", top: "#EB729A", topD: "#D2587F", head: "wide", hairS: "afro" },
  growth: { skin: "#E0B08C", skinD: "#C2916D", hair: "#4A3428", top: "#3A2036", topD: "#2A1627", head: "square", hairS: "bob", extra: "glasses2" },
};

const HEAD: Record<Head, { rx: number; ry: number }> = {
  square: { rx: 25, ry: 25 },
  round: { rx: 25, ry: 24 },
  egg: { rx: 23, ry: 26 },
  wide: { rx: 28, ry: 24 },
  oval: { rx: 22, ry: 28 },
};

function headShape(head: Head, cx: number, cy: number, fill: string) {
  const { rx, ry } = HEAD[head];
  if (head === "square") return <rect x={cx - rx} y={cy - ry} width={rx * 2} height={ry * 2} rx={rx * 0.58} fill={fill} />;
  if (head === "egg")
    return (
      <path
        d={`M${cx},${cy - ry} C${cx + rx * 0.85},${cy - ry} ${cx + rx},${cy - ry * 0.1} ${cx + rx * 0.92},${cy + ry * 0.35} C${cx + rx * 0.8},${cy + ry * 0.95} ${cx + rx * 0.35},${cy + ry} ${cx},${cy + ry} C${cx - rx * 0.35},${cy + ry} ${cx - rx * 0.8},${cy + ry * 0.95} ${cx - rx * 0.92},${cy + ry * 0.35} C${cx - rx},${cy - ry * 0.1} ${cx - rx * 0.85},${cy - ry} ${cx},${cy - ry}Z`}
        fill={fill}
      />
    );
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} />;
}

export function GuideBust({
  area,
  size = 64,
  face = "normal",
  className,
}: {
  area: AreaId;
  size?: number;
  face?: "normal" | "happy";
  className?: string;
}) {
  const l = LOOKS[area];
  const { rx, ry } = HEAD[l.head];
  const cx = 50;
  const cy = 46;
  const top = cy - ry;
  const id = `guide-${area}`;

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${id}-disc`}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
        <clipPath id={`${id}-head`}>{headShape(l.head, cx, cy, "#000")}</clipPath>
      </defs>
      <g clipPath={`url(#${id}-disc)`}>
        <circle cx="50" cy="50" r="50" fill="#EDECE6" />
        {/* Shoulders: the guide's colour, with the shadow half on the right. */}
        <rect x="16" y="76" width="68" height="40" rx="22" fill={l.top} />
        <path d="M50 76 H62 a22 22 0 0 1 22 22 V116 H50Z" fill={l.topD} />
        <rect x="43" y="66" width="14" height="14" rx="5" fill={l.skinD} />

        {/* Hair behind the head. */}
        {l.hairS === "long" && <rect x={cx - rx - 4} y={top - 2} width={rx * 2 + 8} height={ry * 2.1} rx={rx} fill={l.hair} />}
        {l.hairS === "bob" && <rect x={cx - rx - 4} y={top - 3} width={rx * 2 + 8} height={ry * 1.75} rx={10} fill={l.hair} />}
        {l.hairS === "slick" && <circle cx={cx} cy={top - 7} r={9} fill={l.hair} />}
        {l.hairS === "afro" && <ellipse cx={cx} cy={cy - 7} rx={rx + 8} ry={ry + 7} fill={l.hair} />}

        {headShape(l.head, cx, cy, l.skin)}
        <g clipPath={`url(#${id}-head)`}>
          <rect x={cx + rx * 0.35} y={top} width={rx} height={ry * 2} fill={l.skinD} opacity="0.55" />
          {/* Hair in front, clipped to the head. */}
          {l.hairS === "buzz" && <rect x={cx - rx} y={top} width={rx * 2} height={ry * 0.48} fill={l.hair} />}
          {l.hairS === "long" && (
            <path d={`M${cx - rx},${cy + ry} V${top} H${cx + rx} V${cy + ry} H${cx + rx * 0.78} Q${cx + rx * 0.85},${cy - ry * 0.25} ${cx + rx * 0.15},${cy - ry * 0.55} Q${cx - rx * 0.3},${cy - ry * 0.62} ${cx - rx * 0.65},${cy - ry * 0.2} Q${cx - rx * 0.85},${cy + ry * 0.2} ${cx - rx * 0.78},${cy + ry}Z`} fill={l.hair} />
          )}
          {l.hairS === "slick" && <path d={`M${cx - rx},${cy - ry * 0.25} V${top} H${cx + rx} V${cy - ry * 0.25} Q${cx},${cy - ry * 0.85} ${cx - rx},${cy - ry * 0.25}Z`} fill={l.hair} />}
          {l.hairS === "quiff" && <path d={`M${cx - rx},${cy - ry * 0.2} V${top} H${cx + rx} V${cy - ry * 0.3} Q${cx + rx * 0.3},${cy - ry * 0.58} ${cx - rx * 0.6},${cy - ry * 0.48} Q${cx - rx * 0.9},${cy - ry * 0.4} ${cx - rx},${cy - ry * 0.2}Z`} fill={l.hair} />}
          {l.hairS === "receding" && <path d={`M${cx - rx},${cy - ry * 0.05} V${top} H${cx + rx} V${cy - ry * 0.05} Q${cx + rx * 0.75},${cy - ry * 0.35} ${cx + rx * 0.45},${cy - ry * 0.62} Q${cx},${cy - ry * 0.78} ${cx - rx * 0.45},${cy - ry * 0.62} Q${cx - rx * 0.75},${cy - ry * 0.35} ${cx - rx},${cy - ry * 0.05}Z`} fill={l.hair} />}
          {(l.hairS === "shortcurl" || l.hairS === "afro") && (
            <g fill={l.hair}>
              <rect x={cx - rx} y={top} width={rx * 2} height={ry * 0.42} />
              {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
                <circle key={i} cx={cx + (i * rx) / 4} cy={cy - ry * 0.6} r={rx / 5.5} />
              ))}
            </g>
          )}
          {l.hairS === "bob" && (
            <g fill={l.hair}>
              <rect x={cx - rx} y={top} width={rx * 2} height={ry * 0.75} />
              <rect x={cx - rx} y={top} width={rx * 0.38} height={ry * 2} />
              <rect x={cx + rx * 0.62} y={top} width={rx * 0.38} height={ry * 2} />
            </g>
          )}
          {l.extra === "beard" && <path d={`M${cx - rx},${cy + ry * 0.05} Q${cx - rx * 0.6},${cy + ry * 0.45} ${cx - rx * 0.3},${cy + ry * 0.42} Q${cx},${cy + ry * 0.32} ${cx + rx * 0.3},${cy + ry * 0.42} Q${cx + rx * 0.6},${cy + ry * 0.45} ${cx + rx},${cy + ry * 0.05} V${cy + ry} H${cx - rx}Z`} fill={l.hair} />}
        </g>
        {l.extra === "band" && <rect x={cx - rx} y={top + ry * 0.45} width={rx * 2} height="4" fill={l.extraColour} />}

        {/* Face. */}
        <circle cx={cx - 8} cy={cy + 3} r="2.6" fill="#1A1A1A" />
        <circle cx={cx + 8} cy={cy + 3} r="2.6" fill="#1A1A1A" />
        <ellipse cx={cx - 14} cy={cy + 10} rx="4" ry="2.4" fill="#E58A8A" opacity="0.45" />
        <ellipse cx={cx + 14} cy={cy + 10} rx="4" ry="2.4" fill="#E58A8A" opacity="0.45" />
        {face === "happy" ? (
          <path d={`M${cx - 6},${cy + 12} Q${cx},${cy + 19} ${cx + 6},${cy + 12}Z`} fill="#5A2A22" />
        ) : (
          <path d={`M${cx - 5},${cy + 13} Q${cx},${cy + 17} ${cx + 5},${cy + 13}`} stroke="#5A2A22" strokeWidth="2" fill="none" strokeLinecap="round" />
        )}
        {l.extra === "glasses2" && (
          <g stroke="#1A1A1A" strokeWidth="1.6" fill="none">
            <rect x={cx - 14} y={cy - 2} width="11" height="9" rx="2" />
            <rect x={cx + 3} y={cy - 2} width="11" height="9" rx="2" />
            <path d={`M${cx - 3},${cy + 2} H${cx + 3}`} />
          </g>
        )}
        {l.extra === "beard" && (
          <g stroke="#1A1A1A" strokeWidth="1.4" fill="none">
            <circle cx={cx - 8} cy={cy + 3} r="5" />
            <circle cx={cx + 8} cy={cy + 3} r="5" />
            <path d={`M${cx - 3},${cy + 3} H${cx + 3}`} />
          </g>
        )}
        {l.extra === "shades" && (
          <g fill="#1A1A1A">
            <rect x={cx - 15} y={top + 5} width="12" height="6" rx="3" />
            <rect x={cx + 3} y={top + 5} width="12" height="6" rx="3" />
            <rect x={cx - 3} y={top + 6} width="6" height="2" />
          </g>
        )}
      </g>
    </svg>
  );
}
