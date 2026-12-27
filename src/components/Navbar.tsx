"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { daysInWords } from "@/content/roadmap";
import { APP_BRANDS } from "@/lib/brand";
import { AppDock } from "./AppDock";
import { FoundingBanner } from "./FoundingBanner";

type NavItem = {
  label: string;
  href: string;
};

const items: NavItem[] = [
  { label: "The guides", href: "/guides" },
  { label: "Why Arbor", href: "/how-it-works" },
  { label: "Our progress", href: "/progress" },
  {
    label: "Grove",
    href: "/grove",
  },
  {
    label: "Blog",
    href: "/blog",
  },
];

/**
 * `tone` sets the bar's surface: Paper with the full-colour logo, or Ink with
 * the Reverse logo (brand guide 5.4). Dark on the app pages.
 *
 * `overlay` lets a full-screen scene show through: while an element marked
 * `data-nav-overlay="on"` fills the top of the viewport, the bar drops its
 * surface for a soft fade, and it turns solid again once the page scrolls past.
 */
export function Navbar({
  tone = "light",
  context,
  overlay = false,
}: {
  tone?: "light" | "dark";
  context?: { label: string; href: string };
  overlay?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const [overScene, setOverScene] = useState(overlay);
  const pathname = usePathname();

  useEffect(() => {
    if (!overlay) return;
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scenes = document.querySelectorAll<HTMLElement>('[data-nav-overlay="on"]');
        setOverScene([...scenes].some(scene => {
          const box = scene.getBoundingClientRect();
          return box.top <= 1 && box.bottom > 96;
        }));
      });
    };
    // Scenes switch themselves off too (the Why Arbor walk does on its final, paper-coloured chapter).
    const watch = new MutationObserver(check);
    watch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-nav-overlay"] });
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    check();
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [overlay]);

  // The quick-download tray closes on Escape or a click anywhere outside it (a nav link included).
  useEffect(() => {
    if (!appsOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setAppsOpen(false); };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest("#app-downloads, .site-navbar__apps")) setAppsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [appsOpen]);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <nav aria-label="Main navigation" data-overlay={overlay && overScene && !open && !appsOpen ? "true" : undefined} className={`site-navbar fixed left-0 right-0 top-0 z-50 border-b border-line bg-bg text-fg ${
        tone === "dark" ? "theme-dark" : "theme-light"
      }`}>
      <FoundingBanner />
      <div className="site-container">
        <div className="relative flex h-20 items-center justify-between gap-6">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              href="/"
              className="flex items-center py-2 transition hover:opacity-80"
              onClick={() => {
                setOpen(false);
                if (pathname === "/") window.scrollTo({ top: 0 });
              }}
            >
              <Image
                src={
                  tone === "dark"
                    ? "/brand/arbor_logo_reverse.png"
                    : "/brand/arbor_logo_full.png"
                }
                alt="Arbor"
                width={942}
                height={227}
                loading="eager"
                className="h-auto w-[120px]"
              />
            </Link>

            {context && (
              <Link
                href={context.href}
                aria-current={pathname === context.href ? "page" : undefined}
                className="hidden border-l border-line pl-4 text-sm font-semibold tracking-[-0.01em] text-fg transition hover:text-fg-2 sm:block"
              >
                {context.label}
              </Link>
            )}
          </div>

          {/* Desktop links */}
          <div className="hidden items-center gap-6 text-sm text-fg-2 lg:flex">
            {items.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className={`transition hover:text-fg ${pathname === item.href ? "text-fg" : "text-fg-2"}`}
              >
                {item.label}
              </Link>
            ))}

            <span aria-hidden className="h-6 w-px bg-line" />

            <Link
              href="/subscription"
              aria-current={pathname === "/subscription" ? "page" : undefined}
              className={`transition hover:text-fg ${pathname === "/subscription" ? "text-fg" : "text-fg-2"}`}
            >
              Prices
            </Link>

            <button
              type="button"
              onClick={() => { setAppsOpen((v) => !v); setOpen(false); }}
              aria-expanded={appsOpen}
              aria-controls="app-downloads"
              className="site-navbar__apps inline-flex items-center gap-2 transition hover:text-fg"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
                <path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14" />
              </svg>
              Get the apps
            </button>

            <Link
              href="/login"
              className="ui-primary min-h-10 px-4 py-2 text-sm"
            >
              Account
            </Link>
          </div>

          {/* Mobile: the quick-download tray sits one tap away, next to the menu. */}
          <div className="ml-auto flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => { setAppsOpen((v) => !v); setOpen(false); }}
            aria-label="Get the apps"
            aria-expanded={appsOpen}
            aria-controls="app-downloads"
            className="site-navbar__apps flex h-11 items-center gap-1.5 rounded-xl border border-line px-3 text-sm text-fg transition hover:border-fg-3"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
              <path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14" />
            </svg>
            Apps
          </button>

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => { setOpen((v) => !v); setAppsOpen(false); }}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-line text-fg transition hover:border-fg-3 lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="h-5 w-5"
              aria-hidden
            >
              {open ? (
                <path d="M6 6l12 12M6 18L18 6" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
          </div>

          {appsOpen && (
            <div
              id="app-downloads"
              role="region"
              aria-label="Download the Arbor guides"
              className="app-tray absolute right-0 top-full z-10 mt-2 w-[min(25rem,calc(100vw-2rem))] rounded-2xl border border-line bg-bg p-5 shadow-[0_16px_40px_-16px_rgb(60_44_24/0.35)]"
            >
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="whitespace-nowrap text-sm font-semibold text-fg">Get the apps</p>
                <p className="text-xs text-fg-3">{daysInWords((id) => APP_BRANDS[id].name) || "Greyed out ones aren’t out yet."}</p>
              </div>
              <AppDock size="sm" />
            </div>
          )}
        </div>

        {/* Mobile menu panel */}
        {open && (
          <div id="mobile-navigation" className="flex max-h-[calc(100dvh-5rem)] flex-col gap-1 overflow-y-auto border-t border-line bg-bg py-4 type-label lg:hidden">
            {items.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={pathname === item.href ? "page" : undefined}
                className={`rounded-xl px-4 py-3 transition hover:bg-surface hover:text-fg ${pathname === item.href ? "bg-surface text-fg" : "text-fg-2"}`}
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-2 border-t border-line pt-2">
              <Link
                href="/subscription"
                onClick={() => setOpen(false)}
                aria-current={pathname === "/subscription" ? "page" : undefined}
                className={`block rounded-xl px-4 py-3 transition hover:bg-surface hover:text-fg ${pathname === "/subscription" ? "bg-surface text-fg" : "text-fg-2"}`}
              >
                Prices
              </Link>
            </div>

            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="ui-primary mt-2"
            >
              Account
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
