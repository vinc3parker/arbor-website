import Image from "next/image";
import Link from "next/link";

import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { WaitlistSection } from "@/components/WaitlistSection";
import { APP_ROADMAP } from "@/content/roadmap";
import type { AppContent } from "@/content/apps";
import { appBrand, builtOnArbor } from "@/lib/brand";
import { getAppStates } from "@/lib/app-states";

export async function AppLanding({ app }: { app: AppContent }) {
  const brand = appBrand(app.name)!;
  const roadmap = APP_ROADMAP[brand.id];
  const planned = roadmap.stage === "pre-development";
  const testing = roadmap.stage === "testing";

  // The roadmap owns public stages. Remote state only supplies a download link
  // for an app that is currently testing; it cannot promote an app to release.
  const state = testing ? (await getAppStates())[brand.id] : undefined;
  const betaUrl = testing
    ? state !== undefined
      ? state.status === "beta" || state.status === "live"
        ? state.downloadUrl
        : undefined
      : app.download?.url
    : undefined;

  const colour = brand.onInk;
  // Thrive's red is a graphic accent; Paper keeps small button text legible.
  const primaryButton = brand.id === "thrive"
    ? undefined
    : { background: colour, color: brand.inkOnFill };

  return (
    <main className="theme-dark min-h-screen bg-bg text-fg">
      <Navbar tone="dark" />

      <section className="border-b border-line pt-28 pb-16 sm:pt-32 sm:pb-24">
        <div className="site-container">
          <Link
            href="/guides"
            className="ui-back mb-8"
          >
            All Arbor guides
          </Link>

          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
            <div>
              <div className="flex items-center gap-4">
                <Image
                  src={brand.icon}
                  alt=""
                  width={64}
                  height={64}
                  loading="eager"
                  className="h-14 w-14 rounded-2xl sm:h-16 sm:w-16"
                />
                <div>
                  <p className="type-label">Your {brand.title}</p>
                  <p className="mt-1 type-caption text-fg-2">{brand.domain}</p>
                </div>
              </div>

              <h1 className="type-display mt-8">{app.name}</h1>
              <p className="mt-6 max-w-xl text-2xl leading-snug sm:text-3xl">
                {app.hero}
              </p>

              <div className="mt-8 max-w-xl">
                <p className="ui-status">{roadmap.label}</p>
                <p className="mt-3 text-base leading-relaxed text-fg-2">{roadmap.note}</p>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={betaUrl || "#early-access"}
                  target={betaUrl ? "_blank" : undefined}
                  rel={betaUrl ? "noopener noreferrer" : undefined}
                  className="ui-primary px-7"
                  style={primaryButton}
                >
                  {betaUrl ? "Join the beta" : "Keep me updated"}
                  {betaUrl && <span className="ml-3" aria-hidden="true">↗</span>}
                </a>
                <a href="#overview" className="ui-secondary px-7">
                  {planned ? "Explore the idea" : "Meet your guide"}
                </a>
              </div>
              {testing && !betaUrl && (
                <p className="mt-4 type-caption text-fg-2">
                  Public beta access will be shared when it is ready.
                </p>
              )}
            </div>

            {/* The guide, on their own app's colour. */}
            <figure className="overflow-hidden rounded-3xl border border-fg/15 bg-surface">
              <div className="flex justify-center px-6 pt-10" style={{ background: brand.lead }}>
                <Image
                  src={`/images/guides/drawn/${brand.id}.webp`}
                  alt=""
                  width={480}
                  height={819}
                  loading="eager"
                  className="guide-sticker h-72 w-auto sm:h-80"
                />
              </div>
              <figcaption className="p-7 sm:p-9">
                <h2 className="text-3xl font-semibold leading-tight">
                  Meet {app.name}, your {brand.title}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-fg-2">{app.guide.blurb}</p>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section id="overview" className="site-container scroll-mt-24 py-16 sm:py-24">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <h2 className="type-h1 max-w-3xl">{app.overviewTitle}</h2>
          </div>
          <p className="type-body text-fg-2 lg:pt-2">{app.intro}</p>
        </div>

        {app.features.length > 0 && (
          <div className="mt-10 grid gap-5 md:grid-cols-2 sm:mt-14">
            {app.features.map((feature) => (
              <article key={feature.title} className="overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="p-6 sm:p-8">
                  <h3 className="text-xl font-semibold sm:text-2xl">{feature.title}</h3>
                  <p className="mt-3 text-base leading-relaxed text-fg-2">{feature.description}</p>
                </div>
                {feature.screenshot && (
                  <figure className="border-t border-line bg-bg px-6 pt-6 pb-4">
                    <Image
                      src={feature.screenshot}
                      alt={`${app.name} development preview: ${feature.title}`}
                      width={1170}
                      height={2532}
                      sizes="(max-width: 767px) 70vw, 240px"
                      className="mx-auto h-auto max-h-80 w-auto max-w-full rounded-xl object-contain"
                    />
                    <figcaption className="mt-4 text-center type-caption text-fg-2">
                      Development preview. The design is still changing.
                    </figcaption>
                  </figure>
                )}
              </article>
            ))}
          </div>
        )}

        <div className="mt-12 grid gap-10 border-t border-line pt-10 md:grid-cols-2 md:gap-16">
          <div>
            <h3 className="text-xl font-medium">{planned ? `The idea behind ${app.name}` : `Why ${app.name}?`}</h3>
            <p className="mt-4 text-base leading-relaxed text-fg-2">{app.detailedDescription}</p>
          </div>
          <div>
            <h3 className="text-xl font-medium">Who it is for</h3>
            <p className="mt-4 text-base leading-relaxed text-fg-2">{app.targetAudience}</p>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="site-container grid gap-6 py-12 md:grid-cols-[0.8fr_1.2fr] md:gap-16 sm:py-16">
          <div>
            <h2 className="type-h2">Built on Arbor</h2>
          </div>
          <div>
            <p className="type-body">{builtOnArbor(brand)}</p>
            <p className="mt-4 text-base leading-relaxed text-fg-2">
              {planned
                ? `${app.name} is planned as part of Arbor's team of guides. The wider Arbor picture will help make its guidance fit your life.`
                : `${app.name} is part of Arbor's team of guides. The wider Arbor picture helps its guidance take your life into account.`}
            </p>
            <Link href="/how-it-works" className="mt-6 inline-flex min-h-11 items-center type-label underline decoration-fg/40 underline-offset-[6px] transition hover:decoration-fg">
              How the guides work together
            </Link>
          </div>
        </div>
      </section>

      <section className="site-container py-10">
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center">
          <div>
            <p className="type-label">Data and use</p>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-fg-2">
              See the information {app.name} uses or plans to use, why it needs it,
              optional connections and the controls available to you.
            </p>
          </div>
          <Link href={`/legal/${brand.id}`} className="ui-secondary shrink-0">
            Read {app.name}&apos;s notice
          </Link>
        </div>
      </section>

      <WaitlistSection />
      <Footer />
    </main>
  );
}
