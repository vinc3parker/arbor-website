import { NextResponse } from "next/server";
import { getDownloadLinks } from "@/lib/app-states";

// Public: which guides can be downloaded right now, for the quick-download dock
// in the header and footer. `null` means not ready yet (the icon shows greyed out).
export async function GET() {
  const links = await getDownloadLinks().catch(() => null);
  return NextResponse.json(
    { links: links ?? {} },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
  );
}
