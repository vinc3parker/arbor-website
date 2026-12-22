import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { FoundingOffer } from "@/components/home/FoundingOffer";
import { PlannerBand } from "@/components/home/PlannerBand";
import { APP_ROADMAP } from "@/content/roadmap";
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

// Brand guide 8.1, word for word. Each one is a promise: check the privacy policy before changing it.
const PROMISES = [
  { name: "Never sold.", text: "Arbor never sells your data and never uses it for adverts." },
  { name: "One clear yes.", text: "You agree to sharing on its own screen when you join, never in the small print." },
  { name: "Yours to see and remove.", text: "Everything Arbor has learned, any time, in one place." },
  { name: "Only to help you.", text: "What Arbor learns is used to guide you, nothing else." },
  { name: "Locks are respected.", text: "What you keep in one app stays in that app." },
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
                      <small>{APP_ROADMAP[id].label}</small>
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
              {/* How Arbor learns, word for word (brand guide 8.2). */}
              <div className={styles.learns}>
                <p>Each Arbor app learns from what you share with it.</p>
                <p>Arbor brings that together, so every guide understands the whole of you.</p>
                <p>You can see and remove anything Arbor has learned, any time.</p>
              </div>
              <Link href="/how-it-works" className="ui-secondary">Why Arbor</Link>
            </div>
            <figure className={styles.phoneFrame}>
              <div className={styles.phone}>
                <Image src="/images/home/nura-wend-trip.webp" alt="Nura showing that a weekend Wend planned costs £140, with £120 set aside, so it is £20 over" width={760} height={1652} sizes="(min-width: 1024px) 340px, 280px" />
              </div>
              <figcaption>Nura, {APP_ROADMAP.nura.label.toLowerCase()}</figcaption>
            </figure>
          </div>
        </section>

        <section className={`site-container ${styles.promises}`} aria-labelledby="promises-heading">
          <div>
            <h2 id="promises-heading" className="type-h1">Five promises about what you share</h2>
            <Link href="/privacy" className={styles.quietLink}>Read the privacy policy</Link>
          </div>
          <dl>
            {PROMISES.map(({ name, text }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <PlannerBand year={year} />
        <FoundingOffer />
      </main>
      <Footer />
    </>
  );
}
