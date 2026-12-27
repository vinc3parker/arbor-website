// The website's half of the handoff to Arbor Grove, which is served under
// /grove as its own Next.js app (a "zone"). The website signs people in; for
// those allowed into Grove it passes the request on with a short-lived,
// signed note of who they are, which Grove checks.
//
// A copy of signIdentity from Grove's lib/zone.ts (ArborApps/arbor-grove);
// keep the two in step. Web Crypto only, so it runs in the proxy.

export const IDENTITY_HEADER = "x-grove-identity";
export const SIGNATURE_HEADER = "x-grove-signature";
const NOTE_SECONDS = 60;

const enc = new TextEncoder();

function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** A note saying who this is, and its signature. */
export async function signIdentity(
  // `only: "clubs"`: let in to help run a club, and nothing else in Grove.
  user: { id: string; email: string; only?: "clubs" },
  secret: string,
  now = Date.now(),
): Promise<{ identity: string; signature: string }> {
  const note = { id: user.id, email: user.email, exp: Math.floor(now / 1000) + NOTE_SECONDS, ...(user.only ? { only: user.only } : {}) };
  const identity = base64url(enc.encode(JSON.stringify(note)));
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(identity))));
  return { identity, signature };
}

/** Grove's settings, or null when Grove isn't connected (the /grove concept page shows instead). */
export function groveSettings(): { url: string; secret: string; allowed: string[] } | null {
  const url = (process.env.GROVE_URL ?? "").replace(/\/$/, "");
  const secret = process.env.GROVE_ZONE_SECRET ?? "";
  if (!url || !secret) return null;
  const allowed = (process.env.GROVE_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return { url, secret, allowed };
}

/**
 * Whether this email may open Grove: on the list, or the list is "*"
 * (anyone signed in; each person only sees their own spaces and the ones
 * they're invited to).
 */
export const mayOpenGrove = (email: string, allowed: string[]) => allowed.includes("*") || allowed.includes(email);

/** Grove's pages and API: /grove, or anything under it apart from its public scripts, styles and images. */
export const isGrovePath = (pathname: string) =>
  (pathname === "/grove" || pathname.startsWith("/grove/")) && !pathname.startsWith("/grove/_next/") && !pathname.startsWith("/grove/brand/");
