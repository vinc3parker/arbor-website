import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PlannerBand } from "@/components/home/PlannerBand";
import { APP_ROADMAP } from "@/content/roadmap";
import { APP_BRANDS, APP_ORDER } from "@/lib/brand";
import { bookYear } from "@/lib/planner/book";
import { getPageSocialMetadata } from "@/lib/seo";
import styles from "@/components/home/HomeLanding.module.css";

const title = "Personal self-help apps for a connected life — Arbor";
const description =
  "Meet eight personal guide apps for your health, mind, money, time and more, built to work together. Start with one guide, or plan your year with Arbor Planner.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "https://arborapps.co/" },
  ...getPageSocialMetadata(title, description, "/"),
};

// Rebuilt every hour, so the Planner's countdown and year stay right without loading anything in the browser.
export const revalidate = 3600;

// Real screens from the apps in testing, each on its own soft colour.
const SCREENS = [
  { app: "Aevo", caption: "Training built around you.", src: "/images/home/aevo-body.webp", width: 760, height: 1218, position: "center bottom", tint: "#e9f2c4", alt: "Aevo showing your current focus, programme and body scores for strength, speed and endurance" },
  { app: "Thrive", caption: "Your day, kept realistic.", src: "/images/home/thrive-today.webp", width: 760, height: 1652, position: "center top", tint: "#f3d9dc", alt: "Thrive suggesting the next useful step for today and the one thing to get done" },
  { app: "Nura, with Wend", caption: "Guides that work together.", src: "/images/home/nura-wend-trip.webp", width: 760, height: 1652, position: "center top", tint: "#fbe0dc", alt: "Nura showing that a weekend Wend planned is £20 over what was set aside for it" },
  { app: "Salus", caption: "Notice your patterns.", src: "/images/home/salus-emotions.webp", width: 760, height: 1652, position: "center top", tint: "#d7f1ed", alt: "Salus showing your top themes from the last month and your recent emotions" },
];

function HeroImage() {
  const common = { alt: "", sizes: "100vw", fetchPriority: "high" as const, loading: "eager" as const };
  const { props: { srcSet: wide } } = getImageProps({ ...common, src: "/images/woodland/golden-sanctuary-fallback.webp", width: 1440, height: 810 });
  const { props: { srcSet: narrow, ...rest } } = getImageProps({ ...common, src: "/images/woodland/golden-sanctuary-fallback-mobile.webp", width: 960, height: 540 });
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={wide} />
      <source srcSet={narrow} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- the alt (empty: the woodland is decoration) comes from getImageProps */}
      <img {...rest} className={styles.heroImage} />
    </picture>
  );
}

export default function Home() {
  const now = new Date();
  const year = bookYear(now);

  return (
    <>
      <Navbar tone="dark" overlay />
      <main id="main-content" className={styles.page}>
        <header className={styles.hero} data-nav-overlay="on">
          <HeroImage />
          <div className={styles.heroShade} aria-hidden />
          <div className={`site-container ${styles.heroInner}`}>
            <Link href="/year" className={styles.pill}>
              <span>Plan your {year}<span className={styles.pillMore}> with Arbor Planner</span></span>
              <span className={styles.pillAction}>Try it</span>
            </Link>
            <h1 className={styles.heroTitle}>Eight guides.<br /> One connected life.</h1>
            <p className={styles.heroLede}>Personal guide apps for your health, mind, money, time and more.</p>
            <div className={styles.heroActions}>
              <Link href="/guides" className={styles.paperButton}>Find your guide</Link>
              <Link href="/early-access" className={styles.quietLink}>Join early access <span aria-hidden>→</span></Link>
            </div>
          </div>
        </header>

        <section className={`site-container ${styles.guides}`} aria-labelledby="guides-heading">
          <div className={styles.sectionTop}>
            <h2 id="guides-heading" className={styles.sectionTitle}>One for each<br /> part of life.</h2>
            <Link href="/guides" className={styles.underline}>See all<span className={styles.wideOnly}> eight</span> <span aria-hidden>→</span></Link>
          </div>
          <div className={styles.guideRow}>
            <span className={styles.thread} aria-hidden />
            <ul className={styles.guideList}>
              {APP_ORDER.map((id) => {
                const app = APP_BRANDS[id];
                const testing = APP_ROADMAP[id].stage === "testing";
                return (
                  <li key={id}>
                    <Link href={`/${id}`} className={styles.guide}>
                      <Image src={app.icon} alt="" width={112} height={112} className={styles.guideIcon} unoptimized={id === "nura" || id === "wend"} />
                      <span className={styles.guideName}>{app.name}</span>
                      <span className={styles.guideDomain}>{app.domain}</span>
                      <span className={styles.status} data-testing={testing || undefined}><i aria-hidden />{testing ? "In testing" : "Coming"}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className={styles.screens} aria-labelledby="screens-heading">
          <div className="site-container">
            <h2 id="screens-heading" className={`${styles.sectionTitle} ${styles.centred}`}>Help that fits<br /> your real week.</h2>
          </div>
          <div className={styles.screenRail}>
            {SCREENS.map((screen) => (
              <figure key={screen.src} className={styles.screen}>
                <div className={styles.screenPanel} style={{ background: screen.tint }}>
                  <div className={styles.phone}>
                    <Image src={screen.src} alt={screen.alt} width={screen.width} height={screen.height} sizes="(min-width: 1024px) 250px, 220px" className={styles.phoneScreen} style={{ objectPosition: screen.position }} />
                  </div>
                </div>
                <figcaption className={styles.screenCaption}>
                  <span>{screen.app}</span>
                  <strong>{screen.caption}</strong>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <PlannerBand now={now} />

        <section className={styles.closing} aria-labelledby="closing-heading">
          <div className={styles.closingShade} aria-hidden />
          <div className={`site-container ${styles.closingInner}`}>
            <h2 id="closing-heading" className={styles.closingTitle}>Start with<br className={styles.narrowOnly} /> one guide.</h2>
            <div className={styles.closingActions}>
              <Link href="/guides" className={styles.paperButton}>Find your guide</Link>
              <Link href="/early-access" className={styles.outlineButton}>Join early access</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
