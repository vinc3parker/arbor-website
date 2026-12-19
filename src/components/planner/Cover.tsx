import type { CoverId } from "@/lib/planner/book";

/** A book cover: Arbor's own six patterns, with a paper label. */
export function Cover({ cover, year, name, width = 150 }: { cover: CoverId; year: number; name?: string; width?: number }) {
  return (
    <div className={`cv c-${cover}`} style={{ width, height: Math.round(width * 1.42), fontSize: width / 13, flex: "none" }} aria-hidden="true">
      <div className="cv-label">
        <small>Arbor</small>
        <em>My</em>
        <b>{year}</b>
        {name ? <span>{name}</span> : null}
      </div>
    </div>
  );
}
