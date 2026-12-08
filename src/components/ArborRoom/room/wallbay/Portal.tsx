'use client';

import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { PortalSurface } from './PortalSurface';
import { heroState, portalGlow } from '../../scroll/heroState';
import { arborApps, type ArborApp } from '../../data/apps';
import type { RevealRef } from '../../scroll/reveals';

interface PortalProps {
  app: ArborApp;
  revealRef: RevealRef;
}

/**
 * The luminous veil recessed into the wall's thickness, plus the restrained
 * accent light it spills onto the stone. Clicking the archway you're facing
 * begins the dolly-and-fade into the app's own page; clicking another walks
 * you over to it.
 */
export function Portal({ app, revealRef }: PortalProps) {
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    if (lightRef.current) {
      // Spill matches the veil: it only lights once the roots are climbing.
      const r = portalGlow(revealRef.value);
      const hovered = heroState.hovered?.id === app.id;
      lightRef.current.intensity = r * (hovered ? 4.2 : 2.6);
    }
  });

  // Live once the visitor has walked in and stands before the archways.
  // The archway in front of you opens; any other one you click, you walk to.
  // Taps work the same on touch screens.
  const interactive = () =>
    heroState.standing && revealRef.value > 0.6 && !heroState.transition;
  const index = arborApps.findIndex((a) => a.id === app.id);

  return (
    <group>
      <PortalSurface
        color={app.colour}
        seed={app.angle}
        revealRef={revealRef}
        position={[0, 0.06, -0.35]}
        appId={app.id}
      />

      {/* Invisible hit surface across the opening */}
      <mesh
        position={[0, 0, 0.1]}
        onPointerOver={(e) => {
          if (!interactive()) return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          // A swipe that happens to end on an archway isn't a click.
          if (!interactive() || e.delta > 8) return;
          e.stopPropagation();
          if (heroState.focus === index) {
            heroState.select?.(app);
            document.body.style.cursor = '';
          } else {
            heroState.goTo?.(index);
          }
        }}
      >
        <planeGeometry args={[2.1, 6.1]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* Coloured spill onto the reveal and nearby floor */}
      <pointLight
        ref={lightRef}
        position={[0, -0.6, 0.9]}
        color={app.colour}
        intensity={0}
        distance={11}
        decay={2}
      />
    </group>
  );
}
