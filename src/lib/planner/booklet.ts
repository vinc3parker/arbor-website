// A booklet: two pages to a side of A4, both sides printed, the pile folded in half. The pages have to come in fours.

/** What goes on each side, left then right: the front of a sheet and then its back, from the outside of the pile in. */
export function bookletSides(pages: number): [number, number][] {
  return Array.from({ length: pages / 2 }, (_, i) => (i % 2 ? [i + 1, pages - i] : [pages - i, i + 1]));
}
