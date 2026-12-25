import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ForestWalk, type WalkChapter } from "@/components/home/ForestWalk";
import { GuideStories } from "@/components/home/GuideStories";
import { LifeOrbit } from "@/components/marketing/LifeOrbit";
import styles from "@/components/marketing/StoryPages.module.css";
import { getPageSocialMetadata } from "@/lib/seo";

const title = "How Arbor works | Personal self-help guidance";
const description = "Learn how Arbor’s personal guide apps are designed to understand your goals, tailor guidance to you and connect the different parts of life.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://arborapps.co/how-it-works" },
  ...getPageSocialMetadata(title, description, "/how-it-works"),
};

// The walk down the woodland path, one idea per stop. It opens the page; the rest of the story follows it.
const walk: WalkChapter[] = [
  { label: "Why Arbor", title: "Big plans, and a guide for each", body: "Get stronger. Do work you care about. Book the trip. Make time for your people. Wanting more shouldn’t mean juggling it all alone." },
  { label: "For the long run", title: "Guides that grow with you", body: "New goal. New role. New city. Arbor is here for the long run." },
  { label: "Made for you", title: "Advice made for you", body: "Guides that learn what drives you, and shape every step around it." },
  { label: "All connected", title: "Every part of life, connected", body: "Training, work, money, travel. Your guides see how it all fits." },
  { label: "Your direction", title: "You set the direction", body: "You decide what matters. Your guides help you get there." },
  { label: "Find your guide", title: "Find the guide to start with", body: "Here’s how Arbor fits around the life you’re building." },
];

export default function HowItWorksPage() {
  return (
    <main id="main-content" className="min-h-screen bg-bg text-fg">
      <Navbar tone="dark" overlay />
      <ForestWalk
        label="Why Arbor, a walk through the woods"
        chapters={walk}
        finale={{ primary: { href: "/guides", label: "Find your guide" }, secondary: { href: "#personal", label: "Read on" } }}
      />

      <section id="personal" className={`site-container ${styles.statement} ${styles.statementOrbit}`} aria-labelledby="personal-heading">
        <div>
          <h2 id="personal-heading" className={styles.sectionTitle}>You don&apos;t need someone else&apos;s perfect routine</h2>
          <div className={styles.body}>
            <p>You need support that understands your ambitions, your habits and the week you&apos;re having, so the plan works without rearranging your life around it.</p>
            <p>Arbor is a family of eight personal guide apps. Each has a specialist AI guide for one part of life. We&apos;re building the connections between them so a training goal, a busy week and a weekend away can be considered together.</p>
            <p>You choose what a good life looks like. The guides are there to help you work towards it.</p>
          </div>
        </div>
        <LifeOrbit />
      </section>

      <GuideStories />

      <section className={`site-container ${styles.steps}`} aria-labelledby="long-run-heading">
        <h2 id="long-run-heading" className={styles.sectionTitle}>Start with what matters now</h2>
        <div className={styles.stepsGrid}>
          <article className={styles.step}><h3>One goal is enough to begin</h3><p>Your training. Your headspace. Getting on top of your week. Choose the guide for the part of life you want to work on first.</p></article>
          <article className={styles.step}><h3>Your guides get to know you</h3><p>Your guides are designed to learn from what you share: what drives you, what gets in the way and what has or hasn&apos;t worked for you.</p></article>
          <article className={styles.step}><h3>They stay as life changes</h3><p>A new role. A different city. A bigger ambition. Arbor&apos;s aim is a connected understanding that grows with you.</p></article>
        </div>
        <div className={styles.actions}><Link href="/privacy" className={styles.textLink}>Read about your data</Link></div>
      </section>

      <section className={styles.closing} aria-labelledby="why-closing-heading"><div className={`site-container ${styles.closingInner}`}>
        <div><h2 id="why-closing-heading" className={styles.sectionTitle}>Your next chapter doesn&apos;t have to be a solo project</h2><p>Arbor is taking shape, with the first apps in testing. Explore the guides, see where we are, and find your place in what comes next.</p></div>
        <Link href="/early-access" className="ui-primary">Join the waitlist</Link>
      </div></section>
      <Footer />
    </main>
  );
}
