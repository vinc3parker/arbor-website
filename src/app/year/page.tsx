import { connection } from "next/server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { GuideBust } from "@/components/year/GuideBust";
import { YearTree } from "@/components/year/YearTree";
import { StartButton } from "@/components/year/StartButton";
import { AREAS, AREA_BY_ID, type AreaId } from "@/lib/year/areas";
import { landingHeadline, periodFor } from "@/lib/year/calendar";
import { cornerLine, headline } from "@/lib/year/result";
import { getPageSocialMetadata } from "@/lib/seo";

const title = "Arbor Year | Plan your year in ten minutes";
const description =
  "A free planner for the eight parts of your life. Score where you are, plant your seeds, make a vision board and set one intention each. Find out what kind of year it is.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "https://arborapps.co/year" },
  ...getPageSocialMetadata(title, description, "/year"),
};

const EXAMPLES: { lead: AreaId; corner: AreaId; scores: Partial<Record<AreaId, number>>; seeds: Partial<Record<AreaId, number>> }[] = [
  { lead: "adventure", corner: "health", scores: { health: 5, finance: 6, wellbeing: 7, adventure: 3, organisation: 6, purpose: 7, connections: 8, growth: 5 }, seeds: { adventure: 5, health: 4, connections: 3 } },
  { lead: "organisation", corner: "wellbeing", scores: { health: 6, finance: 7, wellbeing: 4, adventure: 6, organisation: 3, purpose: 8, connections: 6, growth: 6 }, seeds: { organisation: 5, wellbeing: 4, growth: 3 } },
  { lead: "purpose", corner: "finance", scores: { health: 7, finance: 4, wellbeing: 6, adventure: 5, organisation: 6, purpose: 4, connections: 7, growth: 7 }, seeds: { purpose: 5, finance: 4, growth: 3 } },
];

const STEPS = [
  { title: "See where you are", body: "Score the eight parts of your life, from health to growth. They grow into a small tree." },
  { title: "Choose where to grow", body: "Plant 12 seeds, pick the words and pictures that feel like a good year, and set one intention for each." },
  { title: "Get your year", body: "Find out what kind of year it is, share your card, and save it so your Arbor apps can help." },
];

export default async function YearLanding() {
  await connection();
  const period = periodFor(new Date());
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1">
        <section className="site-container flex min-h-[100svh] flex-col justify-center pb-16 pt-28">
          {/* The eight guides, one for each part of life. */}
          <div className="mb-8 flex" aria-hidden="true">
            {AREAS.map((a, i) => (
              <div key={a.id} className={i === 0 ? "" : "-ml-3 sm:-ml-2"} style={{ zIndex: AREAS.length - i }}>
                <GuideBust area={a.id} size={52} face={i % 3 === 0 ? "happy" : "normal"} />
              </div>
            ))}
          </div>
          <p className="story-eyebrow text-moss-deep">Arbor Year · Free</p>
          <h1 className="story-headline mt-4 max-w-3xl text-[3rem] leading-[1.02] sm:text-7xl">{landingHeadline(period)}</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-fg-2">
            A planner for the eight parts of your life that feels like a quiz. Ten minutes in, you&apos;ll know what kind of year it is, and have a plan to go with it.
          </p>
          <div className="mt-8 flex flex-col items-start gap-3">
            <StartButton cta={period.cta} />
            <p className="text-sm text-fg-2">Free · No sign-up · About 10 minutes</p>
          </div>
        </section>

        <section className="site-container pb-20" aria-labelledby="examples">
          <h2 id="examples" className="type-h2">What kind of year will it be?</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {EXAMPLES.map((ex) => (
              <li key={ex.lead} className="flex flex-col rounded-3xl border border-line bg-surface/60 p-6" style={{ borderTop: `6px solid ${AREA_BY_ID[ex.lead].colour}` }}>
                <GuideBust area={ex.lead} size={72} face="happy" />
                <p className="mt-4 text-2xl font-semibold leading-tight tracking-tight">{headline(period.subject, ex.lead)}</p>
                <p className="mt-2 text-fg-2">{cornerLine(ex.corner)}</p>
                <div className="mt-4 flex justify-center">
                  <YearTree scores={ex.scores} seeds={ex.seeds} size={180} title={`An example tree for ${AREA_BY_ID[ex.lead].guide.toLowerCase()} year`} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="site-container pb-24" aria-labelledby="how">
          <h2 id="how" className="type-h2">How it works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t border-line pt-5">
                <p className="text-sm font-medium text-fg-2">{i + 1}</p>
                <h3 className="mt-2 text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-fg-2">{s.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-2xl text-sm text-fg-2">
            Your answers stay in your browser until you choose to save. Intentions are never public, and a share card only shows what you choose. See the{" "}
            <a href="/privacy#arbor-year" className="underline underline-offset-4">privacy policy</a>.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
