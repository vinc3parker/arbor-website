// Start at the previous third chapter's woodland position, preserving all six messages.
export const JOURNEY_STOPS = [0, 8 / 53, 15 / 53, 22 / 53, 28 / 53, 1];
export const CAMERA_START = 12;
export const CAMERA_END = -41;

export function roadHalfWidth(z: number) {
  return 1.65 + .35 * (1 - Math.exp(-Math.pow((z + 23) / 11, 2)));
}

export function roadX(z: number) {
  // The road straightens through the tree opening at z=-19 ... -26.
  const opening = 1 - Math.exp(-Math.pow((z + 23) / 10, 2));
  return Math.sin((z + 20) * .095) * 2.4 * opening;
}

/** The ancient arch the path passes under, and how far each trunk stands from the path's centre. */
export const ARCH_Z = -32;
export const ARCH_SPAN = 5.4;
/** The still pool in the clearing beyond the arch. */
export const POND_Z = -60;
export const pondX = () => roadX(POND_Z) + 1.5;

function ease(from: number, to: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * Height of the forest floor. The path stays level; banks rise beside it into rolling ground and
 * valley sides, two knolls lift the arch's trunks, and the clearing around the pool lies flat.
 */
export function groundHeight(x: number, z: number) {
  const edge = Math.abs(x - roadX(z)) - roadHalfWidth(z);
  let height = ease(.3, 5, edge) * (.85 + .55 * Math.sin(z * .21 + x * .13));
  height += ease(2, 9, edge) * (.35 + .6 * Math.sin(x * .31 + z * .17) * Math.sin(z * .23 - x * .11));
  height += ease(14, 45, edge) * 5.5;
  const archX = roadX(ARCH_Z);
  for (const side of [-1, 1]) {
    const dx = x - (archX + side * (ARCH_SPAN + .6)), dz = z - ARCH_Z;
    height += 1.9 * Math.exp(-(dx * dx / 13 + dz * dz / 24)) * ease(-.2, 1.6, edge);
  }
  const pool = Math.hypot((x - pondX()) / 19, (z - POND_Z) / 13);
  return height * ease(.75, 1.5, pool);
}
