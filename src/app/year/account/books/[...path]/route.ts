import { plannerBooks } from "@/lib/arbor-core";
import { corePath } from "@/lib/planner/account";
import { fromUs } from "@/lib/planner/find";
import { plannerSession } from "@/lib/planner/session";

// The planner's way to someone's books in Arbor Core, with their token added here so the browser never has it.
// Only the addresses corePath knows go through.

async function pass(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (!fromUs(request)) return new Response(null, { status: 403 });
  const path = corePath((await params).path, new URL(request.url).searchParams.get("goals"));
  if (!path) return new Response(null, { status: 404 });
  const headers = { "Cache-Control": "private, no-store", "Content-Type": "application/json" };
  try {
    const me = await plannerSession();
    if (!me) return new Response(JSON.stringify({ error: { code: "OUT" } }), { status: 401, headers });
    const got = await plannerBooks(me.token, request.method, path, request.method === "PUT" ? await request.text() : undefined);
    return new Response(await got.text(), { status: got.status, headers });
  } catch (e) {
    console.error("Planner book failed", e instanceof Error ? e.message : "");
    return new Response(JSON.stringify({ error: { code: "FAILED" } }), { status: 502, headers });
  }
}

export { pass as GET, pass as PUT, pass as DELETE };
