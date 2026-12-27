"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { standing } from "@/content/roadmap";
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
 * The eight guides as their app icons, one tap from a download. Guides that
 * aren't out yet sit greyed out, and say when they're planned for or where they are.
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
            <span className="app-bubble">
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
                aria-label={`${app.name}, not out yet. ${standing(id)}`}
                title={`${app.name}: ${standing(id)}`}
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
