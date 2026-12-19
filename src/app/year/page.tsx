import Link from "next/link";
import { Cover } from "@/components/planner/Cover";
import { bookYear } from "@/lib/planner/book";
import { CHAPTERS } from "@/lib/planner/content";
import { getPageSocialMetadata } from "@/lib/seo";

const title = "Arbor Planner | Sit down for an hour with your year";
const description =
  "A free planner you write in, a chapter at a time. Look back at your year, picture five years on, work back to this one, and leave with a 32-page book of your own words.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "https://arborapps.co/year" },
  ...getPageSocialMetadata(title, description, "/year"),
};

// The landing (canvas: Landing, L1-Landing). Static: the year is worked out
// at build time and again in the browser when the book is made.
export const revalidate = 86400;

const WHY = [
  "Writing your goals down and checking your progress makes you more likely to reach them.",
  "Deciding exactly when and where you’ll take a step makes you more likely to take it.",
  "Picturing what you want, and what might get in the way, works better than picturing success alone.",
];

export default function YearLanding() {
  const year = bookYear();
  return (
    <div className="pl">
      <header className="pl-top">
        <Link href="/" className="pl-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/arbor_mark_reverse.png" alt="" />
          <span>Arbor</span>
          <em>Planner</em>
        </Link>
        <span className="pl-topnote">Free · no sign-up</span>
      </header>
      <main id="main" style={{ maxWidth: 1180, margin: "0 auto", padding: "clamp(32px, 7vw, 88px) 24px 64px", display: "flex", flexWrap: "wrap", gap: "48px 72px", alignItems: "center" }}>
        <div style={{ flex: "1 1 420px", display: "flex", flexDirection: "column", gap: 22 }}>
          <span style={{ fontSize: 12, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--amber)" }}>Arbor Planner · {year}</span>
          <h1 className="serif" style={{ margin: 0, fontWeight: 400, fontSize: "clamp(40px, 6.4vw, 68px)", lineHeight: 1.04 }}>Sit down for an hour with your year.</h1>
          <p style={{ margin: 0, fontSize: 18, lineHeight: 1.55, color: "var(--text-2)", maxWidth: 520 }}>
            Leave with a picture of who you are, and a written plan for where you’re going.
          </p>
          <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <Link href="/year/write" className="pl-btn pl-btn--main" style={{ padding: "0 28px" }}>Choose your book</Link>
            <span style={{ fontSize: 13, color: "var(--text-3)" }}>Six chapters · about an hour · free</span>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-3)", maxWidth: 480 }}>Everything you write stays on your device. Do it in one sitting, or a chapter at a time.</p>
        </div>
        <div style={{ flex: "0 1 340px", display: "flex", justifyContent: "center" }}>
          <div style={{ transform: "rotate(-4deg)" }}><Cover cover="contour" year={year} width={260} /></div>
        </div>
        <section aria-labelledby="chapters" style={{ flex: "1 1 100%", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 2, borderTop: "1px solid var(--line)", paddingTop: 28 }}>
          <h2 id="chapters" className="pl-sr">The six chapters</h2>
          {CHAPTERS.map((c) => (
            <div key={c.id} style={{ display: "flex", flexDirection: "column", gap: 4, padding: "8px 12px 8px 0" }}>
              <span className="serif" style={{ color: "var(--amber)", fontSize: 18 }}>{c.num}</span>
              <span className="serif" style={{ fontSize: 19 }}>{c.title}</span>
              <span style={{ fontSize: 12, color: "var(--text-3)" }}>About {c.mins} minutes</span>
            </div>
          ))}
        </section>
        <section aria-labelledby="why" style={{ flex: "1 1 100%", display: "flex", flexDirection: "column", gap: 16 }}>
          <h2 id="why" className="serif" style={{ margin: 0, fontWeight: 400, fontSize: 28 }}>Why it’s worth an hour</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 22 }}>
            {WHY.map((w, i) => (
              <p key={w} style={{ margin: 0, display: "flex", gap: 12, fontSize: 15, lineHeight: 1.55, color: "var(--text-2)" }}>
                <span className="serif" style={{ fontStyle: "italic", color: "var(--amber)", fontSize: 17 }}>{["i", "ii", "iii"][i]}</span>
                {w}
              </p>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
