import { redirect } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { UsernameStep } from "@/components/account/UsernameStep";
import { fetchUsername, fetchUsernameIdeas } from "@/lib/arbor-core";
import { getProfile } from "@/lib/profile";
import { safeRedirect } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase-server";
import { HELPER, usernameStep } from "@/lib/username";

export const metadata = {
  title: "Pick a username | Arbor",
  robots: { index: false, follow: false },
};

/**
 * The step after an account is made on the website, for when the name from the
 * sign-up form couldn't be had. It's asked once, and never
 * holds anyone up: with a username already, or when Core can't be reached,
 * they carry on to where they were going.
 */
export default async function UsernamePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; taken?: string }>;
}) {
  const { next: wantedNext, taken } = await searchParams;
  const next = safeRedirect(wantedNext);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?redirect=${encodeURIComponent(usernameStep(next))}`);

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;
  const mine = token ? await fetchUsername(token).catch(() => null) : null;
  if (!token || !mine || mine.username) redirect(next);

  const [ideas, profile] = await Promise.all([
    fetchUsernameIdeas(token).catch((): string[] => []),
    getProfile(supabase, user.id),
  ]);

  return (
    <main className="min-h-screen bg-bg text-fg">
      <Navbar />
      <section className="mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center px-4 py-28 sm:px-8">
        <div className="ui-surface w-full max-w-md p-6 sm:p-8">
          <h1 className="ui-title">Pick a username</h1>
          <p className="mt-2 text-fg-2">{taken ? "Someone took the one you picked before you confirmed your email. Choose another." : HELPER}</p>
          <UsernameStep ideas={ideas} firstName={profile.first_name ?? ""} next={next} />
        </div>
      </section>
      <Footer />
    </main>
  );
}
