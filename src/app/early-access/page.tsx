import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PageIntro } from "@/components/PageIntro";
import { WaitlistSection } from "@/components/WaitlistSection";
import { daysInWords } from "@/content/roadmap";
import { APP_BRANDS } from "@/lib/brand";
import { getPageSocialMetadata } from "@/lib/seo";

const title = "Arbor app early access | Join the waitlist";
const description = "Join the Arbor waitlist for updates and invitations as personal guide apps become ready for testing and early access.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://arborapps.co/early-access" },
  ...getPageSocialMetadata(title, description, "/early-access"),
};

export default function EarlyAccessPage() {
  return <main className="min-h-screen bg-bg text-fg"><Navbar /><PageIntro title="Be part of the beginning"><p>{daysInWords((id) => APP_BRANDS[id].name)} The rest open in stages as we build and refine them. <Link href="/progress" className="underline underline-offset-4">See where things stand.</Link></p></PageIntro><WaitlistSection showSocialLinks /><Footer /></main>;
}
