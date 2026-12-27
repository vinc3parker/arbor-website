import type { createClient } from "@/lib/supabase-server";
import { saveUsername } from "@/lib/arbor-core";
import { claimWanted, WANTED } from "@/lib/username";

/** Gives a new account the username picked on the form, and says where to go next. */
export async function claimUsername(supabase: Awaited<ReturnType<typeof createClient>>, next: string): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;
  const wanted = token ? user?.user_metadata?.[WANTED] : undefined;
  const path = await claimWanted(wanted, next, (name) => saveUsername(token!, name));
  // Core holds the username from here; a copy on the account would go out of date.
  if (wanted) await supabase.auth.updateUser({ data: { [WANTED]: null } }).catch(() => null);
  return path;
}
