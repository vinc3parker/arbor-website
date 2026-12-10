import { useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from "three";
import { woodlandTextureUrl, type WoodlandKind } from "./journeyQuality";

export function makeBarkSampler(texture: Texture) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d")!;
  context.drawImage(texture.image as CanvasImageSource, 0, 0, 256, 256);
  const pixels = context.getImageData(0, 0, 256, 256).data;
  return (u: number, v: number) => {
    const x = Math.floor(((u * texture.repeat.x) % 1 + 1) % 1 * 255);
    const y = Math.floor((1 - ((v * texture.repeat.y) % 1 + 1) % 1) * 255);
    const offset = (y * 256 + x) * 4;
    return (pixels[offset] * .2126 + pixels[offset + 1] * .7152 + pixels[offset + 2] * .0722) / 255;
  };
}

export function useWoodlandTexture(kind: WoodlandKind, repeatX = 1, repeatY = 1, rotation = 0) {
  const original = useLoader(TextureLoader, woodlandTextureUrl(kind));
  const { gl } = useThree();
  const texture = useMemo(() => {
    const result = original.clone();
    result.colorSpace = SRGBColorSpace;
    result.wrapS = result.wrapT = RepeatWrapping;
    result.repeat.set(repeatX, repeatY);
    result.rotation = rotation;
    result.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    result.needsUpdate = true;
    return result;
  }, [original, repeatX, repeatY, rotation, gl]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

const MOSS_NOISE = /* glsl */`
  varying vec3 vMossNormal;
  varying vec3 vMossPos;
  uniform vec3 uMossColor;
  uniform float uMossAmount;
  float mossHash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float mossNoise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(mossHash(i), mossHash(i + vec3(1, 0, 0)), f.x), mix(mossHash(i + vec3(0, 1, 0)), mossHash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(mossHash(i + vec3(0, 0, 1)), mossHash(i + vec3(1, 0, 1)), f.x), mix(mossHash(i + vec3(0, 1, 1)), mossHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }`;

/**
 * Grows moss over a standard material: on upward faces and low on trunks for bark and stone,
 * or in broken patches for open ground. Mutates and returns the material.
 */
export function applyMoss<T extends MeshStandardMaterial>(material: T, { amount = 1, ground = false, color = "#7c8a2c" } = {}) {
  material.onBeforeCompile = shader => {
    shader.uniforms.uMossColor = { value: new Color(color) };
    shader.uniforms.uMossAmount = { value: amount };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMossNormal;\nvarying vec3 vMossPos;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 mossPosition = vec4(transformed, 1.0);
        vec3 mossNormal = objectNormal;
        #ifdef USE_INSTANCING
          mossPosition = instanceMatrix * mossPosition;
          mossNormal = mat3(instanceMatrix) * mossNormal;
        #endif
        vMossPos = (modelMatrix * mossPosition).xyz;
        vMossNormal = normalize(mat3(modelMatrix) * mossNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${MOSS_NOISE}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        float mossField = mossNoise(vMossPos * .45) * .6 + mossNoise(vMossPos * 2.1) * .4;
        ${ground
          ? "float mossCover = smoothstep(.46, .7, mossField);"
          : "float mossCover = smoothstep(.45, .85, vMossNormal.y * .7 + mossField * .7 + (1.0 - smoothstep(.0, 3.5, vMossPos.y)) * .3 - .2);"}
        vec3 mossTone = uMossColor * (.5 + 1.1 * dot(diffuseColor.rgb, vec3(.333)));
        diffuseColor.rgb = mix(diffuseColor.rgb, mossTone, mossCover * uMossAmount);`);
  };
  material.customProgramCacheKey = () => `moss-${ground ? "ground" : "bark"}`;
  material.needsUpdate = true;
  return material;
}
