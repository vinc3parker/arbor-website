"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { BufferGeometry, Camera, Color, DoubleSide, Float32BufferAttribute, Scene, Vector3, WebGLRenderer } from "three";
import { isLiteDevice } from "./journeyQuality";
import { CAMERA_END, CAMERA_START, JOURNEY_STOPS, roadHalfWidth, roadX } from "./journeyConfig";
import { GoldenForest } from "./GoldenForest";
import { useWoodlandTexture } from "./woodlandMaterials";
import { ARCH_Z, DistantForest, Pond, SanctuarySky, SUN_DIRECTION, TreeArch, Undergrowth } from "./sanctuary";

const FOREST_HAZE = "#e9c98c";
import { CAMERA_HEIGHT, CAPTION_DEPTH, LOOK_AHEAD, WoodlandLight, captionAnchor } from "./journeyLight";

type JourneySceneProps = {
  progress: RefObject<number>;
  captions: RefObject<Array<HTMLElement | null>>;
  stage: RefObject<HTMLDivElement | null>;
  animated: boolean;
  onChapter: (chapter: number) => void;
  /** The canvas is up and the camera can move: the walk can start, even before the textures are in. */
  onLive: (invalidate: () => void) => void;
  /** Every texture is in and every shader compiled: the woodland can be shown. */
  onReady: () => void;
  onUnavailable: () => void;
};

function Road() {
  const geometry = useMemo(() => {
    const shape = new BufferGeometry();
    const vertices: number[] = [], uv: number[] = [], indices: number[] = [];
    for (let i = 0; i <= 210; i++) {
      const z = 59 - i * .65;
      const x = roadX(z);
      const width = roadHalfWidth(z) + Math.sin(z * 3.1) * .05 + Math.sin(z * 8) * .02;
      vertices.push(x - width, .025, z, x + width, .025, z);
      uv.push(0, i * .12, 1, i * .12);
      if (i < 210) { const n = i * 2; indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
    }
    shape.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    shape.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    shape.setIndex(indices); shape.computeVertexNormals();
    return shape;
  }, []);
  const texture = useWoodlandTexture("ground", 2, 2);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial map={texture} bumpMap={texture} bumpScale={.055} color="#ddc8a3" roughness={1} side={DoubleSide} /></mesh>;
}


const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Mounted inside the Suspense boundary, so it only runs once every texture is in. Compiles every
 * shader up front and draws a couple of frames before telling the page, so the trail fades in
 * whole instead of popping in piece by piece (or as a flat haze while the textures arrive).
 */
async function warmUp(gl: WebGLRenderer, scene: Scene, camera: Camera, invalidate: () => void) {
  invalidate(); await nextFrame(); await nextFrame();
  try { await gl.compileAsync(scene, camera); } catch { /* an optimisation only */ }
  invalidate(); await nextFrame();
  invalidate(); await nextFrame();
}

function Warmup({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera, invalidate } = useThree();
  const done = useRef(onReady);
  useEffect(() => { done.current = onReady; }, [onReady]);
  useEffect(() => {
    const run = { live: true };
    warmUp(gl, scene, camera, invalidate).then(() => { if (run.live) done.current(); });
    return () => { run.live = false; };
  }, [gl, scene, camera, invalidate]);
  return null;
}

function smoothRange(value: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function JourneyCamera({ progress, captions, stage, animated, onChapter }: JourneySceneProps) {
  const { camera, scene, invalidate, size } = useThree();
  const current = useRef<number | null>(null);
  const lastChapter = useRef(-1);
  const colours = useMemo(() => ({ forest: new Color(FOREST_HAZE), clearing: new Color("#f1e0b4"), mixed: new Color() }), []);
  const anchors = useMemo(() => JOURNEY_STOPS.map((_, i) => captionAnchor(i)), []);
  const scratch = useMemo(() => ({ forward: new Vector3(), offset: new Vector3(), screen: new Vector3() }), []);
  useFrame((_, delta) => {
    const target = animated ? progress.current : 0;
    if (current.current === null) current.current = target;
    current.current += (target - current.current) * (1 - Math.exp(-Math.min(delta, .05) * 13));
    if (Math.abs(target - current.current) < .00003) current.current = target;
    const p = current.current;
    // Share the camera's eased progress so the forest and page surfaces never drift apart.
    const clearing = smoothRange(p, .84, .97);
    stage.current?.style.setProperty("--opening", (1 - smoothRange(p, .015, .14)).toFixed(4));
    stage.current?.style.setProperty("--clearing", clearing.toFixed(4));
    stage.current?.style.setProperty("--clearing-mix", `${(clearing * 100).toFixed(2)}%`);
    const z = CAMERA_START + (CAMERA_END - CAMERA_START) * p;
    const warmth = Math.max(0, Math.min(1, (p - .73) / .19));
    colours.mixed.lerpColors(colours.forest, colours.clearing, warmth * warmth * (3 - 2 * warmth));
    if (scene.background instanceof Color) scene.background.copy(colours.mixed);
    if (scene.fog) scene.fog.color.copy(colours.mixed);
    camera.position.set(roadX(z), CAMERA_HEIGHT, z);
    camera.lookAt(roadX(z - LOOK_AHEAD), 1.55, z - LOOK_AHEAD);
    camera.updateMatrixWorld();
    if (animated) {
      let closest = 0;
      JOURNEY_STOPS.forEach((stop, i) => { if (Math.abs(p - stop) < Math.abs(p - JOURNEY_STOPS[closest])) closest = i; });
      if (lastChapter.current !== closest) { lastChapter.current = closest; onChapter(closest); }
      camera.getWorldDirection(scratch.forward);
      captions.current.forEach((caption, i) => {
        if (!caption) return;
        // Each chapter's words hang at a point in the woods. They grow out of the haze as the walker
        // approaches, sit dead centre and full size at the stop, then drift past on the way out.
        const depth = scratch.offset.copy(anchors[i]).sub(camera.position).dot(scratch.forward);
        const arriving = 1 - smoothRange(depth, CAPTION_DEPTH * 1.25, CAPTION_DEPTH * 1.8);
        const leaving = smoothRange(depth, CAPTION_DEPTH * .5, CAPTION_DEPTH * .86);
        const opacity = depth > .1 ? Math.min(arriving, leaving) : 0;
        if (opacity > .002) {
          scratch.screen.copy(anchors[i]).project(camera);
          const x = scratch.screen.x * size.width / 2, y = -scratch.screen.y * size.height / 2;
          const scale = Math.min(2.4, CAPTION_DEPTH / depth);
          caption.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
          caption.style.filter = opacity < .98 ? `blur(${((1 - opacity) * 6).toFixed(2)}px)` : "";
        }
        caption.style.opacity = opacity.toFixed(4);
        caption.style.visibility = opacity > .002 ? "visible" : "hidden";
        caption.inert = i !== closest || opacity < .15;
        caption.setAttribute("aria-hidden", String(i !== closest || opacity < .15));
      });
    }
    if (current.current !== target) invalidate();
  });
  return null;
}
export default function JourneyScene(props: JourneySceneProps) {
  // Phones and tablets skip the post-processing passes (see journeyQuality); the renderer's own tone
  // mapping keeps the look close.
  const [lite] = useState(isLiteDevice);
  return <Canvas shadows frameloop="demand" dpr={lite ? [1, 1.25] : [1, 1.35]} camera={{ fov: 59, near: .12, far: 260, position: [roadX(CAMERA_START), CAMERA_HEIGHT, CAMERA_START] }} gl={{ antialias: true, precision: "highp", powerPreference: "high-performance" }} onCreated={({ gl, invalidate }) => { gl.shadowMap.autoUpdate = false; if (lite) gl.toneMappingExposure = 1.06; gl.domElement.addEventListener("webglcontextlost", props.onUnavailable, { once: true }); props.onLive(invalidate); }} fallback={<span>A woodland journey through Arbor.</span>}>
    <color attach="background" args={[FOREST_HAZE]} />
    <fogExp2 attach="fog" args={[FOREST_HAZE, .0125]} />
    <hemisphereLight args={["#ffdca6", "#3f4622", 1.55]} />
    {/* A low sun ahead of the walker: trunks rim-lit, shadows striping the path toward the camera. */}
    <directionalLight color="#ffc670" intensity={6.2} position={[SUN_DIRECTION.x * 120, 34, ARCH_Z + SUN_DIRECTION.z * 120]} castShadow shadow-mapSize={lite ? [1024, 1024] : [2048, 2048]} shadow-camera-left={-80} shadow-camera-right={80} shadow-camera-top={80} shadow-camera-bottom={-80} shadow-camera-near={1} shadow-camera-far={280} shadow-bias={-.0002} shadow-normalBias={.05} />
    <directionalLight color="#ffd9a0" intensity={1.1} position={[8, 14, 40]} />
    <SanctuarySky />
    <DistantForest />
    <Suspense fallback={null}><GoldenForest /><Road /><TreeArch /><Undergrowth /><Pond /><WoodlandLight animated={props.animated} progress={props.progress} /><Warmup onReady={props.onReady} /></Suspense>
    <JourneyCamera {...props} />
    {!lite && <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={.9} luminanceThreshold={.92} luminanceSmoothing={.18} radius={.72} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <HueSaturation hue={-.03} saturation={.14} />
      <BrightnessContrast brightness={.02} contrast={.14} />
      <Vignette offset={.3} darkness={.45} />
    </EffectComposer>}
  </Canvas>;
}
