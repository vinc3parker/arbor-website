import { blockingConsents } from "@/lib/app-consent";
import { consentStatusForApp, plannerBooks, recordConsentBatch } from "@/lib/arbor-core";
import { fromUs } from "@/lib/planner/find";
import { plannerSession } from "@/lib/planner/session";

// Whose planner this is, and the books in their Arbor account. Someone who isn't logged in just hears that.

const quiet = { "Cache-Control": "private, no-store" };
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: quiet });
const failed = (e: unknown) => {
  console.error("Planner account failed", e instanceof Error ? e.message : "");
  return answer({ code: "FAILED" }, 502);
};

/** The account's own agreements, which any app can read. */
const toAgree = async (token: string) => blockingConsents((await consentStatusForApp(token, "thrive")).filter((c) => c.scope === "account"));

export async function GET(request: Request) {
  if (!fromUs(request)) return new Response(null, { status: 403 });
  try {
    const me = await plannerSession();
    if (!me) return answer({ in: false });
    const got = await plannerBooks(me.token, "GET");
    const said = await got.json().catch(() => null);
    if (got.ok) return answer({ in: true, who: me.who, email: me.email, books: said.data, agree: [] });
    if (got.status === 401) return answer({ in: false });
    if (said?.error?.code === "CONSENT_REQUIRED") return answer({ in: true, who: me.who, email: me.email, books: [], agree: await toAgree(me.token) });
    throw new Error(`Core answered ${got.status}`);
  } catch (e) {
    return failed(e);
  }
}

/** Their yes to the account's agreements: every one still needed, ticked by them. */
export async function POST(request: Request) {
  if (!fromUs(request)) return new Response(null, { status: 403 });
  try {
    const me = await plannerSession();
    if (!me) return answer({ code: "OUT" }, 401);
    const ticked = ((await request.json().catch(() => null)) as { agreed?: unknown } | null)?.agreed;
    const needed = await toAgree(me.token);
    if (!Array.isArray(ticked) || needed.some((c) => !ticked.includes(c.key))) return answer({ code: "AGREE" }, 400);
    if (needed.length) await recordConsentBatch(me.token, needed.map((c) => ({ key: c.key, accepted: true, version: c.version })));
    return answer({ ok: true });
  } catch (e) {
    return failed(e);
  }
}
