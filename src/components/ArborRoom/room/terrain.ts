import { arborApps } from '../data/apps';

/**
 * The shape of the room's ground. Everything that touches the floor (roots,
 * ferns, stones, the tree) samples this, so the room sits IN the land rather
 * than on a flat disc:
 *
 * - a soft knoll at the centre, where the Arbor tree grows;
 * - a gentle swell across the open floor;
 * - earth banked up against the wall and the archway piers, with a worn,
 *   level threshold cut through the bank in front of each archway.
 */

/** Height and spread of the central knoll. */
export const KNOLL_HEIGHT = 0.7;
export const KNOLL_RADIUS = 2.8;

/** How high the earth banks against the foot of the wall. */
const BANK_HEIGHT = 1.4;
/** Where the bank starts to rise, and where it is fully up (at the wall). */
const BANK_START = 13.5;
const BANK_FULL = 20.3;
/** Half-width of each archway's level threshold, then where the bank resumes. */
const PATH_FLAT = 1.55;
const PATH_EDGE = 2.65;

const BAY_RAD = arborApps.map((a) => (a.angle * Math.PI) / 180);

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** 1 on an archway's threshold, 0 on the bank between archways. */
export function thresholdMask(x: number, z: number): number {
  const r = Math.hypot(x, z);
  // Bays sit at (sin θ, -cos θ) · r.
  const theta = Math.atan2(x, -z);
  let mask = 0;
  for (const b of BAY_RAD) {
    const lateral = r * Math.abs(theta - b);
    mask = Math.max(mask, 1 - smoothstep(PATH_FLAT, PATH_EDGE, lateral));
  }
  return mask;
}

/** 0 out on the open floor, rising to 1 at the foot of the wall. */
export function wallProximity(x: number, z: number): number {
  return smoothstep(BANK_START, BANK_FULL, Math.hypot(x, z));
}

export function groundHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const knoll = KNOLL_HEIGHT * Math.exp(-((r / KNOLL_RADIUS) ** 2));

  const near = wallProximity(x, z);
  const path = thresholdMask(x, z) * near;
  const bank = BANK_HEIGHT * Math.pow(near, 1.6) * (1 - path);

  // Gentle undulation, calmed on the knoll and on the archway thresholds.
  const swell =
    (0.13 * Math.sin(x * 0.37 + 1.3) * Math.sin(z * 0.29 + 0.4) +
      0.05 * Math.sin(x * 0.91 - z * 0.67 + 2.1)) *
    (1 - Math.exp(-((r / 3.2) ** 2))) *
    (1 - path);

  return knoll + bank + swell;
}
