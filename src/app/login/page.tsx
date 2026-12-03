import Link from "next/link";
import { redirect } from "next/navigation";
import { safeRedirect } from "@/lib/safe-redirect";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { createClient } from "@/lib/supabase-server";
import { LoginForm } from "./LoginForm";

export const metadata = {
  title: "Sign in — Arbor",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; mode?: string }>;
}) {
  const { redirect: redirectParam, mode } = await searchParams;

  // Only allow internal redirect targets.
  const redirectTo =
    safeRedirect(redirectParam);

  // If already signed in, skip the login screen.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    redirect(redirectTo);
  }

  return (
    <main className="min-h-screen bg-bg text-fg">
      <Navbar />

      <section className="mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center px-4 py-28 sm:px-8">
        <LoginForm
          redirectTo={redirectTo}
          initialMode={mode === "signup" ? "signup" : "login"}
        />

        <p className="mt-6 text-center text-sm text-fg-3">
          <Link href="/" className="transition hover:text-fg">
            ← Back to home
          </Link>
        </p>
      </section>

      <Footer />
    </main>
  );
}
