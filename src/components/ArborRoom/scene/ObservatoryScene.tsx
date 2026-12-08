'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { loadBark } from '../room/barkTexture';
import { Floor, floorPulse } from '../room/Floor';
import { ArborTree } from '../room/ArborTree';
import { Undergrowth } from '../room/Undergrowth';
import { WallBay } from '../room/wallbay/WallBay';
import { BrickWall } from '../room/BrickWall';
import { buildUniforms } from '../room/buildReveal';
import { StarrySky } from './StarrySky';
import { RootRun } from '../room/RootRun';
import { arborApps, type ArborApp } from '../data/apps';
import { revealRefs, revealRank } from '../scroll/reveals';
import { heroState, portalReveal, buildLevel } from '../scroll/heroState';
import { ObservatoryLights } from './ObservatoryLights';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';

/**
 * A one-shot flare that marks the build finishing: the tree's heart flashes
 * (see ObservatoryLights), then a ring of light races out across the ground to
 * the foot of the wall, following the terrain. Time-based (not scrubbed) so it
 * reads as a quick burst, and it only fires when the intro completes live —
 * arriving pre-completed never triggers it, because progress is already 1 and
 * never crosses the threshold from below.
 */
const PULSE_TRIGGER = 0.85;
const PULSE_SECONDS = 1.1;

function CompletionPulse() {
  const startRef = useRef(-1);
  const lastP = useRef(0);
  const primed = useRef(false);

  useFrame(({ clock }) => {
    const p = heroState.progress;
    const now = clock.getElapsedTime();
    if (!primed.current) {
      primed.current = true;
      lastP.current = p;
    } else {
      if (lastP.current < PULSE_TRIGGER && p >= PULSE_TRIGGER && startRef.current < 0) {
        startRef.current = now;
      }
      lastP.current = p;
    }
    const t = startRef.current < 0 ? -1 : (now - startRef.current) / PULSE_SECONDS;
    const show = t >= 0 && t < 1;
    const ease = t <= 0 ? 0 : t * (2 - t);
    floorPulse.uPulseRadius.value = show ? 0.8 + ease * 19 : -1;
    floorPulse.uPulseAlpha.value = show ? Math.sin(t * Math.PI) : 0;
    floorPulse.flash = show ? Math.max(0, 1 - t * 2) : 0;
  });
  return null;
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Holds the intro until the room can play without stutter: the bark has
 * arrived (roots and tree rebuild their materials around it), and every
 * shader has been compiled up front rather than mid-animation.
 */
function Warmup({ onReady }: { onReady?: () => void }) {
  const { gl, scene, camera } = useThree();
  const done = useRef(onReady);
  useEffect(() => {
    done.current = onReady;
  }, [onReady]);
  useEffect(() => {
    let live = true;
    (async () => {
      await loadBark().catch(() => null);
      // Let texture-dependent materials re-render before compiling them.
      await nextFrame();
      await nextFrame();
      try {
        await gl.compileAsync(scene, camera);
      } catch {
        // Compiling up front is an optimisation; the room still plays without it.
      }
      // One drawn frame so the effect passes are built too.
      await nextFrame();
      await nextFrame();
      if (live) done.current?.();
    })();
    return () => {
      live = false;
    };
  }, [gl, scene, camera]);
  return null;
}

/** Writes each bay's 0..1 reveal once per frame from the scroll progress. */
function RevealDriver() {
  useFrame(() => {
    const p = heroState.progress;
    for (const app of arborApps) {
      revealRefs.get(app.id)!.value = portalReveal(p, revealRank(app));
    }
    // Raise the brick "build line" as the room assembles from the ground up.
    buildUniforms.uBuild.value = buildLevel(p);
  });
  return null;
}

export function ObservatoryScene({
  statuses,
  onReady,
}: {
  statuses?: Record<string, ArborApp['status']>;
  /** Called once assets are in and shaders compiled. */
  onReady?: () => void;
}) {
  // Admin-managed status overrides how grown each portal's plant looks.
  const withStatus = (app: ArborApp): ArborApp =>
    statuses?.[app.id] ? { ...app, status: statuses[app.id] } : app;

  return (
    <>
      {/* Forest night, the same deep green the home journey opens on. */}
      <color attach="background" args={["#0d1712"]} />
      {/* Lets the top of the walls dissolve into darkness overhead; the
          portal shaders ignore fog so the veils stay clear. */}
      <fog attach="fog" args={["#0f1a14", 24, 50]} />

      <RevealDriver />
      <ObservatoryLights />

      <StarrySky />

      <BrickWall />
      {arborApps.map((app) => (
        <WallBay key={app.id} app={withStatus(app)} />
      ))}

      {arborApps.map((app) => (
        <RootRun key={app.id} app={withStatus(app)} revealRef={revealRefs.get(app.id)!} />
      ))}

      <Floor />

      <ArborTree />
      <Undergrowth />

      <CompletionPulse />

      <CameraRig />

      <Effects />

      <Warmup onReady={onReady} />
    </>
  );
}
