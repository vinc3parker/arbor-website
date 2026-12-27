import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { mayOpenClubs } from "@/lib/grove-access";
import { IDENTITY_HEADER, SIGNATURE_HEADER, groveSettings, isGrovePath, mayOpenGrove, signIdentity } from "@/lib/grove-zone";

// Next.js 16 renamed the `middleware` convention to `proxy`.
// This keeps the Supabase auth session fresh on every request and
// protects authenticated-only routes.
const PROTECTED_PREFIXES = ["/account", "/profile", "/subscription/checkout"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: getUser() revalidates the token and must run to refresh cookies.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Arbor Grove lives under /grove as its own app. Signed-in people on the
  // allow list are passed on to it with a signed note of who they are.
  // Someone asked to help run a club is too, with a note for clubs only;
  // everyone else sees the website's own /grove page. GROVE_ALLOWED_EMAILS
  // is a list of emails, or "*" for anyone signed in.
  const grove = groveSettings();
  if (grove && isGrovePath(pathname)) {
    const email = user?.email?.toLowerCase() ?? "";
    const listed = mayOpenGrove(email, grove.allowed);
    const clubsOnly = Boolean(user && email && !listed) && (await mayOpenClubs(user!.id, (await supabase.auth.getSession()).data.session?.access_token));
    if (user && email && (listed || clubsOnly)) {
      const { identity, signature } = await signIdentity({ id: user.id, email, ...(clubsOnly ? { only: "clubs" as const } : {}) }, grove.secret);
      const headers = new Headers(request.headers);
      headers.set(IDENTITY_HEADER, identity);
      headers.set(SIGNATURE_HEADER, signature);
      const rewrite = NextResponse.rewrite(new URL(`${pathname}${request.nextUrl.search}`, grove.url), { request: { headers } });
      // Keep any refreshed sign-in cookies.
      response.cookies.getAll().forEach((c) => rewrite.cookies.set(c));
      return rewrite;
    }
    if (!user && pathname !== "/grove") {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      redirectUrl.search = "";
      redirectUrl.searchParams.set("redirect", `${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(redirectUrl);
    }
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));

  if (!user && isProtected) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set(
      "redirect",
      `${pathname}${request.nextUrl.search}`,
    );
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  matcher: [
    // Run on all paths except static assets and image files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
