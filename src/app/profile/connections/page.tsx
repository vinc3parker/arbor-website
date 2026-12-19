import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { createClient } from "@/lib/supabase-server";
import { fetchLifeMap, type LifeMap, type LifeMapLink } from "@/lib/arbor-core";
import { ConnectionCard } from "@/components/life-map/ConnectionCard";
import { AddConnectionForm } from "@/components/life-map/AddConnectionForm";
import { AREA_ORDER, areaOf, areaTitle } from "@/components/life-map/lifeMapText";

export const metadata = {
  title: "How things connect — Arbor",
  robots: { index: false, follow: false },
};

/**
 * The life map (arbor-core docs/life-graph.md): every connection Arbor has
 * noticed between parts of your life, grouped by life area. Keep what's
 * right, remove what isn't, add what's missing.
 */
export default async function ConnectionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/profile/connections");

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;
  const map: LifeMap | null = token ? await fetchLifeMap(token).catch(() => null) : null;

  return (
    <main className="min-h-screen bg-bg text-fg">
      <Navbar />

      <div className="site-container max-w-3xl pt-32 pb-24 sm:pt-36">
        <Link
          href="/profile#what-arbor-knows"
          className="inline-flex min-h-11 items-center rounded-xl px-2 -ml-2 type-label text-fg-2 transition hover:bg-surface hover:text-fg"
        >
          ← Your account
        </Link>

        <header className="mt-6">
          <p className="ui-kicker">What Arbor knows</p>
          <h1 className="type-h1">How things connect</h1>
          <div className="mt-4 max-w-2xl space-y-2 type-body text-fg-2">
            <p>As you use the apps, Arbor notices how parts of your life affect each other.</p>
            <p>Guides use these to understand why things are the way they are, not just how they are.</p>
            <p className="text-fg">Keep what&apos;s right, remove what isn&apos;t. Guesses fade unless you keep them.</p>
          </div>
        </header>

        {!map ? (
          <p role="status" className="mt-10 rounded-2xl border border-line bg-surface p-5 text-fg-2">
            We couldn&apos;t load this just now. Nothing is lost. Try again in a moment.
          </p>
        ) : (
          <>
            <Connections links={map.links} />
            <div className="mt-12">
              <AddConnectionForm choices={map.choices} relations={map.relations} />
            </div>
          </>
        )}
      </div>

      <Footer />
    </main>
  );
}

function Connections({ links }: { links: LifeMapLink[] }) {
  if (!links.length) {
    return (
      <p className="mt-10 rounded-2xl border border-line bg-surface p-5 text-fg-2">
        Nothing yet. When you tell a guide how one part of your life affects another,
        it will appear here for you to check.
      </p>
    );
  }

  const groups = new Map<string, LifeMapLink[]>();
  for (const link of links) {
    const area = areaOf(link);
    groups.set(area, [...(groups.get(area) ?? []), link]);
  }
  const areas = [...groups.keys()].sort((a, b) => {
    const ia = AREA_ORDER.indexOf(a);
    const ib = AREA_ORDER.indexOf(b);
    return (ia < 0 ? AREA_ORDER.length : ia) - (ib < 0 ? AREA_ORDER.length : ib);
  });

  return (
    <div className="mt-10 space-y-10">
      {areas.map((area) => (
        <section key={area} aria-labelledby={`area-${area}`}>
          <h2 id={`area-${area}`} className="mb-4 type-label text-fg-2">
            {areaTitle(area)}
          </h2>
          <ul className="space-y-3">
            {groups.get(area)!.map((link) => (
              <ConnectionCard key={link.id} link={link} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
