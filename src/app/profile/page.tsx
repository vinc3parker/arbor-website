import { redirect } from "next/navigation";
import { AccountView } from "@/components/account/AccountView";
import { createClient } from "@/lib/supabase-server";
import { fetchDataOverview, fetchEntitlement, type DataOverview } from "@/lib/arbor-core";
import { hasAccess } from "@/lib/subscription";
import { getProfile } from "@/lib/profile";
import { isRegisteredApp } from "@/lib/app-auth";

export const metadata = {
  title: "Your account — Arbor",
  robots: { index: false, follow: false },
};

type SearchParams = { [k: string]: string | string[] | undefined };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The app that sent the person here, from /account?app=…; unknown ids are ignored.
  const rawApp = first((await searchParams).app);
  const app = rawApp && isRegisteredApp(rawApp) ? rawApp : null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(
      `/login?redirect=${encodeURIComponent(app ? `/profile?app=${app}` : "/profile")}`
    );
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const token = session?.access_token;
  const [profile, overview, entitlement] = await Promise.all([
    getProfile(supabase, user.id),
    token
      ? fetchDataOverview(token).catch((): DataOverview | null => null)
      : Promise.resolve(null),
    token ? fetchEntitlement(token).catch(() => null) : Promise.resolve(null),
  ]);

  return (
    <AccountView
      profile={profile}
      email={user.email ?? null}
      createdAt={user.created_at ?? null}
      overview={overview}
      app={app}
      subscription={
        entitlement
          ? {
              active: hasAccess(
                entitlement.entitlement.status,
                entitlement.entitlement.currentPeriodEnd
              ),
              plan: entitlement.entitlement.plan,
              source: entitlement.source,
              status: entitlement.entitlement.status,
              currentPeriodEnd: entitlement.entitlement.currentPeriodEnd,
              cancelAtPeriodEnd: entitlement.cancelAtPeriodEnd,
              boughtIn: entitlement.boughtIn ?? null,
            }
          : null
      }
    />
  );
}
