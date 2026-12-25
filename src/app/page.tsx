import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { FoundingOffer } from "@/components/home/FoundingOffer";
import { PlannerBand } from "@/components/home/PlannerBand";
import { Remembers } from "@/components/home/Remembers";
import { APP_BRANDS, APP_ORDER, type AppId } from "@/lib/brand";
import { bookYear } from "@/lib/planner/book";
import { getPageSocialMetadata } from "@/lib/seo";
import styles from "@/components/home/HomeLanding.module.css";

const title = "Arbor | A guide for your whole life";
const description =
  "Eight guides, one for every part of your life, that learn from each other. Start with one guide, or plan your year with Arbor Planner.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "https://arborapps.co/" },
  ...getPageSocialMetadata(title, description, "/"),
};

// Rebuilt every hour, so the Planner's year stays right without loading anything in the browser.
export const revalidate = 3600;

// What the two guides did in the screen beside them. It describes that screen, so change them together.
const TRIP: { id: AppId; text: string }[] = [
  { id: "wend", text: "Wend planned a weekend in Brighton for £140." },
  { id: "nura", text: "Nura saw it was £20 more than you’d set aside, and asked what you’d like to do." },
];

export default function Home() {
  const year = bookYear(new Date());

  return (
    <>
      <Navbar />
      <main id="main-content" className={styles.page}>
        <header className={styles.hero}>
          <div className={styles.band} aria-hidden />
          <div className={`site-container ${styles.heroInner}`}>
            <h1 className={styles.heroTitle}>Live more of the life you choose.</h1>
            <p className={styles.heroLede}>Eight guides, one for every part of your life, that learn from each other.</p>
            <div className={styles.heroActions}>
              <Link href="/guides" className="ui-primary">Find your guide</Link>
              <Link href="/year" className={styles.quietLink}>Plan your {year}</Link>
            </div>
          </div>
          <div className={`site-container ${styles.cast}`} role="img" aria-label={`The eight Arbor guides standing together: ${APP_ORDER.map((id) => APP_BRANDS[id].name).join(", ")}`}>
            {APP_ORDER.map((id) => (
              <Image key={id} src={`/images/guides/drawn/${id}.webp`} alt="" width={480} height={819} sizes="(min-width: 768px) 13vw, 30vw" loading="eager" />
            ))}
          </div>
        </header>

        <section className={`site-container ${styles.guides}`} aria-labelledby="guides-heading">
          <div className={styles.sectionTop}>
            <h2 id="guides-heading" className="type-h1">Start with one guide</h2>
            <p>Each app has its own guide: a coach, a mentor, a money manager and more. They share one understanding of you, so every suggestion fits your whole life.</p>
          </div>
          <ul className={styles.guideList}>
            {APP_ORDER.map((id) => {
              const app = APP_BRANDS[id];
              return (
                <li key={id}>
                  <Link href={`/${id}`} className={styles.guide}>
                    <Image src={app.icon} alt="" width={112} height={112} unoptimized={id === "nura" || id === "wend"} />
                    <span className={styles.guideWords}>
                      <strong>{app.name}, your {app.title}</strong>
                      <span>{app.line}</span>
                    </span>
                    <span className={styles.chevron} aria-hidden>›</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={`theme-dark ${styles.together}`} aria-labelledby="together-heading">
          <div className={`site-container ${styles.togetherInner}`}>
            <div>
              <h2 id="together-heading" className="type-h1">One guide plans the trip, another checks the money</h2>
              <ul className={styles.talk}>
                {TRIP.map(({ id, text }) => (
                  <li key={id}>
                    <Image src={`/images/guides/drawn/${id}-bust.webp`} alt="" width={256} height={256} />
                    <p>{text}</p>
                  </li>
                ))}
              </ul>
              {/* What the trip shows, in our own words. The exact wording (brand guide 8.2) is for consent and the account page. */}
              <div className={styles.learns}>
                <p>You don’t have to tell every guide your whole story.</p>
                <p>What you share with one can help the others, so a weekend away and the money for it get thought about together.</p>
              </div>
              <Link href="/how-it-works" className="ui-secondary">Why Arbor</Link>
            </div>
            <div className={styles.phoneFrame}>
              <div className={styles.phone}>
                <Image src="/images/home/nura-wend-trip.webp" alt="Nura showing that a weekend Wend planned costs £140, with £120 set aside, so it is £20 over" width={760} height={1652} sizes="(min-width: 1024px) 340px, 280px" />
              </div>
            </div>
          </div>
        </section>

        <section className={`site-container ${styles.remembers}`} aria-labelledby="remembers-heading">
          <div className={styles.sectionTop}>
            <h2 id="remembers-heading" className="type-h1">You decide what Arbor remembers</h2>
            <p>Your guides pick things up as you talk to them. Remove one here and see: it goes for every guide, straight away.</p>
          </div>
          <Remembers />
          {/* The brand guide's promises (8.1) in plain words. Check the privacy policy before changing them. */}
          <div className={styles.word}>
            <p>Arbor asks before your guides share anything. It uses what you tell it to guide you, never for adverts, and never sells it.</p>
            <Link href="/privacy" className={styles.quietLink}>Read the privacy policy</Link>
          </div>
        </section>

        <PlannerBand year={year} />
        <FoundingOffer />
      </main>
      <Footer />
    </>
  );
}
