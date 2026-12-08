"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { JOURNEY_STOPS } from "./journeyConfig";
import styles from "./HomeNarrative.module.css";

const JourneyScene = dynamic(() => import("./JourneyScene"), { ssr: false });

const chapters = [
  { label: "Meet Arbor", eyebrow: "", title: <>Eight guides.<br /><span>One connected life.</span></>, body: "" },
  { label: "For the long run", eyebrow: "Built to last", title: <>Here for<br /><span>the long run.</span></>, body: "New goal. New role. New city. Arbor grows with you." },
  { label: "Made for you", eyebrow: "Made for you", title: <>No generic advice.<br /><span>Just yours.</span></>, body: "Guides that learn what drives you, and shape every step around it." },
  { label: "All connected", eyebrow: "All connected", title: <>Every part of life.<br /><span>One picture.</span></>, body: "Training, work, money, travel. Your guides see how it all fits." },
  { label: "Your direction", eyebrow: "Your direction", title: <>Your goals.<br /><span>No one else’s.</span></>, body: "You decide what matters. Your guides help you get there." },
  { label: "Find your guide", eyebrow: "", title: <>Building a better life?<br /><span>Don’t wing it.</span></>, body: "Personal guidance for your health, your money and your next move." },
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
  const [ready, setReady] = useState(false);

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

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enhanced) return;
    let top = 0, travel = 1;
    let glide: number | null = null, settle: number | undefined;
    let lastWheel = 0, lastWheelSize = 0, touchStart: number | null = null;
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
      const duration = Math.min(2600, Math.max(900, 700 + distance * 95));
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo({ top: from + (to - from) * eased, behavior: "instant" });
        glide = t < 1 ? requestAnimationFrame(step) : null;
      };
      glide = requestAnimationFrame(step);
    };
    walkToRef.current = walkTo;
    // The next chapter in the direction of travel, or null to let the page scroll normally.
    const target = (direction: number) => {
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
      const direction = Math.sign(event.deltaY);
      const now = performance.now(), size = Math.abs(event.deltaY);
      // Trackpads keep sending momentum after a swipe; only a pause or a fresh, stronger push counts again.
      const fresh = now - lastWheel > 220 || size > lastWheelSize + 25;
      lastWheel = now; lastWheelSize = size;
      if (glide !== null) { event.preventDefault(); return; }
      const next = direction ? target(direction) : null;
      if (next === null) return;
      event.preventDefault();
      if (fresh && size > 2) walkTo(next);
    };
    const onKey = (event: KeyboardEvent) => {
      if (!inside() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const element = event.target as HTMLElement | null;
      if (element?.closest("input, textarea, select, [contenteditable='true']")) return;
      const forward = ["ArrowDown", "PageDown"].includes(event.key) || (event.key === " " && !event.shiftKey);
      const back = ["ArrowUp", "PageUp"].includes(event.key) || (event.key === " " && event.shiftKey);
      if (!forward && !back) return;
      const next = target(forward ? 1 : -1);
      if (next === null) return;
      event.preventDefault();
      if (glide === null) walkTo(next);
    };
    const onTouchStart = (event: TouchEvent) => { touchStart = event.touches[0]?.clientY ?? null; };
    const onTouchMove = (event: TouchEvent) => {
      if (touchStart === null || !inside()) return;
      const pull = touchStart - (event.touches[0]?.clientY ?? touchStart);
      if (glide !== null || (Math.abs(pull) > 4 && target(Math.sign(pull)) !== null)) event.preventDefault();
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (touchStart === null) return;
      const pull = touchStart - (event.changedTouches[0]?.clientY ?? touchStart);
      touchStart = null;
      if (!inside() || glide !== null || Math.abs(pull) < 36) return;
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
  const onReady = useCallback((invalidate: () => void) => {
    invalidateRef.current = invalidate;
    setReady(true);
    invalidate();
  }, []);
  const onUnavailable = useCallback(() => { setAvailable(false); setEnhanced(false); }, []);
  function goTo(index: number) {
    if (enhanced && walkToRef.current) { walkToRef.current(index); return; }
    document.getElementById(`arbor-chapter-${index}`)?.scrollIntoView();
  }

  return (
    <>
    <main id="main-content" ref={rootRef} className={styles.experience} data-enhanced={enhanced}>
      <Navbar tone="dark" />
      <div ref={stageRef} className={styles.stage}>
        <div className={styles.forestBackdrop} aria-hidden />
        <div className={styles.world} aria-hidden="true" data-ready={ready}>
          {available && <SceneBoundary onFail={onUnavailable}>
            <JourneyScene progress={progress} captions={captionRefs} stage={stageRef} animated={enhanced} onChapter={onChapter} onReady={onReady} onUnavailable={onUnavailable} />
          </SceneBoundary>}
        </div>
        <div className={styles.sceneShade} aria-hidden />
        <div className={styles.openingFade} aria-hidden />
        <div className={styles.clearingFade} aria-hidden />

        <div className={styles.worldCaptions}>
          {chapters.map((chapter, index) => (
            <section key={chapter.label} id={`arbor-chapter-${index}`} ref={element => { captionRefs.current[index] = element; }} className={styles.caption} aria-labelledby={`arbor-heading-${index}`}>
              {chapter.eyebrow && <p className={styles.eyebrow}>{chapter.eyebrow}</p>}
              {index === 0 ? <h1 id={`arbor-heading-${index}`}>{chapter.title}</h1> : <h2 id={`arbor-heading-${index}`}>{chapter.title}</h2>}
              {chapter.body && <p className={styles.copy}>{chapter.body}</p>}
              {index === 5 && <>
                <div className={styles.actions}><Link href="/guides" className={styles.primary}>Find your guide <span aria-hidden>→</span></Link></div>
                <p className={styles.availability}>Arbor is growing in stages. <Link href="/progress">See which apps are ready.</Link></p>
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
