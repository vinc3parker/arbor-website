"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import {
  addLifeConnection,
  confirmLifeConnection,
  removeLifeConnection,
  type LifeLinkEndKind,
  type LifeLinkRelation,
} from "@/lib/arbor-core";

// The life map's changes (arbor-core docs/life-graph.md, "The life map").
// Each reports back plainly, so the page never claims a change that didn't
// happen.

export type ConnectionState = { error?: string; done?: boolean };

const RELATIONS: LifeLinkRelation[] = ["drives", "blocks", "supports", "drains", "part_of", "involves", "competes_with"];
const ADDABLE: LifeLinkEndKind[] = ["domain", "axis", "person"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE = "/profile/connections";

async function accessToken(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

async function run(fn: (token: string) => Promise<unknown>, failure: string): Promise<ConnectionState> {
  const token = await accessToken();
  if (!token) return { error: "Your session has ended. Sign in again to continue." };
  try {
    await fn(token);
  } catch {
    return { error: failure };
  }
  revalidatePath(PAGE);
  revalidatePath("/profile");
  return { done: true };
}

export async function confirmConnectionAction(_prev: ConnectionState, formData: FormData): Promise<ConnectionState> {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return { error: "That connection is no longer there." };
  return run((t) => confirmLifeConnection(t, id), "We couldn’t save that just now. Nothing has changed. Try again in a moment.");
}

export async function removeConnectionAction(_prev: ConnectionState, formData: FormData): Promise<ConnectionState> {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return { error: "That connection is no longer there." };
  return run((t) => removeLifeConnection(t, id), "We couldn’t remove that just now. Nothing has changed. Try again in a moment.");
}

/** A picked end arrives as "kind|ref", e.g. "person|sam". */
function parseEnd(value: FormDataEntryValue | null): { kind: LifeLinkEndKind; ref: string } | null {
  const [kind, ...rest] = String(value ?? "").split("|");
  const ref = rest.join("|");
  if (!ADDABLE.includes(kind as LifeLinkEndKind) || !ref) return null;
  return { kind: kind as LifeLinkEndKind, ref };
}

export async function addConnectionAction(_prev: ConnectionState, formData: FormData): Promise<ConnectionState> {
  const from = parseEnd(formData.get("from"));
  const to = parseEnd(formData.get("to"));
  const relation = String(formData.get("relation") ?? "") as LifeLinkRelation;
  if (!from || !to || !RELATIONS.includes(relation)) {
    return { error: "Pick two things and how they connect." };
  }
  if (from.kind === to.kind && from.ref === to.ref) {
    return { error: "Pick two different things." };
  }
  const summary = String(formData.get("summary") ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
  return run(
    (t) => addLifeConnection(t, { from, relation, to, ...(summary ? { summary } : {}) }),
    "We couldn’t add that just now. Nothing has changed. Try again in a moment."
  );
}
