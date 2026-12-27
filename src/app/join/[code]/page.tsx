import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { apps } from "@/content/apps";
import { plannedFor } from "@/content/roadmap";
import { appScheme, isRegisteredApp, type AppId } from "@/lib/app-auth";
import { activityName, readInvite, weeklyTimes, type InviteCard } from "@/lib/group-invite";

// Universal Link target for an Arbor invite: https://arborapps.co/join/<code>.
//
// With the group's app installed, iOS and Android hand this URL to the app
// before the page loads (Aevo opens its join card). This page is for everyone
// else: it shows the invite from Core's signed-out card, then offers to open
// the app or get it. It never joins anyone; joining happens in the app, signed
// in, so Core can check age and blocks.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "You're invited | Arbor",
  robots: { index: false, follow: false },
};

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  let card: InviteCard | null = null;
  let unreachable = false;
  try {
    card = await readInvite(code);
  } catch {
    unreachable = true;
  }

  return (
    <main className="min-h-screen bg-bg text-fg">
      <Navbar />
      <section className="mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center px-4 py-32 sm:px-8">
        <div className="w-full max-w-md ui-surface p-6 sm:p-8 md:p-10">
          {card ? (
            <Invite card={card} code={code} />
          ) : unreachable ? (
            <Message
              title="We couldn't load this invite"
              body="Arbor isn't answering right now. Try the link again in a minute."
            />
          ) : (
            <Message
              title="This invite isn't working any more"
              body="The link may have been turned off or replaced with a new one. Ask whoever sent it for the latest link."
            />
          )}
        </div>
      </section>
      <Footer />
    </main>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <div className="text-center">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-3 text-sm leading-7 text-fg-2">{body}</p>
    </div>
  );
}

function Invite({ card, code }: { card: InviteCard; code: string }) {
  const app: AppId | null = isRegisteredApp(card.home) ? card.home : null;
  const appName = app ? apps[app].name : "Arbor";
  const scheme = app ? appScheme(app) : null;
  const openHref = scheme ? `${scheme}://join/${encodeURIComponent(code)}` : null;
  const getHref = app ? apps[app].download?.url ?? null : null;
  const day = app ? plannedFor(app) : null;
  const kind = card.label?.trim() || (card.home === "aevo" ? "Club" : "Group");
  const times = weeklyTimes(card.events?.weekly);
  const activity = activityName(card.events?.activity);
  const place = card.events?.placeName?.trim() || null;
  const people = card.memberCount === 1 ? "1 person" : `${card.memberCount} people`;
  const adultsOnly = card.minAge != null && card.minAge >= 18;

  return (
    <div>
      <h1 className="text-center text-2xl font-semibold">
        {card.invitedBy ? `${card.invitedBy} invited you to join ${card.name}` : `Join ${card.name}`}
      </h1>
      <p className="mt-2 text-center text-fg-2">{kind} in {appName}</p>

      <dl className="mt-6 space-y-3 text-sm">
        <Row label="Who">{people} so far</Row>
        {activity && <Row label="What">{activity}</Row>}
        {times.length > 0 && (
          <Row label="When">
            {times.map((t) => (
              <span key={t} className="block">
                {t}
              </span>
            ))}
          </Row>
        )}
        {place && <Row label="Where">{place}</Row>}
      </dl>

      <div className="mt-8 flex flex-col gap-3">
        {openHref && (
          <a href={openHref} className="ui-primary w-full justify-center">
            Open in {appName}
          </a>
        )}
        {getHref && (
          <a href={getHref} className="ui-secondary w-full justify-center" rel="noopener">
            Get {appName}
          </a>
        )}
      </div>

      <p className="mt-6 text-center text-sm leading-7 text-fg-2">
        {getHref
          ? `New to ${appName}? Get it, sign up for free, then come back to this page and tap Open in ${appName}.`
          : `Open this link on your phone with ${appName} installed to join.${day ? ` ${appName} is planned for the App Store on ${day}, so keep this link if you don’t have it yet.` : ""}`}{" "}
        Joining is free.
      </p>
      {adultsOnly && (
        <p className="mt-3 text-center text-xs leading-6 text-fg-3">
          {card.home === "aevo" ? "Clubs are" : "This group is"} for people 18 and over for now.
        </p>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <dt className="w-16 shrink-0 text-fg-3">{label}</dt>
      <dd className="text-fg">{children}</dd>
    </div>
  );
}
