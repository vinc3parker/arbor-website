"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { APP_BRANDS, APP_ORDER, type AppId } from "@/lib/brand";

type Links = Partial<Record<AppId, string | null>>;

// One request per page view, shared by every dock on the page.
let pending: Promise<Links> | null = null;
function loadLinks(): Promise<Links> {
  pending ??= fetch("/app-downloads")
    .then((res) => (res.ok ? res.json() : { links: {} }))
    .then((data: { links?: Links }) => data.links ?? {})
    .catch(() => ({}));
  return pending;
}

/**
 * The eight guides as glossy app icons, one tap from a download. Guides that
 * aren't ready yet sit greyed out with a "Soon" note instead of a link.
 */
export function AppDock({ size = "md", showNames = true, className = "" }: {
  size?: "sm" | "md";
  showNames?: boolean;
  className?: string;
}) {
  const [links, setLinks] = useState<Links | null>(null);

  useEffect(() => {
    let live = true;
    loadLinks().then((l) => { if (live) setLinks(l); });
    return () => { live = false; };
  }, []);

  return (
    <ul className={`app-dock app-dock--${size} ${className}`}>
      {APP_ORDER.map((id) => {
        const app = APP_BRANDS[id];
        const url = links?.[id] ?? null;
        const icon = (
          <>
            <span className="app-bubble" style={{ "--glow": app.onInk } as React.CSSProperties}>
              <Image src={app.icon} alt="" width={128} height={128} />
            </span>
            {showNames && <span className="app-dock__name">{app.name}</span>}
          </>
        );
        return (
          <li key={id}>
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="app-dock__item"
                aria-label={`Download ${app.name}, your ${app.title} (opens in a new tab)`}
                title={`Download ${app.name}`}
              >
                {icon}
              </a>
            ) : (
              <span
                className="app-dock__item"
                data-soon=""
                aria-label={`${app.name}: ${links ? "coming soon" : "checking availability"}`}
                title={`${app.name}: coming soon`}
              >
                {icon}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
