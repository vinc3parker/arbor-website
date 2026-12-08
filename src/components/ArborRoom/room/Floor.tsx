'use client';

import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
import { useWoodlandTexture } from '@/components/home/woodlandMaterials';
import { FLOOR_RADIUS } from './constants';
import { groundHeight, wallProximity } from './terrain';
import { applyMoss, chainShader } from './moss';

/**
 * The room's floor is the same forest ground as the home page's trail (same
 * photo texture, tint and bump), shaped by the room's terrain: a knoll at the
 * centre where the tree grows, a gentle swell, and earth banked against the
 * wall. Moss gathers in patches and thickens toward the damp foot of the wall.
 * It runs well past the wall so there's never an edge to see.
 */
const TEXTURE_METRES = 2.2;

/** Driven by the completion pulse: a ring of light racing across the ground. */
export const floorPulse = {
  uPulseRadius: { value: -1 },
  uPulseAlpha: { value: 0 },
  /** 0..1 flash of the tree's heart light as the pulse leaves it. */
  flash: 0,
};

function buildTerrain(): THREE.BufferGeometry {
  // Polar grid: dense near the centre (knoll, roots), still fine at the wall.
  const rings = 120;
  const segments = 220;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rings; i++) {
    const r = FLOOR_RADIUS * Math.pow(i / rings, 1.35);
    for (let j = 0; j <= segments; j++) {
      const a = (j / segments) * Math.PI * 2;
      const x = Math.sin(a) * r;
      const z = -Math.cos(a) * r;
      positions.push(x, groundHeight(x, z), z);
      uvs.push(x / TEXTURE_METRES, z / TEXTURE_METRES);
    }
  }
  const row = segments + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segments; j++) {
      const a = i * row + j;
      const b = a + row;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();

  // Darker, damper soil at the foot of the wall (vertex colour).
  const colours: number[] = [];
  for (let k = 0; k < positions.length; k += 3) {
    const shade = 1 - 0.35 * wallProximity(positions[k], positions[k + 2]);
    colours.push(shade, shade, shade);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geometry;
}

export function Floor() {
  const ground = useWoodlandTexture('ground', 1, 1);
  const geometry = useMemo(() => buildTerrain(), []);

  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      map: ground,
      bumpMap: ground,
      bumpScale: 0.055,
      color: '#ddc8a3',
      vertexColors: true,
      roughness: 1,
      metalness: 0,
    });
    applyMoss(m, { ground: true, amount: 0.85, color: '#55622a' });
    // The completion pulse: a warm band of light following the ground's shape.
    chainShader(m, 'floor-pulse', (shader) => {
      shader.uniforms.uPulseRadius = floorPulse.uPulseRadius;
      shader.uniforms.uPulseAlpha = floorPulse.uPulseAlpha;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uPulseRadius;\nuniform float uPulseAlpha;')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          {
            float pulseR = length(vMossPos.xz);
            float band = exp(-pow((pulseR - uPulseRadius) / 0.45, 2.0));
            totalEmissiveRadiance += vec3(1.0, 0.86, 0.6) * band * uPulseAlpha * 2.2;
          }`
        );
    });
    return m;
  }, [ground]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  return <mesh geometry={geometry} material={material} receiveShadow />;
}
