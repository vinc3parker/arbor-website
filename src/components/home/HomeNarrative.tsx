"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { preload } from "react-dom";
import { woodlandTextureUrl } from "./journeyQuality";
import { Footer } from "@/components/Footer";
import { AppDock } from "@/components/AppDock";
import { Navbar } from "@/components/Navbar";
import { JOURNEY_STOPS } from "./journeyConfig";
import styles from "./HomeNarrative.module.css";

const JourneyScene = dynamic(() => import("./JourneyScene"), { ssr: false });
// How long the 3D may take to start at all before the page settles on the still, scrollable version.
const LOAD_GIVE_UP_MS = 20000;

const chapters = [
  { label: "Meet Arbor", eyebrow: "", title: <>Eight apps. <br /><span>Each one complete.</span></>, body: "A full app for each part of life. Start with one." },
  { label: "Standalone", eyebrow: "Works on its own", title: <>One app.<br /><span>Nothing else needed.</span></>, body: "Thrive plans your days. Aevo trains you. Each one works without the others." },
  { label: "Made for you", eyebrow: "Made for you", title: <>No generic advice.<br /><span>Just yours.</span></>, body: "Each app goes deep on one part of life, and learns what drives you." },
  { label: "Better together", eyebrow: "Better together", title: <>Use one.<br /><span>Or connect them.</span></>, body: "Add another and they share what matters. A busy week can lighten your training." },
  { label: "Your direction", eyebrow: "Your direction", title: <>Your goals.<br /><span>No one else’s.</span></>, body: "You decide what matters. Your apps help you get there." },
  { label: "Find your app", eyebrow: "", title: <>Building a better life?<br /><span>Don’t wing it.</span></>, body: "Start with the app for what matters most to you right now." },
];


class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function HomeNarrative() {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const captionRefs = useRef<Array<HTMLElement | null>>([]);
  const progress = useRef(0);
  const invalidateRef = useRef<(() => void) | null>(null);
  const walkToRef = useRef<((index: number) => void) | null>(null);
  const [active, setActive] = useState(0);
  const [enhanced, setEnhanced] = useState(false);
  const [available, setAvailable] = useState(true);
  // Two stages: `live` once the 3D canvas is up (the walk can start, words moving over the still), and
  // `ready` once every texture is in and every shader compiled (the woodland fades in where you are).
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const liveRef = useRef(false);

  // Start the trail's textures alongside the 3D code rather than after it (the right size for the device).
  useEffect(() => {
    for (const kind of ["bark", "ground", "leaves"] as const) preload(woodlandTextureUrl(kind), { as: "image", crossOrigin: "anonymous" });
  }, []);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const short = window.matchMedia("(max-height: 560px)");
    const sync = () => {
      setEnhanced(!motion.matches && !short.matches && available);
    };
    sync();
    motion.addEventListener("change", sync);
    short.addEventListener("change", sync);
    return () => { motion.removeEventListener("change", sync); short.removeEventListener("change", sync); };
  }, [available]);

  // A trail that never gets ready (a slow connection, a struggling GPU) gives way to the still version.
  useEffect(() => {
    if (!enhanced || live) return;
    const timer = window.setTimeout(() => { setAvailable(false); setEnhanced(false); }, LOAD_GIVE_UP_MS);
    return () => window.clearTimeout(timer);
  }, [enhanced, live]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enhanced) return;
    let top = 0, travel = 1;
    let glide: number | null = null, settle: number | undefined;
    let touchStart: number | null = null;
    // Trackpad swipe tracking: how far this swipe has pushed, and whether it may still trigger a step.
    let lastWheel = 0, swipe = 0, armed = true;
    // Where the current walk is heading, and one further step asked for while it is under way.
    let destination: number | null = null, queued: number | null = null;
    const last = JOURNEY_STOPS.length - 1;
    const update = () => {
      progress.current = Math.max(0, Math.min(1, (window.scrollY - top) / travel));
      invalidateRef.current?.();
    };
    const measure = () => {
      top = root.getBoundingClientRect().top + window.scrollY;
      travel = Math.max(1, root.offsetHeight - window.innerHeight);
      update();
    };
    const here = () => (window.scrollY - top) / travel;
    const inside = () => window.scrollY >= top - 2 && window.scrollY <= top + travel + 2;
    const nearest = (p: number) => JOURNEY_STOPS.reduce((best, stop, i) => Math.abs(stop - p) < Math.abs(JOURNEY_STOPS[best] - p) ? i : best, 0);
    // Walk to a chapter: one gesture moves along the path and comes to rest with the words centred.
    const walkTo = (index: number) => {
      if (glide !== null) cancelAnimationFrame(glide);
      const from = window.scrollY, to = top + travel * JOURNEY_STOPS[index];
      const distance = Math.abs(JOURNEY_STOPS[index] - here()) * 53;
      const duration = Math.min(2000, Math.max(750, 550 + distance * 70));
      const start = performance.now();
      destination = index; queued = null;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo({ top: from + (to - from) * eased, behavior: "instant" });
        if (t < 1) { glide = requestAnimationFrame(step); return; }
        glide = null; destination = null;
        // A swipe made mid-walk carries straight on to the next chapter.
        const then = queued;
        queued = null;
        if (then !== null) walkTo(then);
      };
      glide = requestAnimationFrame(step);
    };
    walkToRef.current = walkTo;
    // The next chapter in the direction of travel, or null to let the page scroll normally.
    const target = (direction: number) => {
      if (destination !== null) {
        const next = destination + direction;
        return next >= 0 && next <= last ? next : null;
      }
      const p = here();
      if (direction > 0) {
        if (p >= 1 - .002) return null;
        return JOURNEY_STOPS.findIndex(stop => stop > p + .004);
      }
      if (p <= .002) return null;
      for (let i = last; i >= 0; i--) if (JOURNEY_STOPS[i] < p - .004) return i;
      return 0;
    };
    const onWheel = (event: WheelEvent) => {
      if (!inside() || event.ctrlKey || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      // Hold still for the moment before the 3D code has arrived and can move the words.
      if (!liveRef.current) { event.preventDefault(); return; }
      const direction = Math.sign(event.deltaY);
      const now = performance.now();
      const size = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
      // A trackpad keeps sending fading "momentum" events for a second or more after a swipe. Only a real
      // pause in the stream re-arms a step, so one swipe (however hard) only ever moves one chapter.
      const paused = now - lastWheel > 180;
      lastWheel = now;
      if (glide !== null) { event.preventDefault(); return; }
      if (paused) { armed = true; swipe = 0; }
      const next = direction ? target(direction) : null;
      if (next === null) return;
      event.preventDefault();
      if (!armed) return;
      swipe += direction * size;
      // A light, deliberate swipe is enough; there is no need to push through a long scroll.
      if (Math.abs(swipe) < 18) return;
      armed = false;
      walkTo(next);
    };
    const onKey = (event: KeyboardEvent) => {
      if (!inside() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const element = event.target as HTMLElement | null;
      if (element?.closest("input, textarea, select, [contenteditable='true']")) return;
      const forward = ["ArrowDown", "PageDown"].includes(event.key) || (event.key === " " && !event.shiftKey);
      const back = ["ArrowUp", "PageUp"].includes(event.key) || (event.key === " " && event.shiftKey);
      if (!forward && !back) return;
      if (!liveRef.current) { event.preventDefault(); return; }
      const next = target(forward ? 1 : -1);
      if (next === null) return;
      event.preventDefault();
      if (glide === null) walkTo(next); else queued = next;
    };
    const onTouchStart = (event: TouchEvent) => { touchStart = event.touches[0]?.clientY ?? null; };
    const onTouchMove = (event: TouchEvent) => {
      if (touchStart === null || !inside()) return;
      const pull = touchStart - (event.touches[0]?.clientY ?? touchStart);
      if (!liveRef.current || glide !== null || (Math.abs(pull) > 4 && target(Math.sign(pull)) !== null)) event.preventDefault();
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (touchStart === null) return;
      const pull = touchStart - (event.changedTouches[0]?.clientY ?? touchStart);
      touchStart = null;
      if (!inside() || !liveRef.current || glide !== null || Math.abs(pull) < 36) return;
      const next = target(Math.sign(pull));
      if (next !== null) walkTo(next);
    };
    // Anything that leaves the walker between chapters (a scrollbar drag, a jump link) settles on the nearest one.
    const onScroll = () => {
      update();
      window.clearTimeout(settle);
      if (glide !== null) return;
      settle = window.setTimeout(() => {
        if (glide !== null || !inside()) return;
        const p = here();
        if (p > .998) return;
        const index = nearest(p);
        if (Math.abs(JOURNEY_STOPS[index] - p) > .003) walkTo(index);
      }, 160);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    measure();
    return () => {
      if (glide !== null) cancelAnimationFrame(glide);
      window.clearTimeout(settle);
      walkToRef.current = null;
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      captionRefs.current.forEach(caption => {
        if (!caption) return;
        caption.inert = false;
        caption.removeAttribute("aria-hidden");
        ["transform", "opacity", "filter", "visibility"].forEach(property => caption.style.removeProperty(property));
      });
    };
  }, [enhanced]);

  const onChapter = useCallback((index: number) => setActive(index), []);
  const onLive = useCallback((invalidate: () => void) => {
    invalidateRef.current = invalidate;
    liveRef.current = true;
    setLive(true);
    invalidate();
  }, []);
  const onReady = useCallback(() => {
    setReady(true);
    invalidateRef.current?.();
  }, []);
  const onUnavailable = useCallback(() => { setAvailable(false); setEnhanced(false); }, []);
  function goTo(index: number) {
    if (enhanced && walkToRef.current) { walkToRef.current(index); return; }
    document.getElementById(`arbor-chapter-${index}`)?.scrollIntoView();
  }

  return (
    <>
    <main id="main-content" ref={rootRef} className={styles.experience} data-enhanced={enhanced} data-live={live} data-ready={ready} data-nav-overlay={active === chapters.length - 1 ? "off" : "on"}>
      <Navbar tone="dark" overlay />
      <div ref={stageRef} className={styles.stage}>
        {/* The still of the woodland: shown at once (a phone-sized copy on narrow screens), and what the
            page rests on while the 3D trail loads or if it can't run. */}
        <div className={styles.forestBackdrop} aria-hidden>
          <picture>
            <source media="(max-width: 767px)" srcSet="/images/woodland/golden-sanctuary-fallback-mobile.webp" />
            <img src="/images/woodland/golden-sanctuary-fallback.webp" alt="" fetchPriority="high" decoding="async" />
          </picture>
        </div>
        <div className={styles.world} aria-hidden="true" data-ready={ready}>
          {available && <SceneBoundary onFail={onUnavailable}>
            <JourneyScene progress={progress} captions={captionRefs} stage={stageRef} animated={enhanced} onChapter={onChapter} onLive={onLive} onReady={onReady} onUnavailable={onUnavailable} />
          </SceneBoundary>}
        </div>
        <div className={styles.sceneShade} aria-hidden />
        <div className={styles.openingFade} aria-hidden />
        <div className={styles.clearingFade} aria-hidden />

        {/* While the woodland is built: the still breathes, and a thread of light runs along the path. */}
        {enhanced && <div className={styles.loading} data-done={ready} role="status" aria-live="polite">
          <span className={styles.loadingThread} aria-hidden><span /></span>
          <span className={styles.loadingLabel}>{ready ? "" : "Lighting the path"}</span>
        </div>}

        <div className={styles.worldCaptions}>
          {chapters.map((chapter, index) => (
            <section key={chapter.label} id={`arbor-chapter-${index}`} ref={element => { captionRefs.current[index] = element; }} className={index === chapters.length - 1 ? `${styles.caption} ${styles.finale}` : styles.caption} aria-labelledby={`arbor-heading-${index}`}>
              {chapter.eyebrow && <p className={styles.eyebrow}>{chapter.eyebrow}</p>}
              {index === 0 ? <h1 id={`arbor-heading-${index}`}>{chapter.title}</h1> : <h2 id={`arbor-heading-${index}`}>{chapter.title}</h2>}
              {chapter.body && <p className={styles.copy}>{chapter.body}</p>}
              {index === 5 && <>
                <div className={styles.actions}><Link href="/guides" className={styles.primary}>Find your app <span aria-hidden>→</span></Link></div>
                <div className={styles.getApps}>
                  <p className={styles.availability}>Or download now. Greyed out apps are <Link href="/progress">on the way</Link>.</p>
                  <AppDock size="sm" className={styles.dock} />
                </div>
              </>}
            </section>
          ))}
        </div>

        <nav className={styles.chapterNav} aria-label="Arbor story chapters">{chapters.map((chapter, i) => <button key={chapter.label} type="button" onClick={() => goTo(i)} aria-controls={`arbor-chapter-${i}`} aria-label={`Chapter ${i + 1}: ${chapter.label}`} aria-current={active === i ? "step" : undefined}><span aria-hidden>0{i + 1}</span><i aria-hidden /></button>)}</nav>

        <div className={styles.journeyControls}>
          <button className={styles.scrollCue} aria-label={active === 5 ? "End of the journey" : "Continue to the next chapter"} onClick={() => goTo(Math.min(5, active + 1))} disabled={active === 5}><span className={styles.scrollTrack} aria-hidden><span /></span>{active > 0 && <span>{active === 5 ? "Your next chapter" : "Scroll to walk on"}</span>}</button>
          <span className={styles.count}>0{active + 1}<small>/ 06</small></span>
        </div>
      </div>
    </main>
    <Footer />
    </>
  );
}
