'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { heroState, WALK_IN_SECONDS } from '../scroll/heroState';
import { arborApps } from '../data/apps';
import { WALL_APOTHEM, BAY_ORIGIN_Y } from '../room/constants';
import { groundHeight } from '../room/terrain';

/**
 * The visitor's eyes.
 *
 * 1. Overview: while the room builds, they stand on the open side of the
 *    floor looking across the tree at the whole wall of archways.
 * 2. Walk in: once it's built, they walk straight ahead, brushing past the
 *    tree, and come to stand between it and the wall, the tree at their
 *    back, facing one archway.
 * 3. Standing: stepping left or right walks them along that circle to the
 *    next archway, turning to face it. Clicking the archway in front of them
 *    dollies through it.
 */

const STAND_RADIUS = 6.5; // between the tree (~2 m canopy) and the wall (20.5)
const EYE_HEIGHT = 1.85;
const LOOK_Y = 5.7; // above the arch's middle, so the crown sits inside the frame
/** One archway to the next. Longer walks (a dot tapped further along, or
 *  wrapping from one end of the wall to the other) take a little longer, not
 *  proportionally longer, so they read as a quick sweep. */
const STEP_SECONDS = 0.75;
const stepDuration = (stride: number) => STEP_SECONDS * (1 + 0.14 * Math.max(stride - 1, 0));
const SWIPE_PX = 40;
const TRANSITION_SECONDS = 1.15;
const DESKTOP_REFERENCE_ASPECT = 16 / 9;

const smooth = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};
const smoother = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * c * (c * (c * 6 - 15) + 10);
};

const angleOf = (index: number) => (arborApps[index].angle * Math.PI) / 180;

/** Where you stand to face the archway at angle a, and what you look at. */
function standPose(a: number, radius: number, pos: THREE.Vector3, look: THREE.Vector3) {
  const x = Math.sin(a) * radius;
  const z = -Math.cos(a) * radius;
  pos.set(x, groundHeight(x, z) + EYE_HEIGHT, z);
  look.set(Math.sin(a) * WALL_APOTHEM, LOOK_Y, -Math.cos(a) * WALL_APOTHEM);
}

export function CameraRig() {
  const { camera, gl } = useThree();

  const dragging = useRef(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const pointer = useRef(new THREE.Vector2());
  const parallax = useRef(new THREE.Vector2());

  // The current step between archways: from angle → to angle.
  const step = useRef({ from: angleOf(heroState.focus), to: angleOf(heroState.focus), start: -1e9, duration: STEP_SECONDS });
  const lastFocus = useRef(heroState.focus);

  const overPos = useRef(new THREE.Vector3());
  const overLook = useRef(new THREE.Vector3());
  const pos = useRef(new THREE.Vector3());
  const look = useRef(new THREE.Vector3());
  const tmpPos = useRef(new THREE.Vector3());
  const tmpLook = useRef(new THREE.Vector3());

  useEffect(() => {
    const query = window.matchMedia('(pointer: coarse), (max-width: 768px)');
    const syncPointer = () => {
      heroState.isMobile = query.matches;
    };
    syncPointer();
    query.addEventListener('change', syncPointer);

    const el = gl.domElement;
    const onDown = (e: PointerEvent) => {
      dragging.current = true;
      startX.current = e.clientX;
      startY.current = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      pointer.current.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      );
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging.current) return;
      dragging.current = false;
      const dx = e.clientX - startX.current;
      const dy = e.clientY - startY.current;
      // A sideways swipe walks to the neighbouring archway: drag the world
      // right to bring the archway on your left into view.
      if (heroState.standing && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.2) {
        heroState.goTo?.(heroState.focus + (dx > 0 ? -1 : 1));
      }
    };
    const onCancel = () => {
      dragging.current = false;
    };

    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      query.removeEventListener('change', syncPointer);
      document.body.style.cursor = '';
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [gl]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const now = performance.now();
    const p = heroState.progress;

    // --- 1. overview, eased forward as the room wakes ---------------------
    const wake = smooth(p / 0.45);
    const baseY = 1.95 + 0.35 * wake;
    const baseZ = 16.4 - 2.0 * wake;
    const aspect = camera instanceof THREE.PerspectiveCamera ? camera.aspect : DESKTOP_REFERENCE_ASPECT;
    // Wider than 16:9 shows more wall at a fixed vertical FOV, so move in a
    // little to keep the eight arches spanning the screen.
    const fullWidthScale = DESKTOP_REFERENCE_ASPECT / Math.max(aspect, DESKTOP_REFERENCE_ASPECT);
    const distanceScale = THREE.MathUtils.lerp(1, fullWidthScale, 0.55);
    const framedZ = (baseZ + WALL_APOTHEM) * distanceScale - WALL_APOTHEM;
    overPos.current.set(0, baseY, framedZ);
    overLook.current.set(0, 4.1 + (1 - distanceScale) * 5, -20);

    // --- 3. standing: step along the circle between archways --------------
    if (heroState.focus !== lastFocus.current) {
      const s = step.current;
      const t = smoother((now - s.start) / 1000 / s.duration);
      // Start from wherever we are, even mid-step.
      s.from = THREE.MathUtils.lerp(s.from, s.to, t);
      s.to = angleOf(heroState.focus);
      s.start = now;
      s.duration = stepDuration(Math.abs(s.to - s.from) / ((16 * Math.PI) / 180));
      lastFocus.current = heroState.focus;
    }
    const s = step.current;
    const st = Math.min((now - s.start) / 1000 / s.duration, 1);
    const stepT = smoother(st);
    const moving = Math.sin(Math.PI * st);
    const standAngle = THREE.MathUtils.lerp(s.from, s.to, stepT);
    // Ease back a touch mid-step (you take in more of the wall as you pass),
    // with a soft footfall bob.
    const stride = Math.abs(s.to - s.from) / ((16 * Math.PI) / 180);
    standPose(standAngle, STAND_RADIUS - 0.9 * moving * Math.min(stride, 1.5), tmpPos.current, tmpLook.current);
    tmpPos.current.y += 0.045 * Math.sin(st * Math.PI * 4) * moving;

    // --- 2. the walk in: straight ahead, brushing past the tree ----------
    const walkRaw = heroState.walkStart === -Infinity
      ? 1
      : heroState.walkStart < 0
        ? 0
        : Math.min((now - heroState.walkStart) / 1000 / WALK_IN_SECONDS, 1);
    const walkT = smoother(walkRaw);

    if (walkRaw <= 0) {
      pos.current.copy(overPos.current);
      look.current.copy(overLook.current);
    } else if (walkRaw >= 1) {
      pos.current.copy(tmpPos.current);
      look.current.copy(tmpLook.current);
    } else {
      // Walk forward and pass close by the trunk on the side of the archway
      // you're heading for, then ease to a stop in front of it.
      const side = Math.sin(standAngle) > 0 ? 1 : -1;
      const path = new THREE.CatmullRomCurve3([
        overPos.current.clone(),
        new THREE.Vector3(side * 1.1, 0, 6),
        new THREE.Vector3(side * 2.15, 0, 0),
        new THREE.Vector3((side * 2.15 + tmpPos.current.x) / 2, 0, tmpPos.current.z / 2),
        tmpPos.current.clone(),
      ], false, 'centripetal');
      path.getPointAt(walkT, pos.current);
      const y = THREE.MathUtils.lerp(overPos.current.y, tmpPos.current.y, walkT);
      pos.current.y = Math.max(y, groundHeight(pos.current.x, pos.current.z) + EYE_HEIGHT - 0.1)
        + 0.04 * Math.sin(walkRaw * Math.PI * 8) * Math.sin(Math.PI * walkRaw);
      // Eyes stay on the wall ahead, with a glance at the tree as you pass it.
      look.current.copy(overLook.current).lerp(tmpLook.current, smooth(walkRaw * 1.15));
      look.current.x -= side * 3 * Math.sin(Math.PI * walkRaw) ** 2;
    }

    // Desktop: the gaze drifts a little with the pointer, so the scene feels
    // alive while you stand still.
    if (!heroState.isMobile && walkT >= 1) {
      parallax.current.lerp(pointer.current, 1 - Math.exp(-dt * 2.5));
      const side = new THREE.Vector3(-Math.cos(standAngle), 0, -Math.sin(standAngle));
      look.current.addScaledVector(side, -parallax.current.x * 1.2);
      look.current.y += parallax.current.y * 0.7;
    }

    // --- entering an archway ----------------------------------------------
    const tr = heroState.transition;
    if (tr) {
      const t = smooth((now - tr.startedAt) / 1000 / TRANSITION_SECONDS);
      const radians = (tr.app.angle * Math.PI) / 180;
      const bx = Math.sin(radians) * WALL_APOTHEM;
      const bz = -Math.cos(radians) * WALL_APOTHEM;
      const dest = new THREE.Vector3(bx, BAY_ORIGIN_Y - 1.2, bz)
        .sub(pos.current)
        .multiplyScalar(0.72)
        .add(pos.current);
      pos.current.lerp(dest, t);
      look.current.lerp(new THREE.Vector3(bx, BAY_ORIGIN_Y, bz), t);
    }

    camera.position.copy(pos.current);
    camera.lookAt(look.current);
  });

  return null;
}
