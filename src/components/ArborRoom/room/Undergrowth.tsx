'use client';

import * as THREE from 'three';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heroState } from '../scroll/heroState';
import { groundHeight, thresholdMask } from './terrain';
import { applyMoss } from './moss';
import { useStoneTexture } from './wallbay/stoneTexture';

/**
 * Ferns and mossy stones: heaped along the banked foot of the wall and
 * between the archway feet, ringing the knoll, and scattered across the open
 * floor. They come up with the room as it builds, so the place grows in
 * rather than being furnished.
 */

function seeded(seed: number) {
  let s = seed | 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
}

/** A clump of arching fronds, each a rachis with tapering leaflets, shaded base to lit tip. */
function makeFernClump(seed: number): THREE.BufferGeometry {
  const rand = seeded(seed);
  const positions: number[] = [];
  const colours: number[] = [];
  const tone = new THREE.Color();
  const fronds = 8;
  const pairs = 18;
  for (let f = 0; f < fronds; f++) {
    const heading = (f / fronds) * Math.PI * 2 + rand() * 0.5;
    const length = 0.85 + rand() * 0.55;
    const lift = 0.95 + rand() * 0.45;
    const ax = Math.cos(heading);
    const az = Math.sin(heading);
    const at = (s: number) =>
      new THREE.Vector3(ax * length * s * 0.92, length * (lift * s - 1.05 * s * s) * 0.85 + 0.04, az * length * s * 0.92);
    for (let k = 0; k < pairs; k++) {
      const s = (k + 0.5) / pairs;
      const base = at(s);
      const ahead = at(Math.min(1, s + 0.03)).sub(base).normalize();
      const sideways = new THREE.Vector3(-az, 0, ax);
      const reach = 0.27 * length * Math.pow(1 - s, 0.8) * Math.min(1, s * 7 + 0.25);
      const width = 0.028 * length * (1 - s * 0.6);
      for (const side of [-1, 1]) {
        const tip = base
          .clone()
          .addScaledVector(sideways, side * reach)
          .addScaledVector(ahead, reach * 0.45)
          .add(new THREE.Vector3(0, -reach * 0.25, 0));
        const a = base.clone().addScaledVector(ahead, -width);
        const b = base.clone().addScaledVector(ahead, width);
        for (const v of [a, b, tip]) positions.push(v.x, v.y, v.z);
        tone.setHSL(0.21 + rand() * 0.03, 0.55, 0.16 + s * 0.16 + rand() * 0.04);
        for (let n = 0; n < 2; n++) colours.push(tone.r * 0.7, tone.g * 0.7, tone.b * 0.7);
        colours.push(tone.r, tone.g, tone.b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A rounded, lumpy boulder. */
function makeBoulder(seed: number): THREE.BufferGeometry {
  const geometry = new THREE.IcosahedronGeometry(1, 4);
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  const positions = geometry.getAttribute('position');
  const p = new THREE.Vector3();
  const uv: number[] = [];
  for (let i = 0; i < positions.count; i++) {
    p.fromBufferAttribute(positions, i);
    const lump =
      1 +
      0.16 * Math.sin(p.x * 2.3 + seed) * Math.sin(p.y * 2.9 + seed * 2) +
      0.09 * Math.sin(p.z * 5.1 + p.x * 3.3 + seed) +
      0.04 * Math.sin(p.y * 11 + p.z * 9);
    p.multiplyScalar(lump);
    p.y *= 0.68;
    positions.setXYZ(i, p.x, p.y, p.z);
  }
  const merged = mergeVertices(geometry, 0.0001);
  const mp = merged.getAttribute('position');
  for (let i = 0; i < mp.count; i++) uv.push(mp.getX(i) * 0.5 + mp.getZ(i) * 0.3, mp.getY(i) * 0.5);
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  merged.computeVertexNormals();
  geometry.dispose();
  return merged;
}

interface Placement {
  matrix: THREE.Matrix4;
  order: number;
}

function place(x: number, z: number, scale: number, yaw: number, sink: number, order: number, squash = 1): Placement {
  const matrix = new THREE.Matrix4().compose(
    new THREE.Vector3(x, groundHeight(x, z) - sink * scale, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)),
    new THREE.Vector3(scale, scale * squash, scale)
  );
  return { matrix, order };
}

/** Is (x, z) clear of the camera's view corridor and the archway thresholds? */
function clearOfPaths(x: number, z: number, maxThreshold: number) {
  if (z > 5 && Math.abs(x) < 7) return false;
  return thresholdMask(x, z) <= maxThreshold;
}

function layout() {
  const rng = seeded(4242);
  const ferns: Placement[] = [];
  const stones: Placement[] = [];
  const polar = (r: number, theta: number): [number, number] => [Math.sin(theta) * r, -Math.cos(theta) * r];

  // Banked against the wall, between and beyond the archways.
  for (let tries = 0; ferns.length < 90 && tries < 900; tries++) {
    const theta = ((rng() * 2 - 1) * 110 * Math.PI) / 180;
    const [x, z] = polar(17.4 + rng() * 2.8, theta);
    if (!clearOfPaths(x, z, 0.45)) continue;
    ferns.push(place(x, z, 1.15 + rng() * 0.85, rng() * 6.3, 0.05, 0.2 + rng() * 0.5));
  }
  // Ringing the knoll.
  for (let i = 0; i < 16; i++) {
    const theta = (i / 16) * Math.PI * 2 + rng() * 0.3;
    const [x, z] = polar(2.4 + rng() * 1.4, theta);
    if (!clearOfPaths(x, z, 1)) continue;
    ferns.push(place(x, z, 0.8 + rng() * 0.5, rng() * 6.3, 0.05, rng() * 0.3));
  }
  // Scattered across the open floor.
  for (let tries = 0; tries < 60 && ferns.length < 132; tries++) {
    const theta = rng() * Math.PI * 2;
    const [x, z] = polar(5 + rng() * 11, theta);
    if (!clearOfPaths(x, z, 0.3)) continue;
    ferns.push(place(x, z, 0.6 + rng() * 0.6, rng() * 6.3, 0.05, 0.3 + rng() * 0.6));
  }

  // Mossy stones settled into the banks and a few on the floor.
  for (let tries = 0; stones.length < 16 && tries < 300; tries++) {
    const theta = ((rng() * 2 - 1) * 108 * Math.PI) / 180;
    const [x, z] = polar(18.2 + rng() * 2, theta);
    if (!clearOfPaths(x, z, 0.35)) continue;
    stones.push(place(x, z, 0.45 + rng() * 0.6, rng() * 6.3, 0.35, rng() * 0.4, 0.9));
  }
  for (let tries = 0; stones.length < 24 && tries < 200; tries++) {
    const theta = rng() * Math.PI * 2;
    const [x, z] = polar(3.6 + rng() * 12, theta);
    if (!clearOfPaths(x, z, 0.2)) continue;
    stones.push(place(x, z, 0.25 + rng() * 0.35, rng() * 6.3, 0.35, 0.1 + rng() * 0.5, 0.85));
  }

  const byOrder = (a: Placement, b: Placement) => a.order - b.order;
  return { ferns: ferns.sort(byOrder).map((p) => p.matrix), stones: stones.sort(byOrder).map((p) => p.matrix) };
}

const smooth = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};

export function Undergrowth() {
  const fernRef = useRef<THREE.InstancedMesh>(null);
  const stoneRef = useRef<THREE.InstancedMesh>(null);
  const { ferns, stones } = useMemo(() => layout(), []);
  const fernGeometry = useMemo(() => makeFernClump(17), []);
  const stoneGeometry = useMemo(() => makeBoulder(3), []);
  const stoneTexture = useStoneTexture(1, 1);

  const fernMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.85,
        side: THREE.DoubleSide,
      }),
    []
  );
  const stoneMaterial = useMemo(
    () =>
      applyMoss(
        new THREE.MeshStandardMaterial({
          color: '#7d8670',
          map: stoneTexture ?? undefined,
          bumpMap: stoneTexture ?? undefined,
          bumpScale: 1.4,
          roughness: 0.92,
        }),
        { amount: 1, low: 2.5 }
      ),
    [stoneTexture]
  );

  useEffect(() => () => {
    fernGeometry.dispose();
    stoneGeometry.dispose();
    fernMaterial.dispose();
  }, [fernGeometry, stoneGeometry, fernMaterial]);
  useEffect(() => () => stoneMaterial.dispose(), [stoneMaterial]);

  useLayoutEffect(() => {
    const set = (mesh: THREE.InstancedMesh | null, list: THREE.Matrix4[]) => {
      if (!mesh) return;
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.count = 0;
    };
    set(fernRef.current, ferns);
    set(stoneRef.current, stones);
  }, [ferns, stones]);

  useFrame(() => {
    const p = heroState.progress;
    if (stoneRef.current) stoneRef.current.count = Math.floor(stones.length * smooth((p - 0.08) / 0.3));
    if (fernRef.current) fernRef.current.count = Math.floor(ferns.length * smooth((p - 0.2) / 0.5));
  });

  return (
    <>
      <instancedMesh ref={stoneRef} args={[stoneGeometry, undefined, stones.length]} material={stoneMaterial} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={fernRef} args={[fernGeometry, undefined, ferns.length]} material={fernMaterial} receiveShadow frustumCulled={false} />
    </>
  );
}
