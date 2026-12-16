import type { ReactNode } from "react";
import type { AreaId } from "@/lib/year/areas";
import { GuideBust } from "./GuideBust";

// The pieces every Arbor Year screen shares: the branch-shaped progress bar
// and the guide asking the question.

const SECTIONS = ["Now", "Seeds", "Vision", "Intentions", "Seasons"];

export function BranchProgress({ section, fraction }: { section: number; fraction: number }) {
  // `section` is 0–4, `fraction` how far through it (0–1).
  const total = SECTIONS.length;
  const done = Math.min(1, (section + fraction) / total);
  return (
    <div className="w-full" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(done * 100)} aria-label={`Step ${section + 1} of ${total}: ${SECTIONS[section]}`}>
      <svg viewBox="0 0 300 24" className="h-6 w-full" preserveAspectRatio="none" aria-hidden="true">
        <path d="M4 14 Q 150 6 296 14" stroke="var(--line)" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path
          d="M4 14 Q 150 6 296 14"
          stroke="#5C4A3A"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${done} 1`}
          className="year-branch-grow"
        />
        {SECTIONS.map((_, i) => {
          const x = 4 + (292 / (total - 1)) * i;
          const reached = i <= section;
          return (
            <ellipse
              key={i}
              cx={x}
              cy={i === 0 || i === total - 1 ? 13 : 9.6}
              rx={reached ? 5 : 3}
              ry={reached ? 3.4 : 2.4}
              transform={`rotate(-30 ${x} 10)`}
              fill={reached ? "#67705B" : "var(--line)"}
            />
          );
        })}
      </svg>
      <p className="mt-1 text-xs font-medium text-fg-2">
        {section + 1} of {total} · {SECTIONS[section]}
      </p>
    </div>
  );
}

export function GuideSays({ area, name, children, face }: { area: AreaId; name: string; children: ReactNode; face?: "normal" | "happy" }) {
  return (
    <div className="flex items-start gap-3">
      <GuideBust area={area} size={56} face={face} className="year-pop shrink-0" />
      <div className="relative rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-3">
        <p className="text-xs font-medium text-fg-2">{name}</p>
        <div className="mt-0.5 text-lg font-medium leading-snug text-fg">{children}</div>
      </div>
    </div>
  );
}
