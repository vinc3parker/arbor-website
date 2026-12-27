// Someone who isn't on GROVE_ALLOWED_EMAILS still gets into Grove's clubs when
// another person has asked them to help run one, or they already do. Arbor
// Core knows (GET /api/me/grove), and answers for whoever's sign-in this is.

/** A yes is kept this long, so a page and its calls ask once. Core still checks every club call itself. */
const KEEP_MS = 60_000;
const WAIT_MS = 4_000;

const yes = new Map<string, number>();

/** Whether they may open Grove's clubs. No whenever Core can't say. A no isn't kept: they may be asked any minute. */
export async function mayOpenClubs(userId: string, accessToken: string | undefined, now = Date.now()): Promise<boolean> {
  if (!accessToken) return false;
  if ((yes.get(userId) ?? 0) > now) return true;
  yes.delete(userId);
  try {
    const core = (process.env.ARBOR_CORE_URL ?? "http://localhost:4000").replace(/\/$/, "");
    const res = await fetch(`${core}/api/me/grove`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(WAIT_MS),
    });
    if (!res.ok) return false;
    const { data } = (await res.json()) as { data?: { clubs?: unknown } };
    if (data?.clubs !== true) return false;
  } catch {
    return false;
  }
  if (yes.size > 1_000) yes.clear();
  yes.set(userId, now + KEEP_MS);
  return true;
}
