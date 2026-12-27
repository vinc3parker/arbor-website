import { fromUs, isTheirs } from "@/lib/planner/find";

const MOST = 12 * 1024 * 1024;

/** Now and then one fails for a moment and is there the next, so it's asked for twice. */
async function ask(url: string): Promise<Response> {
  let why = "";
  for (let i = 0; i < 2; i++) {
    if (i) await new Promise((r) => setTimeout(r, 500));
    try {
      const r = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000) });
      if (r.ok) return r;
      why = String(r.status);
      await r.body?.cancel();
    } catch (e) { why = e instanceof Error ? e.name : "unknown"; }
    console.error("A photo didn't come", why);
  }
  throw new Error(why);
}

/** One photo they've chosen, passed on so a copy can be kept in their book. */
export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get("u") ?? "";
  if (!fromUs(request) || !isTheirs(url)) return new Response(null, { status: 403 });
  try {
    const photo = await ask(url);
    const type = photo.headers.get("content-type") ?? "";
    if (!/^image\/(jpeg|png|webp)\b/.test(type) || Number(photo.headers.get("content-length") ?? 0) > MOST) return new Response(null, { status: 502 });
    return new Response(photo.body, { headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=86400" } });
  } catch { return new Response(null, { status: 502 }); }
}
