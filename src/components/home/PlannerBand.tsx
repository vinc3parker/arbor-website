import type { CSSProperties } from "react";
import Link from "next/link";
import { Newsreader } from "next/font/google";
import styles from "./PlannerBand.module.css";

// The planner's own book face, so the band reads as a glimpse of Arbor Planner itself.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400"],
});

/** The year a book started today is for: the coming year, or this one while it is still January (as the planner decides). */
export function plannerYear(now: Date): number {
  return now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
}

/** Whole days until the planner's year begins, while it is close enough to count down to; otherwise null. */
function daysToGo(now: Date): number | null {
  if (now.getMonth() === 0) return null;
  const days = Math.ceil((new Date(now.getFullYear() + 1, 0, 1).getTime() - now.getTime()) / 86_400_000);
  return days <= 60 ? days : null;
}

// The six books you can choose from, fanned out. Positions are percentages of the fan (wide on a laptop,
// tighter on a phone); --w is the cover's width as a percentage, which also sets its label's size.
const COVERS = [
  { id: "tide", wide: [4.03, 23.08, 27.42, -24], narrow: [1.71, 23.33, 33.71, -24], z: 1 },
  { id: "marmalade", wide: [19.35, 13.46, 29.03, -12], narrow: [14.57, 12, 35.43, -12], z: 2 },
  { id: "meadow", wide: [51.61, 13.46, 29.03, 12], narrow: [50, 12, 35.43, 12], z: 2 },
  { id: "kiln", wide: [68.55, 23.08, 27.42, 24], narrow: [64.57, 23.33, 33.71, 24], z: 1 },
  { id: "weave", wide: [34.68, 7.69, 30.65, 0], narrow: [31.43, 4.67, 37.14, 0], z: 3 },
  { id: "contour", wide: [30.65, 28.85, 38.71, -3], narrow: [25.71, 18.67, 48.57, -3], z: 4 },
] as const;

function coverStyle({ wide, narrow, z }: (typeof COVERS)[number]) {
  const [x, y, w, r] = wide;
  const [mx, my, mw, mr] = narrow;
  return {
    "--x": `${x}%`, "--y": `${y}%`, "--w": w, "--r": `${r}deg`,
    "--mx": `${mx}%`, "--my": `${my}%`, "--mw": mw, "--mr": `${mr}deg`,
    zIndex: z,
  } as CSSProperties;
}

/** Arbor Planner on the home page: a warm band with the books and one clear way in. */
export function PlannerBand({ now }: { now: Date }) {
  const year = plannerYear(now);
  const days = daysToGo(now);
  // Around the turn of the year it is about this year's start; the rest of the year, about the year ahead.
  const lead = days !== null || now.getMonth() === 0 ? `Get ${year} off to a good start` : "Plan the year ahead";
  return (
    <section id="planner" className={`${styles.band} ${newsreader.variable}`} aria-labelledby="planner-heading">
      <div className={`site-container ${styles.grid}`}>
        {/* The words and the button stay together on a laptop; on a phone the books sit between them. */}
        <div className={styles.words}>
          <div className={styles.copy}>
            <p className={styles.chip}>
              <b>{lead}</b>
              {days !== null && <>
                <span aria-hidden>·</span>
                <span>{days === 1 ? "1 day to go" : `${days} days to go`}</span>
              </>}
            </p>
            <h2 id="planner-heading" className={styles.title}>Sit down for an hour<br /> with your year.</h2>
            <p className={styles.lede}>Pick your book. Write it a chapter at a time. Leave with a plan in your own words.</p>
          </div>

          <div className={styles.cta}>
            <Link href="/year" className={styles.start}>Start your year <span aria-hidden>→</span></Link>
          </div>
        </div>

        <div className={styles.fan} aria-hidden>
          {COVERS.map((cover) => (
            <div key={cover.id} className={`${styles.cover} ${styles[cover.id]}`} style={coverStyle(cover)}>
              <div className={styles.label}>
                <small>Arbor</small>
                <em>My</em>
                <b>{year}</b>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
