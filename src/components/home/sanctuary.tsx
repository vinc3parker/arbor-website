import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BackSide, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, BufferGeometry, InstancedMesh,
  MeshStandardMaterial, Object3D, RepeatWrapping, ShaderMaterial, SRGBColorSpace, TubeGeometry, Vector3, WebGLRenderer,
} from "three";
import { ARCH_SPAN, ARCH_Z, CAMERA_START, groundHeight, POND_Z, pondX, roadHalfWidth, roadX } from "./journeyConfig";
import { applyMoss, useWoodlandTexture } from "./woodlandMaterials";
import { makeBoulder, makeFernClump, makeLimb, weatherRoot } from "./treeGeometry";

export { ARCH_Z };


/** Shadows are baked once (autoUpdate is off), so anything that moves instances asks for a fresh pass. */
function refreshShadows(renderer: WebGLRenderer) { renderer.shadowMap.needsUpdate = true; }
/** Where the low sun sits: ahead of the walker, a little left and above the arch. */
export const SUN_DIRECTION = new Vector3(-.26, .2, -1).normalize();

function sequence(seed: number) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
}

type Limb = { points: number[][]; girth: (t: number) => number; seed: number };

/**
 * The arch is one old tree, not two: a dominant trunk climbs out of the left knoll and arcs over the path,
 * and a slimmer stem from the right knoll leans in and fuses with it. Limbs fan up into a crown that joins
 * the canopy, and roots spill down the knolls toward the path.
 */
const ARCH_LIMBS: Limb[] = [
  { seed: 1.3, girth: t => 1.45 * (1 - .5 * t) + 1.5 * Math.exp(-t * 13), points: [
    [-6.6, -.6, .4], [-6, 2.4, .1], [-5.6, 4.8, -.2], [-4.8, 7, 0], [-3.2, 8.7, .2], [-1, 9.6, 0], [1.2, 10.2, -.2], [2.8, 11.6, -.4], [3.6, 14.2, -.6], [3.4, 18, -.8],
  ] },
  { seed: 4.1, girth: t => .95 * (1 - .45 * t) + 1.05 * Math.exp(-t * 12), points: [
    [6.2, -.6, -.4], [5.6, 2.2, 0], [5.2, 4.4, .2], [4.6, 6.4, .1], [3.7, 8.2, -.1], [2.6, 9.6, -.2], [2, 10.7, -.3],
  ] },
  { seed: 7.7, girth: t => .62 * (1 - .75 * t) + .05, points: [[-3.6, 8, .1], [-5.2, 10.2, .6], [-6.6, 12.6, 1.4], [-7.4, 15.4, 2.2]] },
  { seed: 9.2, girth: t => .5 * (1 - .8 * t) + .05, points: [[-1.4, 9.6, -.1], [-1.9, 12.2, -1], [-1.4, 15.6, -2], [-.6, 18, -2.6]] },
  { seed: 2.9, girth: t => .5 * (1 - .8 * t) + .05, points: [[3.4, 12.6, -.5], [5.6, 14.3, .4], [7.4, 16.6, 1.2]] },
];

export function TreeArch() {
  const bark = useWoodlandTexture("bark", 6, 2.2, Math.PI / 2);
  const rootBark = useWoodlandTexture("bark", 2, 1, Math.PI / 2);
  const leaves = useWoodlandTexture("leaves");
  const ivy = useRef<InstancedMesh>(null), crown = useRef<InstancedMesh>(null);
  const { gl, invalidate } = useThree();
  const x0 = roadX(ARCH_Z);
  const limbs = useMemo(() => ARCH_LIMBS.map(limb => {
    const curve = new CatmullRomCurve3(limb.points.map(([x, y, z]) => new Vector3(x, y, z)));
    return { curve, geometry: makeLimb(curve, limb.girth, limb.seed) };
  }), []);
  const roots = useMemo(() => {
    const rand = sequence(77);
    // Each root leaves the trunk, runs down over its knoll and dives into the floor, tracing the ground as it goes.
    return [-1, 1].flatMap(side => Array.from({ length: 7 }, (_, i) => {
      const heading = (side < 0 ? 0 : Math.PI) + (i / 6 - .5) * 2.6 + (rand() - .5) * .3;
      const baseX = side * (ARCH_SPAN + .9), reach = 3.2 + rand() * 3.4;
      const points = [0, .3, .6, 1].map((t, k) => {
        const x = baseX + Math.cos(heading) * (.9 + reach * t), z = Math.sin(heading) * (.9 + reach * t) * 1.2;
        const lift = [2.4 - rand() * .5, .55, .22, -.18][k];
        return new Vector3(x, groundHeight(x0 + x, ARCH_Z + z) + lift, z);
      });
      return weatherRoot(new TubeGeometry(new CatmullRomCurve3(points), 44, (.62 - i * .04) * (side < 0 ? 1.15 : .9), 18, false), i + side * 7);
    }));
  }, [x0]);
  const materials = useMemo(() => ({
    bark: applyMoss(new MeshStandardMaterial({ map: bark, bumpMap: bark, bumpScale: .22, color: "#cfa67a", roughness: 1 }), { amount: .6 }),
    roots: applyMoss(new MeshStandardMaterial({ map: rootBark, bumpMap: rootBark, bumpScale: .12, color: "#b8966c", roughness: 1 }), { amount: .85 }),
    ivy: new MeshStandardMaterial({ map: leaves, alphaTest: .6, side: DoubleSide, color: "#b4bf5c", emissive: "#7d7414", emissiveMap: leaves, emissiveIntensity: .55, roughness: .9 }),
    crown: new MeshStandardMaterial({ map: leaves, alphaTest: .62, side: DoubleSide, color: "#e3dc98", emissive: "#8a7a1c", emissiveMap: leaves, emissiveIntensity: .65, roughness: .95 }),
  }), [bark, rootBark, leaves]);
  const ivyCount = 460, crownCount = 760;
  useEffect(() => {
    const rand = sequence(911), dummy = new Object3D(), point = new Vector3();
    const hang = ivy.current, canopy = crown.current;
    if (!hang || !canopy) return;
    let n = 0;
    for (let strand = 0; strand < 40 && n < ivyCount; strand++) {
      limbs[strand % 3 === 2 ? 1 : 0].curve.getPointAt(.32 + rand() * .3, point);
      const length = .8 + rand() * 3.6, sway = (rand() - .5) * .6;
      for (let k = 0; k * .22 < length && n < ivyCount; k++, n++) {
        dummy.position.set(point.x + sway * k * .05 + (rand() - .5) * .25, point.y - .9 - k * .22, point.z + (rand() - .5) * 1.4);
        dummy.rotation.set((rand() - .5) * 1.2, rand() * 6.28, (rand() - .5) * 1.2);
        const size = .3 + rand() * .22;
        dummy.scale.set(size, size, size);
        dummy.updateMatrix(); hang.setMatrixAt(n, dummy.matrix);
      }
    }
    hang.count = n;
    // Leaves gather round the ends of the limbs and the top of the arch, thickening into a canopy.
    for (let i = 0; i < crownCount; i++) {
      const limb = limbs[2 + (i % 3)], t = .35 + Math.pow(rand(), .6) * .65;
      if (i % 4 === 0) limbs[0].curve.getPointAt(.62 + rand() * .38, point); else limb.curve.getPointAt(t, point);
      const radius = 1 + rand() * 3, angle = rand() * Math.PI * 2;
      dummy.position.set(point.x + Math.cos(angle) * radius, point.y + (rand() - .3) * 2.2, point.z + Math.sin(angle) * radius);
      dummy.rotation.set((rand() - .5) * 1.8, angle, (rand() - .5) * .9);
      dummy.scale.set(2.2 + rand() * 2.2, 1.6 + rand() * 1.4, 1);
      dummy.updateMatrix(); canopy.setMatrixAt(i, dummy.matrix);
    }
    [hang, canopy].forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; });
    refreshShadows(gl);
    invalidate();
  }, [limbs, gl, invalidate]);
  useEffect(() => () => {
    limbs.forEach(limb => limb.geometry.dispose()); roots.forEach(r => r.dispose());
    Object.values(materials).forEach(m => m.dispose());
  }, [limbs, roots, materials]);
  return <group position={[x0, 0, ARCH_Z]}>
    {limbs.map((limb, i) => <mesh key={i} geometry={limb.geometry} material={materials.bark} castShadow receiveShadow />)}
    {roots.map((root, i) => <mesh key={i} geometry={root} material={materials.roots} castShadow receiveShadow />)}
    <instancedMesh ref={ivy} args={[undefined, materials.ivy, ivyCount]} frustumCulled={false} castShadow><planeGeometry args={[1, .8]} /></instancedMesh>
    <instancedMesh ref={crown} args={[undefined, materials.crown, crownCount]} frustumCulled={false} castShadow><planeGeometry args={[1, .7]} /></instancedMesh>
  </group>;
}

/** A warm, hazy sky with a low sun that blooms through the canopy. */
export function SanctuarySky() {
  const material = useMemo(() => new ShaderMaterial({
    uniforms: {
      uSun: { value: SUN_DIRECTION.clone() },
      uHorizon: { value: new Color("#f4dfa8") }, uZenith: { value: new Color("#efe2bd") }, uLow: { value: new Color("#c9b47a") },
    },
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSun; uniform vec3 uHorizon; uniform vec3 uZenith; uniform vec3 uLow;
      varying vec3 vWorld;
      void main() {
        vec3 dir = normalize(vWorld - cameraPosition);
        float h = dir.y;
        vec3 sky = h > 0.0 ? mix(uHorizon, uZenith, smoothstep(.0, .55, h)) : mix(uHorizon, uLow, smoothstep(.0, .25, -h));
        float facing = max(dot(dir, uSun), 0.0);
        sky += vec3(1.0, .82, .5) * (pow(facing, 6.0) * .35 + pow(facing, 40.0) * .9 + pow(facing, 600.0) * 4.0);
        gl_FragColor = vec4(sky, 1.0);
      }`,
    side: BackSide, depthWrite: false, fog: false,
  }), []);
  useEffect(() => () => material.dispose(), [material]);
  return <mesh position={[0, 0, -15]} material={material} renderOrder={-10}><sphereGeometry args={[210, 48, 24]} /></mesh>;
}

function treeline(seed: number, conifers: number) {
  const canvas = document.createElement("canvas"); canvas.width = 2048; canvas.height = 256;
  const ctx = canvas.getContext("2d")!, rand = sequence(seed);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 236, 2048, 20);
  for (let i = 0; i < 150; i++) {
    const x = rand() * 2048, conifer = rand() < conifers;
    if (conifer) {
      const h = 90 + rand() * 150, w = h * (.22 + rand() * .1);
      for (let tier = 0; tier < 5; tier++) {
        const top = 256 - h + tier * h * .17, bottom = top + h * .34;
        const half = w * (.35 + tier * .16);
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + half, bottom); ctx.lineTo(x - half, bottom); ctx.closePath(); ctx.fill();
      }
      ctx.fillRect(x - 2, 256 - h * .3, 4, h * .3);
    } else {
      const h = 60 + rand() * 110, r = h * (.28 + rand() * .14);
      for (let blob = 0; blob < 6; blob++) {
        ctx.beginPath();
        ctx.arc(x + (rand() - .5) * r * 1.3, 256 - h + r + rand() * h * .35, r * (.55 + rand() * .5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillRect(x - 3, 256 - h * .45, 6, h * .45);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping; texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Rings of tree silhouettes fading into the haze, so the woods never end in flat fog. */
export function DistantForest() {
  const layers = useMemo(() => [
    { radius: 120, height: 44, color: "#d7c38e", seed: 71, conifers: .75, repeat: 3, opacity: .9 },
    { radius: 92, height: 38, color: "#a8a06a", seed: 33, conifers: .6, repeat: 3, opacity: .95 },
    { radius: 70, height: 32, color: "#6f7445", seed: 12, conifers: .4, repeat: 4, opacity: 1 },
  ].map(layer => ({ ...layer, texture: (() => { const t = treeline(layer.seed, layer.conifers); t.repeat.set(layer.repeat, 1); return t; })() })), []);
  useEffect(() => () => layers.forEach(layer => layer.texture.dispose()), [layers]);
  return <>{layers.map((layer, i) => <mesh key={i} position={[0, layer.height / 2 - 1.5, -20]} renderOrder={-9 + i}>
    <cylinderGeometry args={[layer.radius, layer.radius, layer.height, 96, 1, true]} />
    <meshBasicMaterial map={layer.texture} color={layer.color} transparent alphaTest={.35} opacity={layer.opacity} side={BackSide} depthWrite={false} />
  </mesh>)}</>;
}

/** The sunlit clearing beyond the arch: a still pool for the path to lead toward, and the haze glowing above it. */
export function Pond() {
  const z = POND_Z;
  const glow = useMemo(() => {
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    const light = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    light.addColorStop(0, "rgba(255,255,255,1)"); light.addColorStop(.4, "rgba(255,255,255,.45)"); light.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = light; ctx.fillRect(0, 0, 128, 128);
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => () => glow.dispose(), [glow]);
  return <>
    <mesh position={[pondX(), .045, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[14, 8, 1]}>
      <circleGeometry args={[1, 48]} />
      <meshStandardMaterial color="#f1dcaa" emissive="#ecc883" emissiveIntensity={1.1} roughness={.12} metalness={.1} />
    </mesh>
    <mesh position={[roadX(z) - 2, 7, z - 8]}>
      <planeGeometry args={[60, 26]} />
      <meshBasicMaterial map={glow} color={[1.25, 1.05, .7]} transparent opacity={.75} depthWrite={false} fog={false} />
    </mesh>
  </>;
}

/** Ferns, mossy boulders and small white flowers banked along the path. */
export function Undergrowth() {
  const { gl, invalidate } = useThree();
  const ferns = useRef<InstancedMesh>(null), boulders = useRef<InstancedMesh>(null);
  const ground = useWoodlandTexture("ground", 1.5, 1.5);
  const fern = useMemo(() => makeFernClump(29), []);
  const stone = useMemo(() => makeBoulder(5), []);
  const fernCount = 500, boulderCount = 58, knollFerns = 80, knollStones = 12;
  const materials = useMemo(() => ({
    fern: new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: .85, emissive: "#2c3a08", emissiveIntensity: .4 }),
    stone: applyMoss(new MeshStandardMaterial({ map: ground, bumpMap: ground, bumpScale: .08, color: "#a59d8a", roughness: 1 }), { amount: .7, color: "#8c9a32" }),
  }), [ground]);
  const flowers = useMemo(() => {
    const rand = sequence(4711), positions: number[] = [];
    for (let i = 0; i < 700; i++) {
      const z = CAMERA_START + 10 - rand() * 80;
      const x = roadX(z) + (rand() < .5 ? -1 : 1) * (roadHalfWidth(z) + .2 + Math.pow(rand(), 1.4) * 5);
      positions.push(x, groundHeight(x, z) + .12 + rand() * .35, z);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    return geometry;
  }, []);
  const petal = useMemo(() => {
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 32;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(16, 16, 14, 0, Math.PI * 2); ctx.fill();
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => {
    const rand = sequence(2025), dummy = new Object3D(), tint = new Color();
    for (let i = 0; i < fernCount; i++) {
      const side = i % 2 ? 1 : -1;
      // The last few bank up round the arch's knolls so its trunks rise out of undergrowth, not bare ground.
      const onKnoll = i >= fernCount - knollFerns, around = rand() * Math.PI * 2, spread = 1.6 + rand() * 3.4;
      const z = onKnoll ? ARCH_Z + Math.sin(around) * spread * 1.3 : CAMERA_START + 12 - rand() * 82;
      const x = onKnoll
        ? roadX(ARCH_Z) + side * (ARCH_SPAN + .6) + Math.cos(around) * spread
        : roadX(z) + side * (roadHalfWidth(z) + .35 + Math.pow(rand(), 1.3) * 7);
      const scale = .7 + rand() * .9;
      dummy.position.set(x, groundHeight(x, z) - .03, z); dummy.rotation.set(0, rand() * 6.28, 0); dummy.scale.set(scale, scale * (.8 + rand() * .4), scale);
      dummy.updateMatrix(); ferns.current?.setMatrixAt(i, dummy.matrix);
      ferns.current?.setColorAt(i, tint.setHSL(.18 + rand() * .06, .4, .75 + rand() * .3));
    }
    for (let i = 0; i < boulderCount; i++) {
      const side = i % 2 ? 1 : -1;
      const onKnoll = i >= boulderCount - knollStones, around = rand() * Math.PI * 2, spread = 2.4 + rand() * 2.6;
      const z = onKnoll ? ARCH_Z + Math.sin(around) * spread * 1.2 : CAMERA_START + 8 - rand() * 78;
      const x = onKnoll
        ? roadX(ARCH_Z) + side * (ARCH_SPAN + .6) + Math.cos(around) * spread
        : roadX(z) + side * (roadHalfWidth(z) + .9 + rand() * 5.5);
      const scale = .35 + Math.pow(rand(), 2) * .9;
      dummy.position.set(x, groundHeight(x, z) + scale * .1, z); dummy.rotation.set((rand() - .5) * .4, rand() * 6.28, (rand() - .5) * .3);
      dummy.scale.set(scale * (1 + rand() * .5), scale, scale * (1 + rand() * .4));
      dummy.updateMatrix(); boulders.current?.setMatrixAt(i, dummy.matrix);
    }
    [ferns.current, boulders.current].forEach(mesh => {
      if (!mesh) return;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
    refreshShadows(gl);
    invalidate();
  }, [gl, invalidate]);
  useEffect(() => () => { fern.dispose(); stone.dispose(); flowers.dispose(); petal.dispose(); Object.values(materials).forEach(m => m.dispose()); }, [fern, stone, flowers, petal, materials]);
  return <>
    <instancedMesh ref={ferns} args={[fern, materials.fern, fernCount]} frustumCulled={false} castShadow receiveShadow />
    <instancedMesh ref={boulders} args={[stone, materials.stone, boulderCount]} frustumCulled={false} castShadow receiveShadow />
    <points geometry={flowers} frustumCulled={false}><pointsMaterial map={petal} color="#f6f1df" size={.07} transparent alphaTest={.5} /></points>
  </>;
}
