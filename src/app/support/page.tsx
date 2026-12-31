import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PageIntro } from "@/components/PageIntro";
import { SUPPORT_EMAIL, supportMailto } from "@/content/support";
import { STORES } from "@/lib/subscription";
import { getPageSocialMetadata } from "@/lib/seo";

// The support link every Arbor app gives the App Store, starting with Aevo.
// Apple needs it to open without signing in and to show a way to reach Arbor.

const title = "Help with Arbor | Get in touch";
const description = "How to reach Arbor about any of its apps or your account, and how to cancel a membership or delete your account.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://arborapps.co/support" },
  ...getPageSocialMetadata(title, description, "/support"),
};

const link = "font-medium text-fg underline underline-offset-4";
// Links that stand alone get a full-size tap target.
const action = `inline-flex min-h-11 items-center ${link}`;

const include: { label: string; text: string }[] = [
  { label: "The app", text: "Which one, such as Aevo, or this website." },
  { label: "Your phone", text: "The model, such as iPhone 15, and its iOS version if you know it." },
  { label: "What happened", text: "What you were doing, and what you saw. A screenshot helps." },
  { label: "Your account", text: "The email you sign in with, if it’s about your account or membership. Never your password or card number." },
];

const yourself: { heading: string; body: ReactNode; actions: ReactNode }[] = [
  {
    heading: "Cancel a membership",
    body: (
      <>
        <p>Cancel where you joined. If that was on this website, it’s in your Arbor account.</p>
        <p>If it was in an app from the App Store, Apple takes the payment, so cancel with Apple. {STORES.app_store.onDevice}</p>
      </>
    ),
    actions: (
      <>
        <Link href="/account#subscription" className={action}>Your membership</Link>
        <a href={STORES.app_store.manageUrl} className={action}>Apple subscriptions</a>
        <Link href="/terms#cancelling" className={action}>How refunds work</Link>
      </>
    ),
  },
  {
    heading: "Delete your account",
    body: (
      <>
        <p>This removes your account and everything stored with it, from every Arbor app. It can’t be undone.</p>
        <p>If you pay through Apple, cancel there first. Deleting your account doesn’t stop those payments.</p>
      </>
    ),
    actions: <Link href="/account/delete" className={action}>Delete your account</Link>,
  },
  {
    heading: "Privacy and terms",
    body: <p>What Arbor does with what you share, and what you agree to.</p>,
    actions: (
      <>
        <Link href="/privacy" className={action}>Privacy</Link>
        <Link href="/terms" className={action}>Terms</Link>
        <Link href="/legal" className={action}>Notices for each app</Link>
      </>
    ),
  },
  {
    heading: "Find out when an app is coming",
    body: <p>Which apps have a date, and how far along the others are.</p>,
    actions: <Link href="/progress" className={action}>Where each app is now</Link>,
  },
];

export default function SupportPage() {
  return (
    <main className="min-h-screen bg-bg text-fg">
      <Navbar />
      <PageIntro title="Tell us what’s wrong">
        <p>Email us about any Arbor app, your account or your membership.</p>
        <p className="mt-6">
          <a href={supportMailto()} className="inline-flex min-h-11 items-center break-all text-[1.375rem] font-semibold underline underline-offset-4 focus-visible:outline-ink sm:text-3xl">
            {SUPPORT_EMAIL}
          </a>
        </p>
      </PageIntro>

      <div className="site-container py-16 sm:py-20">
        <section className="grid gap-8 lg:grid-cols-[1fr_2fr]" aria-labelledby="include-heading">
          <h2 id="include-heading" className="type-h2">What to put in it</h2>
          <div>
            <dl>
              {include.map(({ label, text }) => (
                <div key={label} className="border-t border-line py-4 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-6">
                  <dt className="font-medium">{label}</dt>
                  <dd className="mt-1 text-fg-2 sm:mt-0">{text}</dd>
                </div>
              ))}
            </dl>
            <p className="border-t border-line pt-4 text-fg-2">
              This inbox isn’t for emergencies. If you’re in danger, call <a href="tel:999" className={link}>999</a>. If
              you’re struggling, Samaritans are there any time on <a href="tel:116123" className={`${link} whitespace-nowrap`}>116 123</a>, free.
            </p>
          </div>
        </section>

        <section className="mt-16 grid gap-8 sm:mt-20 lg:grid-cols-[1fr_2fr]" aria-labelledby="yourself-heading">
          <h2 id="yourself-heading" className="type-h2">What you can do yourself</h2>
          <div>
            {yourself.map(({ heading, body, actions }) => (
              <div key={heading} className="border-t border-line py-6">
                <h3 className="text-[1.375rem] font-semibold">{heading}</h3>
                <div className="mt-2 max-w-2xl space-y-2 text-fg-2">{body}</div>
                <div className="mt-2 flex flex-wrap gap-x-6">{actions}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Footer />
    </main>
  );
}
