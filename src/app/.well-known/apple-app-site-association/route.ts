import { NextResponse } from "next/server";
import { APP_IDS, appCallbackPath, type AppId } from "@/lib/app-auth";

// Apple App Site Association: tells iOS which app opens which arborapps.co
// paths, so a Universal Link lands inside the right app instead of a web page.
//
// - /app/<id>/callback: the end of the hosted sign-in flow, for every app.
// - /join/*: invite links to a group (arborapps.co/join/<code>). Aevo clubs
//   are the only groups with links for now; Kith's will be added here.
//
// Served from a route handler (not /public) so the content-type is always
// application/json and the app list stays single-sourced. Verify after a
// deploy at https://arborapps.co/.well-known/apple-app-site-association.
export const dynamic = "force-static";

// The Apple Developer team every Arbor app is signed with (DEVELOPMENT_TEAM in
// the apps' Xcode projects).
const APPLE_TEAM_ID = "MTD33SUNQW";

// Each app's real bundle identifiers, from its app.json / app.config.js,
// including the ".test" builds where an app has one.
const BUNDLE_IDS: Record<AppId, string[]> = {
  aevo: ["com.vinc3parker.aevo", "com.vinc3parker.aevo.test"],
  salus: ["com.vinc3parker.salus", "com.vinc3parker.salus.test"],
  thrive: ["com.vinc3parker.thrive"],
  nura: ["co.arborapps.nura", "co.arborapps.nura.test"],
  wend: ["app.arbor.wend", "app.arbor.wend.test"],
  kith: ["co.arborapps.kith"],
  telos: ["com.vinc3parker.telos", "com.vinc3parker.telos.test"],
  sage: ["com.vinc3parker.sage"],
};

// Extra paths an app opens beyond its sign-in callback.
const EXTRA_PATHS: Partial<Record<AppId, string[]>> = {
  aevo: ["/join/*"],
};

export function GET() {
  const body = {
    applinks: {
      apps: [],
      // One entry per bundle in the long-supported appID + paths form.
      details: APP_IDS.flatMap((app) =>
        BUNDLE_IDS[app].map((bundle) => ({
          appID: `${APPLE_TEAM_ID}.${bundle}`,
          paths: [appCallbackPath(app), ...(EXTRA_PATHS[app] ?? [])],
        })),
      ),
    },
  };

  return NextResponse.json(body, {
    headers: { "content-type": "application/json" },
  });
}
