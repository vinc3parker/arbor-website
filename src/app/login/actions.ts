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
import { usernameStep } from "@/lib/username";

export type AuthState = {
  error?: string;
  message?: string;
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function login(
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

export async function signup(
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
      data: { arbor_profile: parsed.profile },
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

  redirect(usernameStep(redirectTo));
}
