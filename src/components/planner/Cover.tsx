import type { CSSProperties } from "react";
import type { CoverId } from "@/lib/planner/book";
import styles from "./Cover.module.css";

/**
 * A book cover: Arbor's own six patterns, with a paper label. `width` is in pixels; pass "fluid" to size
 * it from `className` instead (set its width and font-size; the label scales with the font-size).
 */
export function Cover({ cover, year, name, width = 150, className, style }: {
  cover: CoverId;
  year: number;
  name?: string;
  width?: number | "fluid";
  className?: string;
  style?: CSSProperties;
}) {
  const size: CSSProperties = width === "fluid" ? {} : { width, height: Math.round(width * 1.42), fontSize: width / 13, flex: "none" };
  return (
    <div className={[styles.cover, styles[cover], className].filter(Boolean).join(" ")} style={{ ...size, ...style }} aria-hidden="true">
      <div className={styles.label}>
        <small>Arbor</small>
        <em>My</em>
        <b>{year}</b>
        {name ? <span>{name}</span> : null}
      </div>
    </div>
  );
}
