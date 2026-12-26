import { fromUs, isTheirs } from "@/lib/planner/find";

const MOST = 12 * 1024 * 1024;

/** One photo they've chosen, passed on so a copy can be kept in their book. */
export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get("u") ?? "";
  if (!fromUs(request) || !isTheirs(url)) return new Response(null, { status: 403 });
  try {
    const photo = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000) });
    const type = photo.headers.get("content-type") ?? "";
    if (!photo.ok || !/^image\/(jpeg|png|webp)\b/.test(type) || Number(photo.headers.get("content-length") ?? 0) > MOST) return new Response(null, { status: 502 });
    return new Response(photo.body, { headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=86400" } });
  } catch { return new Response(null, { status: 502 }); }
}
