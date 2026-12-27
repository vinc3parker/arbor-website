import { useId, type CSSProperties, type ReactNode } from "react";
import type { CoverId } from "@/lib/planner/book";
import { lineText, type LineId } from "@/lib/planner/lines";
import { COVER_H, COVER_W, coverArt, type Shape } from "@/lib/planner/covers";
import styles from "./Cover.module.css";

const Drawn = ({ shape: s }: { shape: Shape }) => <path d={s.d} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.width} strokeLinecap="round" />;

/** The same shape in one tone, nudged: the lit and shaded edges that make it look pressed in, or cut out. */
const Edge = ({ shape: s, tone, x, y }: { shape: Shape; tone: string; x: number; y: number }) => (
  <path d={s.d} fill={s.fill ? tone : "none"} stroke={s.stroke && tone} strokeWidth={s.width} strokeLinecap="round" transform={`translate(${x} ${y})`} />
);

/** Names are written smaller as they get longer, to stay on the label. */
export const tagSize = (name: string) => `${Math.max(0.5, Math.min(1.3, 12 / Math.max(name.length, 1))).toFixed(2)}em`;

/** A paper band round the book with their line on it, like the one on a new hardback. Longer lines are set smaller, to stay on the front. */
export function Band({ line }: { line: LineId | null | undefined }) {
  const text = lineText(line);
  return text && <div key={text} className={styles.band} data-band aria-hidden="true"><span style={{ fontSize: `${Math.min(1.75, 23.5 / text.length).toFixed(2)}em` }}>{text}</span></div>;
}

/**
 * A book cover, made like a book: cloth over board, the design pressed in or laid on, pages at the edge. `width` is in pixels; pass "fluid" to size it from `className` instead (set its width, and
 * its font-size to a thirteenth of that; the title scales with the font-size). Their name is on a paper label; `sign` puts
 * something to write it with there instead. `bare` is the front board alone, without the pages behind it (see BookBlock). `line` puts the band round it.
 */
export function Cover({ cover, year, name, line, sign, bare, width = 150, className, style }: {
  cover: CoverId;
  year: number;
  name?: string;
  line?: LineId | null;
  sign?: ReactNode;
  bare?: boolean;
  width?: number | "fluid";
  className?: string;
  style?: CSSProperties;
}) {
  const size: CSSProperties = width === "fluid" ? {} : { width, height: Math.round(width * 1.42), fontSize: width / 13, flex: "none" };
  const art = coverArt(cover);
  const shadow = useId();
  if (art) return (
    <div className={[styles.book, className].filter(Boolean).join(" ")} style={{ ...size, ...style }} aria-hidden={sign ? undefined : true}>
      <div className={styles.board} data-finish={art.finish} data-bare={bare || undefined} style={{ backgroundColor: art.ground, color: art.ink, "--ground": art.ground } as CSSProperties}>
        <svg className={styles.art} aria-hidden="true" viewBox={`0 0 ${COVER_W} ${COVER_H}`} preserveAspectRatio="xMidYMid slice">
          {art.finish === "pressed" ? art.shapes.map((s) => (
            <g key={s.d}>
              <Edge shape={s} tone="rgba(255,255,255,.2)" x={0.8} y={1} />
              <Edge shape={s} tone="rgba(0,0,0,.42)" x={-0.7} y={-0.9} />
              <Drawn shape={s} />
            </g>
          )) : <>
            <filter id={shadow} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0.8" dy="1.2" stdDeviation="0.7" floodColor="#2a0c05" floodOpacity="0.45" />
              <feDropShadow dx="2.5" dy="4.5" stdDeviation="3.6" floodColor="#2a0c05" floodOpacity="0.36" />
            </filter>
            {art.shapes.map((s) => (
              <g key={s.d} filter={`url(#${shadow})`}>
                <Drawn shape={s} />
                {s.fold && <path d={s.fold} fill="rgba(40,14,6,.13)" />}
              </g>
            ))}
          </>}
        </svg>
        <b className={styles.title} aria-hidden="true">My<br />{year}</b>
        <small className={styles.arbor} aria-hidden="true">Arbor</small>
        {sign || name ? <div className={styles.tag} data-landing={sign ? true : undefined}>{sign ?? <span style={{ fontSize: tagSize(name!) }}>{name}</span>}</div> : null}
      </div>
      <Band line={line} />
    </div>
  );
  return (
    <div className={[styles.cover, styles[cover], className].filter(Boolean).join(" ")} style={{ ...size, ...style }} aria-hidden="true">
      <div className={styles.label}>
        <small>Arbor</small>
        <em>My</em>
        <b>{year}</b>
        {name ? <span>{name}</span> : null}
      </div>
      <Band line={line} />
    </div>
  );
}

// The retired covers have no cloth of their own to turn in.
const ground = (cover: CoverId) => ({ "--ground": coverArt(cover)?.ground ?? "#4a3a2e" }) as CSSProperties;

/** The rest of the book, for a cover that opens: the pages' edges, the back board and the shadow. */
export const BookBlock = ({ cover }: { cover: CoverId }) => <div className={styles.block} style={ground(cover)} />;

/** The inside of the front board: endpaper, with the cloth turned in around it. */
export const BoardInside = ({ cover, children }: { cover: CoverId; children?: ReactNode }) => <div className={styles.inside} style={ground(cover)}>{children}</div>;

/** The cover in print: the front board alone, to the edges of page 1, and the same cloth on the back. */
export const PrintedCover = ({ book }: { book: { cover: CoverId; year: number; name: string; line: LineId | null } }) => <div className={`pl-printpage pl-inkpage ${styles.printed}`}><Cover cover={book.cover} year={book.year} name={book.name} line={book.line} width={559} bare style={{ height: 794 }} /></div>;

export const PrintedBack = ({ cover }: { cover: CoverId }) => (
  <div className={`pl-printpage pl-inkpage ${styles.printed}`} style={{ fontSize: 43 }}>
    <div className={`${styles.board} ${styles.backboard}`} data-bare style={ground(cover)} />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <div className={styles.imprint}><img src="/brand/arbor_mark_reverse.png" alt="Arbor" /><span>arborapps.co/year</span></div>
  </div>
);
