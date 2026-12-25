import type { CSSProperties } from "react";
import Link from "next/link";
import { Newsreader } from "next/font/google";
import { Cover } from "@/components/planner/Cover";
import { bookYear, type CoverId } from "@/lib/planner/book";
import styles from "./PlannerBand.module.css";

// The planner's own book face, so the band reads as a glimpse of Arbor Planner itself.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400"],
});

/** Whole days until the planner's year begins, while it is close enough to count down to; otherwise null. */
function daysToGo(now: Date): number | null {
  if (now.getMonth() === 0) return null;
  const days = Math.ceil((new Date(now.getFullYear() + 1, 0, 1).getTime() - now.getTime()) / 86_400_000);
  return days <= 60 ? days : null;
}

// The three books you can choose from, fanned out as on the planner's own first page: the left one at the bottom, the right
// one on top. Positions are percentages of the fan (wide on a laptop,
// tighter on a phone); --w is the cover's width as a percentage, which also sets its label's size.
type Spot = readonly [x: number, y: number, width: number, turn: number];
const COVERS: { id: CoverId; wide: Spot; narrow: Spot; z: number }[] = [
  { id: "rings", wide: [8, 21, 36, -15], narrow: [6, 20, 38, -15], z: 1 },
  { id: "daylight", wide: [32, 13, 36, 0], narrow: [31, 11, 38, 0], z: 2 },
  { id: "leaves", wide: [56, 21, 36, 15], narrow: [56, 20, 38, 15], z: 3 },
];

function coverStyle({ wide, narrow, z }: (typeof COVERS)[number]): CSSProperties {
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
  const year = bookYear(now);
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
            <h2 id="planner-heading" className={styles.title}>{year} is yours<br /> to write.</h2>
            <p className={styles.lede}>Pick your book. Write it a chapter at a time. Leave with a plan in your own words.</p>
          </div>

          <div className={styles.cta}>
            <Link href="/year" className={styles.start}>Start your year <span aria-hidden>→</span></Link>
          </div>
        </div>

        <div className={styles.fan} aria-hidden>
          {COVERS.map((cover) => (
            <Cover key={cover.id} cover={cover.id} year={year} width="fluid" className={styles.book} style={coverStyle(cover)} />
          ))}
        </div>
      </div>
    </section>
  );
}
