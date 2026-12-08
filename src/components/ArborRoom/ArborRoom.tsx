"use client";

import { Component, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Canvas } from "@react-three/fiber";
import { ObservatoryScene } from "./scene/ObservatoryScene";
import { heroState, DEFAULT_FOCUS, WALK_IN_SECONDS } from "./scroll/heroState";
import { arborApps, type ArborApp } from "./data/apps";
import { APP_BRANDS } from "@/lib/brand";
import { APP_ROADMAP } from "@/content/roadmap";
import { CAMERA_POS, CAMERA_FOV } from "./room/constants";

const ENTER_DURATION_MS = 4600;
const NAVIGATE_AFTER_MS = 1150;
const READY_TIMEOUT_MS = 8000;
const BUILT_SESSION_KEY = "arbor-guides-built";
const FOCUS_SESSION_KEY = "arbor-guides-focus";

function StaticArchways() {
  return (
    <section className="theme-dark relative isolate overflow-hidden bg-forest pt-32 pb-14 text-fg sm:pt-40">
      <Image src="/images/arbor-woodland.webp" alt="" fill sizes="100vw" className="-z-20 object-cover" />
      <div className="absolute inset-0 -z-10 bg-forest/85" />
      <div className="site-container">
        <p className="story-eyebrow text-lichen">The Arbor guides</p>
        <h1 className="story-headline mt-5 max-w-2xl text-[clamp(2.5rem,6vw,4.5rem)]">Eight guides.<br /><span className="text-fern">Choose where to begin.</span></h1>
        <p className="mt-6 max-w-xl text-[15px] leading-[1.85] text-lichen">Choose the part of life you want to explore. Each doorway introduces a specialist app and its personal AI guide.</p>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-8">
          {arborApps.map(app => <Link key={app.id} href={app.route} className="group relative flex min-h-56 flex-col items-center justify-end overflow-hidden rounded-t-[6rem] rounded-b-2xl border border-paper/25 bg-forest/60 px-3 pt-10 pb-6 text-center transition hover:border-paper hover:bg-forest-deep/85"><Image src={APP_BRANDS[app.id].icon} alt="" width={48} height={48} className="mb-7 h-12 w-12 rounded-xl transition group-hover:-translate-y-1" /><span className="font-medium">{app.name}</span><span className="mt-1 text-sm text-lichen">Your {APP_BRANDS[app.id].title}</span><span className="story-eyebrow mt-4 text-[10px] text-lichen">{APP_ROADMAP[app.id].label}</span></Link>)}
        </div>
      </div>
    </section>
  );
}

/** What the room looks like before the 3D wakes: the same dark room and
 *  headline the intro opens on, so hydrating doesn't flash a different page.
 *  The guide links stay in the markup for crawlers and no-JS visitors. */
function RoomShell() {
  return (
    <section className="theme-dark relative min-h-[42rem] bg-forest text-fg" style={{ height: "100svh" }} aria-label="Explore Arbor through the archways" data-nav-overlay="on">
      <div className="pointer-events-none absolute inset-x-0 top-[44%] z-10 mx-auto w-[min(48rem,calc(100vw-3rem))] -translate-y-1/2 text-center" style={{ textShadow: "0 2px 25px rgba(7,19,13,0.55)" }}>
        <p className="story-eyebrow text-lichen">The Arbor guides</p>
        <h1 className="story-headline mt-5 text-[clamp(2.5rem,5.6vw,5rem)]">Eight guides.<br /><span className="text-fern">Choose where to begin.</span></h1>
      </div>
      <nav aria-label="Choose an Arbor guide" className="sr-only">
        <ul>{arborApps.map(app => <li key={app.id}><Link href={app.route}>Explore {app.name}</Link></li>)}</ul>
      </nav>
    </section>
  );
}

class RoomBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <StaticArchways /> : this.props.children; }
}

export function ArborRoom() {
  const [mode, setMode] = useState<"loading" | "interactive" | "static">("loading");
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      if (motion.matches) { setMode("static"); return; }
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2");
      context?.getExtension("WEBGL_lose_context")?.loseContext();
      setMode(context ? "interactive" : "static");
    };
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  if (mode === "loading") return <RoomShell />;
  if (mode === "static") return <StaticArchways />;
  return <RoomBoundary><InteractiveRoom /></RoomBoundary>;
}

function InteractiveRoom() {
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);
  const navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [resumeBuilt] = useState(() => {
    const built = window.sessionStorage.getItem(BUILT_SESSION_KEY) === "true";
    heroState.progress = built ? 1 : 0;
    return built;
  });
  // Coming back from a guide, you stand where you left: before its archway.
  const [focus, setFocus] = useState(() => {
    const id = window.sessionStorage.getItem(FOCUS_SESSION_KEY);
    const index = arborApps.findIndex(app => app.id === id);
    return resumeBuilt && index >= 0 ? index : DEFAULT_FOCUS;
  });
  const [locked, setLocked] = useState(resumeBuilt);
  const [standing, setStanding] = useState(resumeBuilt);
  const [entering, setEntering] = useState(false);
  const [transitionApp, setTransitionApp] = useState<ArborApp | null>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const app = arborApps[focus];
  const onSceneReady = useCallback(() => setReady(true), []);

  // Safety net: if the warm-up ever stalls, show the room anyway.
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    heroState.progress = resumeBuilt ? 1 : 0;
    heroState.transition = null;
    heroState.walkStart = resumeBuilt ? -Infinity : -1;
    heroState.standing = resumeBuilt;
  }, [resumeBuilt]);

  useEffect(() => {
    heroState.focus = focus;
    heroState.hovered = standing ? arborApps[focus] : null;
  }, [focus, standing]);

  // The intro: the room builds itself around the visitor.
  useEffect(() => {
    if (!ready || locked || resumeBuilt) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / ENTER_DURATION_MS, 1);
      const progress = t * t * (3 - 2 * t);
      heroState.progress = progress;
      if (t < 1) frame = requestAnimationFrame(tick);
      else setLocked(true);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, locked, resumeBuilt]);

  // Then they walk in, round the tree, to stand before the first archway.
  useEffect(() => {
    if (!locked || resumeBuilt) return;
    heroState.walkStart = performance.now();
    const timer = setTimeout(() => {
      heroState.standing = true;
      setStanding(true);
    }, WALK_IN_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [locked, resumeBuilt]);

  useEffect(() => {
    heroState.goTo = index => {
      if (heroState.transition || !heroState.standing) return;
      // The ends wrap: past Thrive you sweep back along the wall to Nura.
      const count = arborApps.length;
      const next = ((index % count) + count) % count;
      heroState.focus = next;
      setFocus(next);
    };
    heroState.select = chosen => {
      if (heroState.transition) return;
      window.sessionStorage.setItem(BUILT_SESSION_KEY, "true");
      window.sessionStorage.setItem(FOCUS_SESSION_KEY, chosen.id);
      heroState.transition = { app: chosen, startedAt: performance.now() };
      setTransitionApp(chosen);
      setEntering(true);
      navigationTimer.current = setTimeout(() => router.push(chosen.route), NAVIGATE_AFTER_MS);
    };
    return () => {
      if (navigationTimer.current) clearTimeout(navigationTimer.current);
      heroState.goTo = undefined;
      heroState.select = undefined;
      heroState.transition = null;
      heroState.hovered = null;
      heroState.progress = 0;
      heroState.walkStart = -1;
      heroState.standing = false;
      heroState.focus = DEFAULT_FOCUS;
    };
  }, [router]);

  // Arrow keys walk between archways while the room is on screen.
  useEffect(() => {
    if (!standing) return;
    const onKey = (event: KeyboardEvent) => {
      if (!visible || event.altKey || event.metaKey || event.ctrlKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowLeft") { event.preventDefault(); heroState.goTo?.(heroState.focus - 1); }
      if (event.key === "ArrowRight") { event.preventDefault(); heroState.goTo?.(heroState.focus + 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [standing, visible]);

  const markBuilt = () => window.sessionStorage.setItem(BUILT_SESSION_KEY, "true");

  useEffect(() => {
    const guideRoutes = new Set(arborApps.map((app) => app.route));
    const rememberCompletedRoom = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;
      const destination = new URL(link.href, window.location.href);
      if (destination.origin === window.location.origin && guideRoutes.has(destination.pathname)) {
        markBuilt();
      }
    };
    document.addEventListener("click", rememberCompletedRoom);
    return () => document.removeEventListener("click", rememberCompletedRoom);
  }, []);

  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "100px" });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const prev = arborApps[(focus + arborApps.length - 1) % arborApps.length];
  const next = arborApps[(focus + 1) % arborApps.length];
  const arrow = "flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-paper/25 bg-forest/60 px-3 text-sm text-lichen backdrop-blur-sm transition hover:border-paper hover:text-fg disabled:pointer-events-none disabled:opacity-0";

  return (
    <section ref={sectionRef} className="theme-dark relative min-h-[42rem] bg-forest text-fg" style={{ height: "100svh" }} aria-label="Explore Arbor through the archways" data-nav-overlay="on">
      {/* Opens like the home journey: the headline over the dark room, then
          it gives way as the room comes together. */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-[44%] z-10 mx-auto w-[min(48rem,calc(100vw-3rem))] -translate-y-1/2 text-center transition-opacity duration-700 ${locked ? "opacity-0" : "opacity-100"}`}
        style={{ textShadow: "0 2px 25px rgba(7,19,13,0.55)" }}
      >
        <p className="story-eyebrow text-lichen">The Arbor guides</p>
        <h1 className="story-headline mt-5 text-[clamp(2.5rem,5.6vw,5rem)]">Eight guides.<br /><span className="text-fern">Choose where to begin.</span></h1>
      </div>
      <div className="absolute inset-x-0 top-20 bottom-0 overflow-hidden">
        {/* Hidden until every texture is in and every shader compiled, then
            faded up, so the room never pops or stutters into being. */}
        <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}>
          <Canvas shadows="percentage" dpr={[1, 1.5]} frameloop={visible ? "always" : "never"} style={{ touchAction: "pan-y" }} camera={{ position: CAMERA_POS, fov: CAMERA_FOV, near: 0.1, far: 200 }}>
            <Suspense fallback={null}>
              <ObservatoryScene onReady={onSceneReady} />
            </Suspense>
          </Canvas>
        </div>
        {/* Melt the scene's vignette into the forest band rather than ending on a hard dark edge. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-linear-to-b from-transparent via-forest/70 to-forest" />
      </div>

      {/* Standing before an archway: its name, and a step to either side. */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 px-4 pb-6 transition-opacity duration-700 sm:px-8 ${standing && !entering ? "opacity-100" : "pointer-events-none opacity-0"}`}
        aria-hidden={!standing}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <button type="button" className={arrow} onClick={() => heroState.goTo?.(focus - 1)} aria-label={`Walk to ${prev.name}`}>
            <span aria-hidden>←</span><span className="hidden sm:inline">{prev.name}</span>
          </button>
          <div className="min-w-0 text-center" role="status" aria-live="polite">
            <p className="story-eyebrow" style={{ color: APP_BRANDS[app.id].textOnInk }}>{app.dimension}</p>
            <p className="story-headline mt-2 text-5xl text-fg sm:text-6xl">{app.name}</p>
            <p className="mt-2 text-[15px] text-lichen">Your {APP_BRANDS[app.id].title}</p>
          </div>
          <button type="button" className={arrow} onClick={() => heroState.goTo?.(focus + 1)} aria-label={`Walk to ${next.name}`}>
            <span className="hidden sm:inline">{next.name}</span><span aria-hidden>→</span>
          </button>
        </div>
        <div className="mt-4 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => heroState.select?.(app)}
            className="min-h-11 rounded-full px-6 text-sm font-medium text-ink transition hover:brightness-110"
            style={{ backgroundColor: APP_BRANDS[app.id].onInk }}
          >
            Step inside
          </button>
          {/* Where you are along the wall: one mark per archway, left to right
              as they stand. Each is a shortcut to walk straight there. */}
          <div className="flex items-center justify-center gap-1">
            {arborApps.map((guide, index) => {
              const here = index === focus;
              return (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => heroState.goTo?.(index)}
                  aria-label={`Walk to ${guide.name}`}
                  aria-current={here ? "location" : undefined}
                  className="group flex h-8 items-center justify-center px-1"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-500 ${here ? "w-7" : "w-1.5 opacity-45 group-hover:opacity-90"}`}
                    style={{ backgroundColor: APP_BRANDS[guide.id].onInk, boxShadow: here ? `0 0 12px ${APP_BRANDS[guide.id].onInk}` : undefined }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <nav aria-label="Choose an Arbor guide" className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:inset-x-4 focus-within:bottom-28 focus-within:z-30 focus-within:rounded-2xl focus-within:bg-forest focus-within:p-4">
        <ul className="flex flex-wrap justify-center gap-2">
          {arborApps.map(app => <li key={app.id}><Link href={app.route} className="inline-flex min-h-11 items-center rounded-lg px-4 text-fg focus-visible:outline-2 focus-visible:outline-offset-2">Explore {app.name}</Link></li>)}
        </ul>
      </nav>

      {!locked && (
        <div className="absolute inset-x-0 bottom-0 z-20 px-4 pt-4 pb-5 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 text-center text-sm text-lichen">
            <p>The room is coming together.</p>
            <button type="button" onClick={() => { heroState.progress = 1; setLocked(true); }} className="min-h-11 px-4 text-fg underline underline-offset-4">Skip animation</button>
          </div>
        </div>
      )}

      {transitionApp && <div aria-hidden className="pointer-events-none absolute inset-0 z-30" style={{ background: `radial-gradient(ellipse at center, #fdfdfb 0%, ${transitionApp.colour} 140%)`, animation: "portal-arrive 1050ms ease-in both" }} />}
    </section>
  );
}
