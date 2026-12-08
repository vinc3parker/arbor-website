import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  PerspectiveCamera, Points, ShaderMaterial, SpriteMaterial, Vector3,
} from "three";
import { CAMERA_END, CAMERA_START, groundHeight, JOURNEY_STOPS, roadHalfWidth, roadX } from "./journeyConfig";

export const CAMERA_HEIGHT = 2.05;
export const LOOK_AHEAD = 11;
/** How far in front of the camera each chapter's words hang when it comes to rest. */
export const CAPTION_DEPTH = 7;

export function stopZ(index: number) {
  return CAMERA_START + (CAMERA_END - CAMERA_START) * JOURNEY_STOPS[index];
}

/** The point in the woods where a chapter's words sit: dead centre of the view at that stop. */
export function captionAnchor(index: number) {
  const z = stopZ(index);
  const eye = new Vector3(roadX(z), CAMERA_HEIGHT, z);
  const target = new Vector3(roadX(z - LOOK_AHEAD), 1.55, z - LOOK_AHEAD);
  return eye.add(target.sub(eye).normalize().multiplyScalar(CAPTION_DEPTH));
}

function randomSequence(seed: number) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
}

function radialGlow() {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const light = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  light.addColorStop(0, "rgba(255,255,255,1)"); light.addColorStop(.18, "rgba(255,255,255,.55)");
  light.addColorStop(.5, "rgba(255,255,255,.12)"); light.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = light; ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

function lightShaft() {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const across = ctx.createLinearGradient(0, 0, 128, 0);
  across.addColorStop(0, "transparent"); across.addColorStop(.5, "#ffffff"); across.addColorStop(1, "transparent");
  ctx.fillStyle = across; ctx.fillRect(0, 0, 128, 128);
  ctx.globalCompositeOperation = "destination-in";
  const down = ctx.createLinearGradient(0, 0, 0, 128);
  down.addColorStop(0, "transparent"); down.addColorStop(.25, "#ffffff"); down.addColorStop(.8, "#ffffff"); down.addColorStop(1, "transparent");
  ctx.fillStyle = down; ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

/** A thread of light running along the path, brightest just ahead of the walker, with beads flowing onward. */
function TrailRibbon({ material, mesh }: { material: ShaderMaterial; mesh: RefObject<Mesh | null> }) {
  const geometry = useMemo(() => {
    const shape = new BufferGeometry();
    const vertices: number[] = [], uv: number[] = [], indices: number[] = [];
    const steps = 320;
    for (let i = 0; i <= steps; i++) {
      const z = CAMERA_START + 4 - i * .36;
      const x = roadX(z) + Math.sin(z * .7) * .22;
      const width = .55 + (roadHalfWidth(z) - 1.65) * .4;
      vertices.push(x - width, .05, z, x + width, .05, z);
      uv.push(0, z, 1, z);
      if (i < steps) { const n = i * 2; indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
    }
    shape.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    shape.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    shape.setIndex(indices);
    return shape;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={2} />;
}

function makeTrailMaterial() {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uCamZ: { value: CAMERA_START }, uColor: { value: new Vector3(2.5, 1.6, .65) } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform float uCamZ; uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float across = vUv.x * 2.0 - 1.0;
        float core = exp(-across * across * 70.0);
        float halo = exp(-across * across * 4.0) * .2;
        float ahead = uCamZ - vUv.y;
        float reach = smoothstep(.3, 2.5, ahead) * (1.0 - smoothstep(16.0, 46.0, ahead));
        float beads = pow(.5 + .5 * sin(vUv.y * 1.15 + uTime * 2.4), 10.0);
        float sparkle = pow(.5 + .5 * sin(vUv.y * 7.3 - uTime * 1.3 + sin(vUv.y * 2.1) * 3.0), 18.0);
        float a = (core * (.45 + beads * 1.3 + sparkle * .5) + halo * (.6 + beads * .9)) * reach;
        gl_FragColor = vec4(uColor * a, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
  });
}

function makeFireflyMaterial() {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uColor: { value: new Vector3(2.6, 1.9, .9) } },
    vertexShader: /* glsl */`
      uniform float uTime; uniform float uScale;
      attribute float aSeed;
      varying float vGlow;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * .21 + aSeed * 37.0) * .55;
        p.y += sin(uTime * .29 + aSeed * 19.0) * .35;
        p.z += cos(uTime * .17 + aSeed * 53.0) * .4;
        vec4 view = modelViewMatrix * vec4(p, 1.0);
        float depth = -view.z;
        float twinkle = pow(.5 + .5 * sin(uTime * (.7 + aSeed * 1.8) + aSeed * 91.0), 3.0);
        vGlow = (.15 + .85 * twinkle) * smoothstep(.6, 2.5, depth) * (1.0 - smoothstep(22.0, 58.0, depth));
        gl_PointSize = uScale * (.035 + aSeed * .075) / max(depth, .1);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor;
      varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - .5);
        float a = smoothstep(.5, .0, d);
        a = a * a * vGlow;
        gl_FragColor = vec4(uColor * a, a);
      }`,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
}

/** Two lanterns, and the warm pool they throw, at the place each chapter comes to rest. */
function Waypoints({ glow, groups }: { glow: CanvasTexture; groups: RefObject<Array<Group | null>> }) {
  const markers = useMemo(() => JOURNEY_STOPS.slice(0, -1).map((_, i) => {
    const anchor = captionAnchor(i);
    const z = anchor.z - 3;
    const spread = roadHalfWidth(z) + 1.7;
    const left = roadX(z) - spread, right = roadX(z) + spread;
    return { z, left, right, centre: roadX(z), heights: [groundHeight(left, z), groundHeight(right, z)] };
  }), []);
  const halo = useMemo(() => new SpriteMaterial({ map: glow, color: new Color(2.4, 1.6, .7), transparent: true, opacity: .9, blending: AdditiveBlending, depthWrite: false }), [glow]);
  const pool = useMemo(() => new MeshBasicMaterial({ map: glow, color: "#ffc678", transparent: true, opacity: .35, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }), [glow]);
  useEffect(() => () => { halo.dispose(); pool.dispose(); }, [halo, pool]);
  return <>{markers.map((marker, i) => <group key={i}>
    <mesh position={[marker.centre, .07, marker.z]} rotation={[-Math.PI / 2, 0, 0]} material={pool}><planeGeometry args={[9, 6]} /></mesh>
    {[marker.left, marker.right].map((x, side) => <group key={side} ref={group => { groups.current[i * 2 + side] = group; }} position={[x, marker.heights[side] + .85, marker.z]} userData={{ rest: marker.heights[side] + .85 }}>
      <mesh><sphereGeometry args={[.075, 16, 10]} /><meshBasicMaterial color={[5, 3.6, 1.7]} toneMapped={false} /></mesh>
      <sprite material={halo} scale={[1.5, 1.5, 1]} />
      <mesh position={[0, -.8, 0]} rotation={[-Math.PI / 2, 0, 0]} material={pool} scale={.35}><planeGeometry args={[9, 9]} /></mesh>
    </group>)}
  </group>)}</>;
}

export function WoodlandLight({ animated, progress }: { animated: boolean; progress: RefObject<number> }) {
  const { gl, invalidate, camera, size } = useThree();
  const atmosphere = useRef({ visible: true, time: 0 });
  const shaftTexture = useMemo(() => lightShaft(), []);
  const glow = useMemo(() => radialGlow(), []);
  const trail = useMemo(() => makeTrailMaterial(), []);
  const fireflies = useMemo(() => makeFireflyMaterial(), []);
  const trailMesh = useRef<Mesh>(null), fireflyPoints = useRef<Points>(null);
  const lanterns = useRef<Array<Group | null>>([]);
  const shafts = useRef<Array<MeshBasicMaterial | null>>([]);
  const motes = useMemo(() => {
    const points = new BufferGeometry(), positions: number[] = [], seeds: number[] = [], rand = randomSequence(317);
    for (let i = 0; i < 900; i++) {
      const z = CAMERA_START + 8 - rand() * 120;
      const spread = rand() < .55 ? (rand() - .5) * 9 : (rand() - .5) * 26;
      positions.push(roadX(z) + spread, .25 + Math.pow(rand(), 1.6) * 8, z);
      seeds.push(rand());
    }
    points.setAttribute("position", new Float32BufferAttribute(positions, 3));
    points.setAttribute("aSeed", new Float32BufferAttribute(seeds, 1));
    return points;
  }, []);
  const shaftLayout = useMemo(() => [
    [-5, 15, 24, -.36, 7], [6, 14, 4, -.32, 9], [-3, 16, -8, -.4, 6], [6, 14, -18, -.34, 8],
    [-5, 16, -35, -.32, 10], [3, 14, -46, -.36, 7], [4, 13, -58, -.38, 9],
  ], []);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      atmosphere.current.visible = entry.isIntersecting;
      if (entry.isIntersecting) invalidate();
    });
    observer.observe(gl.domElement);
    const wake = () => { if (!document.hidden) invalidate(); };
    document.addEventListener("visibilitychange", wake);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", wake); };
  }, [gl, invalidate]);

  useFrame((_, delta) => {
    const ribbon = trailMesh.current?.material as ShaderMaterial | undefined;
    const sparks = fireflyPoints.current?.material as ShaderMaterial | undefined;
    if (!ribbon || !sparks) return;
    const fov = (camera as PerspectiveCamera).fov ?? 59;
    sparks.uniforms.uScale.value = size.height * gl.getPixelRatio() / (2 * Math.tan(fov * Math.PI / 360));
    ribbon.uniforms.uCamZ.value = camera.position.z;
    if (!animated || !atmosphere.current.visible || document.hidden || progress.current > .985) return;
    atmosphere.current.time += Math.min(delta, .05);
    const t = atmosphere.current.time;
    ribbon.uniforms.uTime.value = t;
    sparks.uniforms.uTime.value = t;
    lanterns.current.forEach((lantern, i) => { if (lantern) lantern.position.y = (lantern.userData.rest as number) + Math.sin(t * .9 + i * 1.7) * .09; });
    shafts.current.forEach((material, i) => { if (material) material.opacity = .16 + Math.sin(t * .35 + i * 2.3) * .05; });
    invalidate();
  });
  useEffect(() => () => { shaftTexture.dispose(); motes.dispose(); glow.dispose(); trail.dispose(); fireflies.dispose(); }, [shaftTexture, motes, glow, trail, fireflies]);

  return <>
    {shaftLayout.map(([x, y, z, angle, width], i) => <mesh key={i} position={[x, y, z]} rotation={[0, (i % 2 ? .25 : -.25), angle]}>
      <planeGeometry args={[width, 34]} />
      <meshBasicMaterial ref={material => { shafts.current[i] = material; }} map={shaftTexture} color="#ffd68a" transparent opacity={.16} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
    </mesh>)}
    <TrailRibbon material={trail} mesh={trailMesh} />
    <Waypoints glow={glow} groups={lanterns} />
    <points ref={fireflyPoints} geometry={motes} material={fireflies} frustumCulled={false} />
    {[[-4, .8, 15], [5, .65, -12], [-3, .7, -43], [5, .9, -68]].map(([x, y, z], i) => <mesh key={i} position={[x, y, z]}><planeGeometry args={[38, 3.2]} /><meshBasicMaterial map={glow} color="#ede0ba" transparent opacity={.09} depthWrite={false} side={DoubleSide} /></mesh>)}
    <mesh position={[-28, 22, -125]}><planeGeometry args={[46, 46]} /><meshBasicMaterial map={glow} color={[1.6, 1.35, .9]} transparent opacity={.8} depthWrite={false} fog={false} toneMapped={false} /></mesh>
  </>;
}
