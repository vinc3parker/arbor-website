"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { parseArborProfileForm } from "@/lib/arbor-profile-fields";
import {
  clearPendingSignupProfile,
  savePendingSignupProfile,
} from "@/lib/pending-signup-profile";
import { upsertProfile } from "@/lib/profile";
import { safeRedirect } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase-server";
import { checkOpenUsername } from "@/lib/arbor-core";
import { claimUsername } from "@/lib/claim-username";
import { typedName, WANTED, type NameCheck } from "@/lib/username";

export type AuthState = {
  error?: string;
  message?: string;
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The one action the form calls. The form says which it is, so switching between the two can't send it to the wrong one. */
export async function enter(prevState: AuthState, formData: FormData): Promise<AuthState> {
  return formData.get("mode") === "signup" ? signup(prevState, formData) : login(prevState, formData);
}

async function login(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const redirectTo = safeRedirect(formData.get("redirect"));

  if (!emailRegex.test(email)) {
    return { error: "Please enter a valid email address." };
  }
  if (!password) {
    return { error: "Please enter your password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  redirect(redirectTo);
}

/** Whether a name could be had, before there's an account. Null when Core can't say: it's checked again when it's saved. */
export async function checkSignupUsername(username: string): Promise<NameCheck | null> {
  return checkOpenUsername(typedName(String(username))).catch(() => null);
}

async function signup(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");
  // Where to land once the account exists (e.g. back to start a trial).
  const redirectTo = safeRedirect(formData.get("redirect"));
  const parsed = parseArborProfileForm(formData);

  if (!emailRegex.test(email)) {
    return { error: "Please enter a valid email address." };
  }
  if (parsed.error !== null) {
    return { error: parsed.error };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (password !== confirmPassword) {
    return { error: "Passwords don't match." };
  }
  const username = typedName(String(formData.get("username") ?? ""));
  if (!username) {
    return { error: "Pick a username." };
  }
  const name = await checkSignupUsername(username);
  if (name && !name.ok) {
    return { error: `@${username}: ${name.message}` };
  }

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo:
        redirectTo === "/profile"
          ? `${origin}/auth/confirm`
          : `${origin}/auth/confirm?next=${encodeURIComponent(redirectTo)}`,
      data: { arbor_profile: parsed.profile, [WANTED]: username },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // If email confirmation is enabled, no session is returned yet.
  if (!data.session) {
    await savePendingSignupProfile({ email, profile: parsed.profile });
    redirect("/auth/confirmation");
  }

  if (!data.user) {
    return { error: "Your account was created, but we couldn't load your details. Try signing in again in a moment." };
  }

  const { error: profileError } = await upsertProfile(
    supabase,
    data.user.id,
    data.user.email,
    parsed.profile
  );
  if (profileError) {
    return {
      error:
        "Your account was created, but we couldn't save your details. Nothing is lost. Add them from your account page.",
    };
  }

  await clearPendingSignupProfile();

  redirect(await claimUsername(supabase, redirectTo));
}
