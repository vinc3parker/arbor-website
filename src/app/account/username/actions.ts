"use server";

import { revalidatePath } from "next/cache";
import {
  ArborCoreError,
  checkUsername,
  saveBirthday,
  saveUsername,
  setFindable,
} from "@/lib/arbor-core";
import { createClient } from "@/lib/supabase-server";
import type { NameCheck } from "@/lib/username";

/** `about` says whether Core turned the name down, or couldn't be asked. */
export type Saved = { ok: true } | { ok: false; message: string; about: "name" | "arbor" };

const SIGNED_OUT = "Your session has ended. Sign in again to carry on.";

async function accessToken(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

async function save(change: (token: string) => Promise<unknown>): Promise<Saved> {
  const token = await accessToken();
  if (!token) return { ok: false, message: SIGNED_OUT, about: "arbor" };
  try {
    await change(token);
  } catch (err) {
    const known = err instanceof ArborCoreError && err.status < 500;
    return {
      ok: false,
      message: known ? err.message : "That didn’t save. Try again in a moment.",
      about: known ? "name" : "arbor",
    };
  }
  revalidatePath("/profile");
  return { ok: true };
}

/** Whether they could have a name. Null when Core can't say: saving asks again. */
export async function checkUsernameAction(username: string): Promise<NameCheck | null> {
  const token = await accessToken();
  if (!token) return null;
  return checkUsername(token, String(username)).catch((err): NameCheck | null =>
    err instanceof ArborCoreError && err.status === 429 ? { ok: false, message: err.message } : null
  );
}

export async function saveUsernameAction(username: string): Promise<Saved> {
  return save((token) => saveUsername(token, String(username)));
}

export async function setFindableAction(on: boolean): Promise<Saved> {
  return save((token) => setFindable(token, on === true));
}

export async function saveBirthdayAction(date: string): Promise<Saved> {
  const today = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || Number.isNaN(Date.parse(date)) || date > today || date <= "1900-01-01") {
    return { ok: false, message: "Check the date.", about: "name" };
  }
  return save((token) => saveBirthday(token, date));
}
