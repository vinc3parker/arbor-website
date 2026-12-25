// The landing's fan becomes the choice on the next page. Just before it leaves, the landing notes where each
// book is; Pick your book starts them from there and spreads them out, so it reads as one movement.

export interface Spot { x: number; y: number; width: number; angle: number }

let fan: Spot[] | null = null;

export const getFan = () => fan;
export const setFan = (spots: Spot[] | null) => { fan = spots; };

/** The middle of an element, its own width and how far it's turned. */
export function spotOf(el: HTMLElement): Spot {
  const r = el.getBoundingClientRect();
  const m = new DOMMatrix(getComputedStyle(el).transform);
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: el.offsetWidth * Math.hypot(m.a, m.b), angle: (Math.atan2(m.b, m.a) * 180) / Math.PI };
}

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The transform that puts `el`, wherever it is now, back where it was. */
export function backTo(was: Spot, el: HTMLElement): string {
  const now = spotOf(el);
  return `translate(${was.x - now.x}px, ${was.y - now.y}px) rotate(${was.angle}deg) scale(${was.width / now.width})`;
}
