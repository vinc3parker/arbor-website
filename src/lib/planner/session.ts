import { createClient } from "@/lib/supabase-server";

/** Whoever is logged in on the website. The token stays on the server. */
export async function plannerSession(): Promise<{ token: string; who: string; email: string | null } | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: { session } } = await supabase.auth.getSession();
  return session ? { token: session.access_token, who: user.id, email: user.email ?? null } : null;
}
