import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { GuideGrowthMap } from "@/components/guides/GuideGrowthMap";
import { APP_ROADMAP, ROADMAP_CHECKED, comingOut, plannedFor, type DevelopmentStage } from "@/content/roadmap";
import { APP_BRANDS, APP_ORDER } from "@/lib/brand";
import styles from "@/components/marketing/StoryPages.module.css";
import { getPageSocialMetadata } from "@/lib/seo";

const title = "When each Arbor app is out | Release dates and progress";
const description = "The dates planned for the first Arbor apps, which are in testing and which are still being built.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://arborapps.co/progress" },
  ...getPageSocialMetadata(title, description, "/progress"),
};

const stageNotes: { stage: DevelopmentStage; label: string; title: string; body: string }[] = [
  { stage: "testing", label: "In testing", title: "People are trying it.", body: "The first experiences are being tried and refined before a wider release. That doesn’t mean anyone can download them yet. Each app’s page says when, and has the link if there is one." },
  { stage: "approaching-testing", label: "Approaching testing", title: "Getting ready for the first testers.", body: "The app is in development and progressing towards testing. Access is not open yet, and there’s no release date at this stage." },
  { stage: "development", label: "In development", title: "Turning the idea into something useful.", body: "The app and its personal guide are being built. This is active development, not an open beta or a promise of a launch date." },
  { stage: "pre-development", label: "Pre-development", title: "Shaping what comes next.", body: "We’re defining the direction of these guides. Product development has not started, so there is no release date or testing access yet." },
];
const inWords = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"][n];
const appsAt = (stage: DevelopmentStage) => APP_ORDER.filter(id => APP_ROADMAP[id].stage === stage);
// "three apps are in testing, two are getting ready for it and three are being built", leaving out empty stages.
const summary = new Intl.ListFormat("en-GB").format(
  ([
    ["testing", "in testing"],
    ["approaching-testing", "getting ready for testing"],
    ["development", "being built"],
    ["pre-development", "still being planned"],
  ] as const)
    .map(([stage, words]) => ({ n: appsAt(stage).length, words }))
    .filter(({ n }) => n > 0)
    .map(({ n, words }, index) => `${inWords(n)}${index === 0 ? (n === 1 ? " app" : " apps") : ""} ${n === 1 ? "is" : "are"} ${words}`),
);

export default function ProgressPage() {
  const dated = comingOut();
  const undated = APP_ORDER.filter(id => !dated.includes(id)).map(id => APP_BRANDS[id].name);
  return (
    <main className="min-h-screen bg-bg text-fg">
      <Navbar />
      <header className={styles.progressHero}><div className="site-container">

        <div className={styles.progressLead}>
          <h1 className={styles.title}>Where each app is now</h1>
          <p className={styles.intro}>As of {ROADMAP_CHECKED}, {summary}.</p>
        </div>
      </div></header>
      {dated.length > 0 && <section className={`site-container ${styles.dates}`} aria-labelledby="dates-heading">
        <div>
          <h2 id="dates-heading" className={styles.sectionTitle}>What’s out first</h2>
          <p className={styles.body}>These are the days we’re working to for the App Store. Both the testing and Apple’s review can move them, and if they do, this page changes.</p>
        </div>
        <ol>
          {dated.map(id => <li key={id}><Link href={`/${id}`}>
            <Image src={APP_BRANDS[id].icon} alt="" width={56} height={56} />
            <span><strong>{APP_BRANDS[id].name}</strong>Your {APP_BRANDS[id].title}</span>
            <time dateTime={APP_ROADMAP[id].release}>{plannedFor(id)}</time>
          </Link></li>)}
          <li>{new Intl.ListFormat("en-GB").format(undated)} {undated.length === 1 ? "doesn’t" : "don’t"} have a date yet.</li>
        </ol>
      </section>}
      <GuideGrowthMap />
      <section className={`site-container ${styles.progressDetails}`} aria-labelledby="stages-heading">
        <div><h2 id="stages-heading" className={styles.sectionTitle}>What “in testing” means</h2><p className={styles.body}>A useful guide has to earn its place in your day. These stages show where the work is. An app gets a date when we’re close enough to mean it.</p></div>
        <div className={styles.detailsList}>
          {stageNotes.filter(({ stage }) => appsAt(stage).length > 0).map(({ stage, label, title, body }, index) => <details key={stage} open={index === 0}>
            <summary>{label}</summary>
            <p><strong className="font-medium text-fg">{title}</strong><br />{body}<br /><span className="mt-3 inline-block">{appsAt(stage).map((id, appIndex) => <span key={id}>{appIndex > 0 && ", "}<Link href={`/${id}`} className="underline underline-offset-4">{APP_BRANDS[id].name}</Link></span>)}</span></p>
          </details>)}
        </div>
      </section>

      <section className={styles.closing} aria-labelledby="progress-closing-heading"><div className={`site-container ${styles.closingInner}`}>
        <div><h2 id="progress-closing-heading" className={styles.sectionTitle}>Help shape something you&apos;ll use</h2><p>Training before work. A week that keeps changing. Plans you want to make happen. Arbor is for weeks like that. Join the waitlist to hear when new app access opens.</p></div>
        <Link href="/early-access" className="ui-primary">Join the waitlist</Link>
      </div></section>

      <section className={`site-container ${styles.future}`} aria-labelledby="grove-future-heading">
        <div><h2 id="grove-future-heading">Arbor Grove is in development too</h2></div>
        <div><p className={styles.body}>Grove is a web workspace for your guides. The guide apps come first, and we&apos;re building Grove alongside them. Access is not open yet and there&apos;s no release date.</p><Link href="/grove" className={styles.textLink}>See what we&apos;re building</Link></div>
      </section>
      <Footer />
    </main>
  );
}
