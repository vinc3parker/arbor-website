import { NextResponse } from "next/server";
import { fetchOffer } from "@/lib/arbor-core";

// Public: which price a new member gets right now, for the site-wide banner.
// Core caches this for a minute; on any failure we fall back to "founder",
// the same default the membership page uses.
export async function GET() {
  const offer = await fetchOffer().catch(() => null);
  return NextResponse.json(
    { plan: offer?.plan ?? "founder" },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
  );
}
