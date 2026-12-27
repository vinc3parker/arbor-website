"use client";

import { useContext, useState, type CSSProperties } from "react";
import { type Book } from "@/lib/planner/book";
import { SKY_H as H, SKY_W as W, skyFor } from "@/lib/planner/sky";
import { PageCtx, Spot } from "./Spot";

// The last two pages of Part II (docs/arbor-year.md §7): a page of night sky, the same in every book. When the part is
// finished what they value comes out as stars, one at a time. Then they choose which figure they were this year, and
// the stars move into it: the trail between them, and its name (planner.css).

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Every star without a name. Set out once, so it's one sky. */
const FAR = (() => {
  let h = 20261224;
  const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  return Array.from({ length: 150 }, () => ({ x: r1(r() * W), y: r1(r() * H), r: r1(0.6 + r() ** 3 * 2), o: r1(0.2 + r() * 0.5), d: r1(3.5 + r() * 3.4), b: r1(r() * 4) }));
})();

/** How long their stars take to come out, in milliseconds. */
export const STARS_MS = 3400;

const move = (x: number, y: number) => ({ transform: `translate(${r1(x)}px, ${r1(y)}px)` });
const late = (ms: number) => ({ "--at": `${Math.round(ms)}ms` }) as CSSProperties;
const twinkle = (i: number) => ({ "--d": `${3 + (i % 5) * 0.45}s`, "--b": `${(i * 0.7) % 3}s` }) as CSSProperties;

export function NightSky({ b, n, bare }: { b: Book; n: number; /** For a picture that has its own words. */ bare?: boolean }) {
  const { narrow, live } = useContext(PageCtx);
  const size = narrow ? 26 : 19;
  const out = !!b.dry.c2;
  const { stars, others, trail, shape } = skyFor(b, size);
  // The figure draws itself when they choose it, not each time they turn to the page.
  const [seen, setSeen] = useState<{ id?: string; drawn?: boolean }>({ id: shape?.id });
  if (seen.id !== shape?.id) setSeen({ id: shape?.id, drawn: true });
  return (
    <div className="pl-printpage pl-nightpage" data-join={seen.drawn} style={{ width: narrow ? "100%" : W, height: narrow ? "auto" : H, minHeight: narrow ? "100%" : undefined, position: "relative", overflow: "hidden" }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }} role="img" aria-label={!out ? "A night sky" : `${shape ? `The ${shape.name}, drawn in stars` : "Stars, not joined up yet"}: ${stars.map((s) => s.name).join(", ")}`}>
        {FAR.map((s, i) => <g key={i} opacity={s.o}><circle cx={s.x} cy={s.y} r={s.r} className={live && i % 4 === 0 ? "pl-tw" : undefined} style={{ "--d": `${s.d}s`, "--b": `${s.b}s` } as CSSProperties} /></g>)}
        {out && shape && (
          <g key={shape.id}>
            {trail.map(([x, y], i) => <circle key={`d${i}`} className="pl-join" style={late(1300 + (i * 1300) / trail.length)} cx={r1(x)} cy={r1(y)} r={1.5} opacity={0.5} />)}
            {others.map(([x, y], i) => <g key={`o${i}`} className="pl-join" style={late(1000 + i * 90)}><g className={live ? "pl-tw" : undefined} style={twinkle(i + 2)}><circle cx={x} cy={y} r={9} opacity={0.1} /><circle cx={x} cy={y} r={3.4} opacity={0.85} /></g></g>)}
            {!bare && <text className="pl-join" style={late(2500)} x={W / 2} y={656} textAnchor="middle" fontSize={narrow ? 48 : 40}>The {shape.name}</text>}
          </g>
        )}
        {out && stars.map((s, i) => (
          <g key={s.name} className="pl-out" style={late(300 + i * 480)}>
            <g className="pl-star" style={move(s.x, s.y)} fill={i ? undefined : "#e0a866"}>
              <g className={live && !s.faint ? "pl-tw" : undefined} style={twinkle(i)}>
                {!s.faint && Array.from({ length: 8 }, (_, k) => <circle key={k} r={s.r * 4 - (k * s.r * 3) / 8} opacity={i ? 0.035 : 0.05} />)}
                {s.faint ? <circle r={s.r} fill="#18202c" stroke={i ? "#f3e7d3" : "#e0a866"} strokeOpacity={0.75} strokeWidth={1.3} strokeDasharray="2.4 2.6" /> : <circle r={s.r} />}
              </g>
            </g>
            <g className="pl-star" style={move(s.tx, s.ty)}><text className="pl-starname" y={size * 0.33} textAnchor="middle" fontSize={size} opacity={s.faint ? 0.72 : 1}>{s.name}</text></g>
          </g>
        ))}
      </svg>
      {live && <Spot k="finish.c2" label={!out ? "Finish Part II, and your stars come out" : shape ? "Choose another shape, or share it" : "Join up my stars"} pen={false} style={{ position: "absolute", inset: 0 }} />}
      {!bare && <div style={{ position: "absolute", left: narrow ? 26 : 60, bottom: narrow ? 26 : 40, fontFamily: "var(--font-poppins), Poppins, system-ui, sans-serif", fontSize: 12, color: "#c9b896" }}>{n}<span style={{ marginLeft: 14 }}>{b.title}</span></div>}
    </div>
  );
}
