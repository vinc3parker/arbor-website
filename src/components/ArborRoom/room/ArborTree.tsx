'use client';

import * as THREE from 'three';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { arborApps } from '../data/apps';
import { heroState } from '../scroll/heroState';
import { groundHeight } from './terrain';
import { taperedTube } from './wallbay/rootGeometry';
import { makeLeafShape } from './wallbay/archShape';
import { useBarkTexture } from './barkTexture';
import { applyMoss } from './moss';

/**
 * Arbor itself: a young, gnarled tree on the knoll at the centre of the room.
 * Its buttresses flare toward the eight archways, flowing straight into the
 * floor roots that run out to each one, so the whole room reads as one
 * living thing. Tall enough to anchor the overview, but open, so it frames
 * the archways rather than hiding them. Grows with the intro: trunk, then limbs, then leaves.
 */

const BASE_Y = groundHeight(0, 0);
const SINK = 0.45; // trunk starts below the soil so the flare emerges from it
const TRUNK_H = 3.3;
const BARK_PER_METRE = 1.6;

const BAY_PHI = arborApps.map((a) => {
  const t = (a.angle * Math.PI) / 180;
  return Math.atan2(-Math.cos(t), Math.sin(t)); // trunk-local angle of each bay
});

function seeded(seed: number) {
  let s = seed | 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
}

/** Lean of the trunk's centre line at height fraction t. */
function trunkCentre(t: number): [number, number] {
  return [0.18 * Math.sin(t * 2.6 + 0.4) * t, 0.12 * Math.sin(t * 3.4 + 1.9) * t];
}

function buildTrunk(): THREE.BufferGeometry {
  const rings = 60;
  const radial = 72;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const height = TRUNK_H + SINK;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const y = -SINK + t * height;
    const above = Math.max(0, (y + 0.05) / TRUNK_H);
    const [cx, cz] = trunkCentre(above);
    const core = THREE.MathUtils.lerp(0.58, 0.32, Math.pow(above, 0.7));
    for (let j = 0; j <= radial; j++) {
      const phi = (j / radial) * Math.PI * 2;
      // Buttresses: one toward each archway (feeding its floor root), strong
      // at the soil, gone by chest height.
      let buttress = 0;
      for (const b of BAY_PHI) {
        const d = Math.cos(phi - b);
        buttress = Math.max(buttress, Math.pow(Math.max(0, d), 18));
      }
      // Plus a few toward the open side, so the trunk is rooted all round.
      buttress = Math.max(buttress, 0.7 * Math.pow(Math.max(0, Math.cos(phi * 3 + 0.6)), 10));
      const flare = Math.exp(-Math.max(0, y + 0.1) * 3.2);
      const flutes = 0.06 * Math.sin(phi * 7 + above * 6) + 0.035 * Math.sin(phi * 13 - above * 11);
      const knot = 0.12 * Math.exp(-(((above - 0.55) / 0.07) ** 2)) * Math.pow(Math.max(0, Math.cos(phi - 2.2)), 6);
      const r = core * (1 + flutes + knot) + flare * (0.28 + 0.75 * buttress);
      position.push(cx + Math.cos(phi) * r, BASE_Y + y, cz + Math.sin(phi) * r);
      uv.push((j / radial) * 3, y * BARK_PER_METRE);
    }
  }
  const row = radial + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * row + j;
      const b = a + row;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

interface Crown {
  limbs: THREE.BufferGeometry;
  tips: THREE.Vector3[];
}

function buildCrown(): Crown {
  const rng = seeded(7331);
  const parts: THREE.BufferGeometry[] = [];
  const tips: THREE.Vector3[] = [];
  const topY = BASE_Y + TRUNK_H;
  const [tx, tz] = trunkCentre(1);

  // Main limbs fan out from the top of the trunk, rising and spreading.
  const limbs = 5;
  for (let i = 0; i < limbs; i++) {
    const heading = (i / limbs) * Math.PI * 2 + 0.5 + rng() * 0.5;
    const hx = Math.cos(heading);
    const hz = Math.sin(heading);
    const reach = 1.9 + rng() * 0.9;
    const rise = 1.9 + rng() * 0.9;
    const startY = topY - 0.75 + rng() * 0.5;
    const pts: THREE.Vector3[] = [];
    const steps = 7;
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      const out = reach * Math.pow(f, 0.85);
      const up = rise * Math.sin(f * Math.PI * 0.5) - 0.25 * f * f;
      const wobble = 0.2 * Math.sin(f * 7 + i * 2.3);
      pts.push(new THREE.Vector3(
        tx + hx * out - hz * wobble,
        startY + up,
        tz + hz * out + hx * wobble
      ));
    }
    parts.push(taperedTube(pts, 0.22, 0.045, 60, 10, 1.1, BARK_PER_METRE));
    tips.push(pts[steps]);

    // Two twigs off each limb.
    const curve = new THREE.CatmullRomCurve3(pts);
    for (let s = 0; s < 2; s++) {
      const at = 0.45 + s * 0.2 + rng() * 0.08;
      const start = curve.getPointAt(at);
      const side = s === 0 ? 1 : -1;
      const turn = heading + side * (0.7 + rng() * 0.4);
      const len = 1.1 + rng() * 0.7;
      const twig: THREE.Vector3[] = [];
      for (let k = 0; k <= 4; k++) {
        const f = k / 4;
        twig.push(new THREE.Vector3(
          start.x + Math.cos(turn) * len * f,
          start.y + len * 0.7 * Math.sin(f * 1.4),
          start.z + Math.sin(turn) * len * f
        ));
      }
      parts.push(taperedTube(twig, 0.08, 0.018, 20, 6, 1.1, BARK_PER_METRE));
      tips.push(twig[4]);
    }
  }

  // A short leader carrying on straight up.
  const leader: THREE.Vector3[] = [];
  for (let k = 0; k <= 5; k++) {
    const f = k / 5;
    leader.push(new THREE.Vector3(tx + 0.2 * Math.sin(f * 3), topY - 0.4 + f * 1.9, tz + 0.14 * Math.sin(f * 4 + 1)));
  }
  parts.push(taperedTube(leader, 0.25, 0.04, 30, 10, 1.1, BARK_PER_METRE));
  tips.push(leader[5]);

  const merged = mergeGeometries(parts) ?? parts[0];
  if (merged !== parts[0]) parts.forEach((p) => p.dispose());
  return { limbs: merged, tips };
}

/** Leaf instances clustered around each limb tip, inner leaves first. */
function buildLeafMatrices(tips: THREE.Vector3[]): THREE.Matrix4[] {
  const rng = seeded(911);
  const list: { m: THREE.Matrix4; d: number }[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (const tip of tips) {
    for (let i = 0; i < 58; i++) {
      const spread = 0.85 * Math.cbrt(rng());
      const a = rng() * Math.PI * 2;
      const b = Math.acos(2 * rng() - 1);
      p.set(
        tip.x + Math.sin(b) * Math.cos(a) * spread,
        tip.y + Math.cos(b) * spread * 0.6 + 0.05,
        tip.z + Math.sin(b) * Math.sin(a) * spread
      );
      e.set(rng() * Math.PI, rng() * Math.PI * 2, rng() * Math.PI);
      q.setFromEuler(e);
      const k = 0.7 + rng() * 0.6;
      s.set(k, k, k);
      list.push({ m: new THREE.Matrix4().compose(p, q, s), d: spread + rng() * 0.3 });
    }
  }
  list.sort((x, y) => x.d - y.d);
  return list.map((l) => l.m);
}

const smooth = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};

export function ArborTree() {
  const trunkRef = useRef<THREE.Group>(null);
  const leavesRef = useRef<THREE.InstancedMesh>(null);

  const { trunk, limbs, leafMatrices, leaf } = useMemo(() => {
    const trunk = buildTrunk();
    const { limbs, tips } = buildCrown();
    const leaf = new THREE.ShapeGeometry(makeLeafShape(0.2, 0.095), 3);
    return { trunk, limbs, leafMatrices: buildLeafMatrices(tips), leaf };
  }, []);

  useEffect(() => () => {
    trunk.dispose();
    limbs.dispose();
    leaf.dispose();
  }, [trunk, limbs, leaf]);

  const bark = useBarkTexture(1, 1);
  const barkMaterial = useMemo(
    () =>
      applyMoss(
        new THREE.MeshStandardMaterial({
          color: bark ? '#b9a688' : '#4a3a2a',
          map: bark,
          bumpMap: bark,
          bumpScale: 1.6,
          roughness: 0.95,
          metalness: 0,
        }),
        { amount: 0.9, low: BASE_Y + 1.2 }
      ),
    [bark]
  );
  useEffect(() => () => barkMaterial.dispose(), [barkMaterial]);

  // Leaves carry a faint warm light of their own: the tree is the room's heart.
  const leafMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#41602a',
        emissive: '#a07c2c',
        emissiveIntensity: 0.16,
        roughness: 0.7,
        side: THREE.DoubleSide,
      }),
    []
  );
  useEffect(() => () => leafMaterial.dispose(), [leafMaterial]);

  useLayoutEffect(() => {
    const mesh = leavesRef.current;
    if (!mesh) return;
    leafMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = 0;
  }, [leafMatrices]);

  useFrame(() => {
    const p = heroState.progress;
    const grow = smooth((p - 0.03) / 0.37);
    if (trunkRef.current) {
      // Rises out of the knoll, thickening as it goes.
      const w = 0.4 + 0.6 * grow;
      trunkRef.current.scale.set(w, Math.max(grow, 0.001), w);
    }
    const limbGrow = smooth((p - 0.22) / 0.33);
    const total = limbs.index ? limbs.index.count : 0;
    limbs.setDrawRange(0, Math.floor((total * limbGrow) / 3) * 3);
    if (leavesRef.current) {
      leavesRef.current.count = Math.floor(leafMatrices.length * smooth((p - 0.4) / 0.35));
    }
  });

  return (
    // Scaled about the trunk's base in the soil so it grows up out of the knoll.
    <group>
      <group ref={trunkRef} position={[0, BASE_Y - SINK, 0]}>
        <mesh position={[0, -(BASE_Y - SINK), 0]} geometry={trunk} material={barkMaterial} castShadow receiveShadow />
      </group>
      <mesh geometry={limbs} material={barkMaterial} castShadow receiveShadow />
      <instancedMesh
        ref={leavesRef}
        args={[leaf, leafMaterial, leafMatrices.length]}
        castShadow
        frustumCulled={false}
      />
    </group>
  );
}
