import * as THREE from 'three';

type Shader = THREE.WebGLProgramParametersWithUniforms;

/**
 * Layers another onBeforeCompile on top of whatever the material already has
 * (the build reveal, the brick fall-in, root glow), so effects stack instead of
 * replacing each other. Idempotent per key: shared module materials and
 * Strict Mode's double effects can call it twice safely.
 */
export function chainShader<T extends THREE.Material>(material: T, key: string, hook: (shader: Shader) => void): T {
  const applied: string[] = (material.userData.chained ??= []);
  if (applied.includes(key)) return material;
  applied.push(key);
  const previous = material.onBeforeCompile;
  const previousKey = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    hook(shader);
  };
  material.customProgramCacheKey = () => `${previousKey}|${key}`;
  material.needsUpdate = true;
  return material;
}

const MOSS_COMMON = /* glsl */ `
  varying vec3 vMossPos;
  uniform vec3 uMossColor;
  uniform float uMossAmount;
  float mossHash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float mossNoise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(mossHash(i), mossHash(i + vec3(1, 0, 0)), f.x), mix(mossHash(i + vec3(0, 1, 0)), mossHash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(mossHash(i + vec3(0, 0, 1)), mossHash(i + vec3(1, 0, 1)), f.x), mix(mossHash(i + vec3(0, 1, 1)), mossHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }`;

/** Carries the world position through for any later fragment hook (moss, floor glow). */
export function withWorldPos(shader: Shader) {
  if (shader.vertexShader.includes('vMossPos =')) return;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vMossPos;')
    .replace(
      '#include <fog_vertex>',
      `#include <fog_vertex>
      {
        vec4 mossPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mossPosition = instanceMatrix * mossPosition;
        #endif
        vMossPos = (modelMatrix * mossPosition).xyz;
      }`
    );
}

interface MossOptions {
  amount?: number;
  color?: string;
  /** Broken patches for open ground, instead of upward faces + low down. */
  ground?: boolean;
  /** Height (world) below which stone and bark gather the most moss. */
  low?: number;
}

/**
 * Grows moss over a lit material: on upward faces and low down for stone and
 * bark (where damp collects), or in broken patches on open ground.
 */
export function applyMoss<T extends THREE.MeshStandardMaterial>(
  material: T,
  { amount = 1, color = '#6f7d2a', ground = false, low = 3 }: MossOptions = {}
): T {
  return chainShader(material, `moss-${ground ? 'g' : 's'}-${low}`, (shader) => {
    shader.uniforms.uMossColor = { value: new THREE.Color(color) };
    shader.uniforms.uMossAmount = { value: amount };
    withWorldPos(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${MOSS_COMMON}`)
      .replace(
        '#include <emissivemap_fragment>',
        `{
          vec3 mossNormal = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          float mossField = mossNoise(vMossPos * .45) * .6 + mossNoise(vMossPos * 2.1) * .4;
          ${ground
            ? 'float mossCover = smoothstep(.5, .72, mossField);'
            : `float mossCover = smoothstep(.45, .85, mossNormal.y * .7 + mossField * .7 + (1.0 - smoothstep(0.0, ${low.toFixed(2)}, vMossPos.y)) * .35 - .2);`}
          vec3 mossTone = uMossColor * (.5 + 1.1 * dot(diffuseColor.rgb, vec3(.333)));
          diffuseColor.rgb = mix(diffuseColor.rgb, mossTone, mossCover * uMossAmount);
        }
        #include <emissivemap_fragment>`
      );
  });
}
