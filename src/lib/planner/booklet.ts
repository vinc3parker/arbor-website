// A booklet: two pages to a side of A4, both sides printed, the pile folded in half. The pages have to come in fours, so
// what's short is made up with blank ones just inside the back cover.

/** What goes on each side, left then right: the front of a sheet and then its back, from the outside of the pile in. A blank page is null. */
export function bookletSides(pages: number): [number | null, number | null][] {
  const all = Math.ceil(pages / 4) * 4;
  const at = (n: number) => (n < pages ? n : n === all ? pages : null);
  return Array.from({ length: all / 2 }, (_, i) => (i % 2 ? [at(i + 1), at(all - i)] : [at(all - i), at(i + 1)]));
}
