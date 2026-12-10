// Phones and tablets get a lighter trail: half-size textures and no post-processing passes.
// Their GPUs render the half-float, multisampled bloom and grading buffers unreliably (bright,
// oddly coloured speckles), and on mobile data the full textures are most of the wait.
export function isLiteDevice() {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse), (max-width: 767px)").matches;
}

export type WoodlandKind = "bark" | "ground" | "leaves";

export function woodlandTextureUrl(kind: WoodlandKind) {
  return `/images/woodland/golden-${kind}${isLiteDevice() ? "-mobile" : ""}.webp`;
}
