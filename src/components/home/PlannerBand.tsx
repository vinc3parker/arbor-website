import type { CSSProperties } from "react";
import Link from "next/link";
import { Newsreader } from "next/font/google";
import { Cover } from "@/components/planner/Cover";
import type { CoverId } from "@/lib/planner/book";
import styles from "./PlannerBand.module.css";

// The planner's own book face, for the titles on the covers. The words around them are Arbor's.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400"],
});

// The three books you can choose from, fanned out as on the planner's own first page: the left one at the bottom, the right
// one on top. Positions are percentages of the fan (wide on a laptop, tighter on a phone); --w is the cover's width as a
// percentage, which also sets the size of its title.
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

/** Arbor Planner on the home page: the books, and one clear way in. */
export function PlannerBand({ year }: { year: number }) {
  return (
    <section id="planner" className={`${styles.band} ${newsreader.variable}`} aria-labelledby="planner-heading">
      <div className={`site-container ${styles.grid}`}>
        {/* The words and the button stay together on a laptop; on a phone the books sit between them. */}
        <div className={styles.words}>
          <div className={styles.copy}>
            <h2 id="planner-heading" className="type-h1">{year} is yours to write</h2>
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
