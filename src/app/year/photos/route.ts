import { MOST_LETTERS, MOST_PAGES, foundIn, fromUs, searchUrl, searches, type Found } from "@/lib/planner/find";

/** Photos for the board, by what's in them. Without a key (PIXABAY_API_KEY) it says it's off, and the planner offers the other ways to add one. */
export async function GET(request: Request) {
  if (!fromUs(request)) return new Response(null, { status: 403 });
  const key = process.env.PIXABAY_API_KEY;
  if (!key) return Response.json({ off: true, found: [] });
  const asked = new URL(request.url).searchParams;
  const page = Math.min(MOST_PAGES, Math.max(1, Math.floor(Number(asked.get("page")) || 1)));
  const tries = searches((asked.get("q") ?? "").slice(0, MOST_LETTERS));
  if (!tries.length) return Response.json({ found: [] });
  try {
    let found: Found[] = [];
    for (const q of tries) {
      const answer = await fetch(searchUrl(key, q, page), { next: { revalidate: 86400 }, signal: AbortSignal.timeout(8000) });
      if (!answer.ok) throw new Error(`photos: ${answer.status}`);
      const got = foundIn(await answer.json());
      if (got.length > found.length) found = got;
      // Enough to choose from. If not, or on a later page of a search that had enough, stop here.
      if (found.length >= 6 || page > 1) break;
    }
    return Response.json({ found }, { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch (e) {
    // Never what was searched for, and never the address, which has the key in it.
    console.error("Photo search failed", e instanceof Error ? e.message.replace(/https?:\S+/g, "") : "");
    return Response.json({ found: [] }, { status: 502 });
  }
}
