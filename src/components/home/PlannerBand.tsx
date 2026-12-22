import type { CSSProperties } from "react";
import Link from "next/link";
import { Newsreader } from "next/font/google";
import { Cover } from "@/components/planner/Cover";
import type { CoverId } from "@/lib/planner/book";
import styles from "./PlannerBand.module.css";

// The planner's own book face, for the labels on the covers. The words around them are Arbor's.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400"],
});

// The six books you can choose from, fanned out. Positions are percentages of the fan (wide on a laptop,
// tighter on a phone); --w is the cover's width as a percentage, which also sets its label's size.
type Spot = readonly [x: number, y: number, width: number, turn: number];
const COVERS: { id: CoverId; wide: Spot; narrow: Spot; z: number }[] = [
  { id: "tide", wide: [4.03, 23.08, 27.42, -24], narrow: [1.71, 23.33, 33.71, -24], z: 1 },
  { id: "marmalade", wide: [19.35, 13.46, 29.03, -12], narrow: [14.57, 12, 35.43, -12], z: 2 },
  { id: "meadow", wide: [51.61, 13.46, 29.03, 12], narrow: [50, 12, 35.43, 12], z: 2 },
  { id: "kiln", wide: [68.55, 23.08, 27.42, 24], narrow: [64.57, 23.33, 33.71, 24], z: 1 },
  { id: "weave", wide: [34.68, 7.69, 30.65, 0], narrow: [31.43, 4.67, 37.14, 0], z: 3 },
  { id: "contour", wide: [30.65, 28.85, 38.71, -3], narrow: [25.71, 18.67, 48.57, -3], z: 4 },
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

/** Arbor Planner on the home page: the books, and one clear way in. */
export function PlannerBand({ year }: { year: number }) {
  return (
    <section id="planner" className={`${styles.band} ${newsreader.variable}`} aria-labelledby="planner-heading">
      <div className={`site-container ${styles.grid}`}>
        {/* The words and the button stay together on a laptop; on a phone the books sit between them. */}
        <div className={styles.words}>
          <div className={styles.copy}>
            <h2 id="planner-heading" className="type-h1">Sit down for an hour with your {year}</h2>
            <p className={styles.lede}>Pick your book in Arbor Planner. Write it a chapter at a time. Leave with a plan in your own words.</p>
          </div>
          <div className={styles.cta}>
            <Link href="/year" className="ui-primary">Start your book</Link>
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
