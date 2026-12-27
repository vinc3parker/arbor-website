import type { Metadata } from "next";
import Link from "next/link";
import { CountLook } from "@/components/planner/CountLook";
import { CoverFan } from "@/components/planner/CoverFan";
import { OpenElsewhere } from "@/components/planner/FirstScreen";
import { TestReset } from "@/components/planner/TestReset";
import { bookYear } from "@/lib/planner/book";
import { LAST_PAGE } from "@/lib/planner/places";
import { getPageSocialMetadata } from "@/lib/seo";

const description =
  `A planner you write in, a chapter at a time. Look back at your year, picture five years on, work back to this one, and leave with a ${LAST_PAGE + 1}-page book of your own words.`;

export function generateMetadata(): Metadata {
  const title = `Arbor Planner | ${bookYear()} is yours to write`;
  return {
    title,
    description,
    alternates: { canonical: "https://arborapps.co/year" },
    ...getPageSocialMetadata(title, description, "/year"),
  };
}

// The landing (canvas: Landing, L1-Landing). Static: the year is worked out
// at build time and again in the browser when the book is made.
export const revalidate = 86400;

export default function YearLanding() {
  const year = bookYear();
  return (
    <div className="pl" style={{ display: "flex", flexDirection: "column", overflowX: "clip" }}>
      <header className="pl-top">
        <Link href="/" className="pl-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/arbor_mark_reverse.png" alt="" />
          <span>Arbor</span>
          <em>Planner</em>
        </Link>
        <TestReset />
      </header>
      {/* The books do the explaining. What's in them, why it helps and where it's kept are said inside, where they matter. */}
      <main id="main" className="pl-landing">
        <h1 className="serif">{year} is yours to write.</h1>
        <CoverFan year={year} className="pl-landing-books" />
      </main>
      <OpenElsewhere />
      <CountLook />
    </div>
  );
}
