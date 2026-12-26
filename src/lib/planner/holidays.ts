import { str, type Book } from "./book.ts";

// Public holidays, printed on the calendar on pages 26 and 27 (docs/arbor-year.md §5.7). They're worked out here from each
// country's rules, so nothing is looked up and nothing leaves the device. Only the days a whole country has off: not a
// state's or a province's own. Where one falls on a weekend and is moved, both days are marked.

export interface Country { id: string; name: string; /** What they're called there. */ called: string }

export const COUNTRIES: Country[] = [
  { id: "GB-EAW", name: "England and Wales", called: "Bank holidays" },
  { id: "GB-SCT", name: "Scotland", called: "Bank holidays" },
  { id: "GB-NIR", name: "Northern Ireland", called: "Bank holidays" },
  { id: "IE", name: "Ireland", called: "Public holidays" },
  { id: "US", name: "United States", called: "Federal holidays" },
  { id: "CA", name: "Canada", called: "National holidays" },
  { id: "AU", name: "Australia", called: "National holidays" },
  { id: "NZ", name: "New Zealand", called: "Public holidays" },
  { id: "ZA", name: "South Africa", called: "Public holidays" },
];

type Day = [month: number, day: number]; // January = 1

const at = (y: number, [m, d]: Day) => new Date(y, m - 1, d);
const add = (x: Date, n: number) => new Date(x.getFullYear(), x.getMonth(), x.getDate() + n);
/** The nth Monday (or other day: Sunday = 0) of a month. */
const nth = (y: number, m: number, n: number, day = 1) => { const x = new Date(y, m - 1, 1); return add(x, ((day - x.getDay() + 7) % 7) + (n - 1) * 7); };
const lastMonday = (y: number, m: number) => { const x = new Date(y, m, 0); return add(x, -((x.getDay() + 6) % 7)); };

/** Easter Sunday (the Gregorian calculation). */
export function easter(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** One that's moved to the next working day when it falls on a weekend. Two together, like Christmas, both move. */
function moved(y: number, ...days: Day[]): Date[] {
  const own = days.map((d) => at(y, d));
  const taken = new Set(own.filter((x) => x.getDay() % 6).map(Number));
  return [...own, ...own.filter((x) => x.getDay() % 6 === 0).map((x) => {
    let n = add(x, 1);
    while (n.getDay() % 6 === 0 || taken.has(Number(n))) n = add(n, 1);
    taken.add(Number(n));
    return n;
  })];
}

/** Only from a Sunday, to the Monday. */
const fromSunday = (y: number, ...days: Day[]) => days.flatMap((d) => { const x = at(y, d); return x.getDay() ? [x] : [x, add(x, 1)]; });
/** To the nearest weekday: back from a Saturday, on from a Sunday. */
const nearest = (x: Date) => (x.getDay() === 6 ? [x, add(x, -1)] : x.getDay() ? [x] : [x, add(x, 1)]);

/** Matariki follows the moon, so New Zealand set its dates in law. */
const MATARIKI: Record<number, Day> = { 2026: [7, 10], 2027: [6, 25], 2028: [7, 14], 2029: [7, 6], 2030: [6, 21], 2031: [7, 11], 2032: [7, 2] };

const RULES: Record<string, (y: number, friday: Date, monday: Date) => Date[]> = {
  "GB-EAW": (y, f, m) => [...moved(y, [1, 1]), f, m, nth(y, 5, 1), lastMonday(y, 5), lastMonday(y, 8), ...moved(y, [12, 25], [12, 26])],
  "GB-SCT": (y, f) => [...moved(y, [1, 1], [1, 2]), f, nth(y, 5, 1), lastMonday(y, 5), nth(y, 8, 1), ...moved(y, [11, 30]), ...moved(y, [12, 25], [12, 26])],
  "GB-NIR": (y, f, m) => [...moved(y, [1, 1]), ...moved(y, [3, 17]), f, m, nth(y, 5, 1), lastMonday(y, 5), ...moved(y, [7, 12]), lastMonday(y, 8), ...moved(y, [12, 25], [12, 26])],
  // St Brigid's Day is the first Monday in February, unless the 1st is a Friday.
  IE: (y, _, m) => [at(y, [1, 1]), at(y, [2, 1]).getDay() === 5 ? at(y, [2, 1]) : nth(y, 2, 1), at(y, [3, 17]), m, nth(y, 5, 1), nth(y, 6, 1), nth(y, 8, 1), lastMonday(y, 10), at(y, [12, 25]), at(y, [12, 26])],
  US: (y) => [
    ...([[1, 1], [6, 19], [7, 4], [11, 11], [12, 25]] as Day[]).flatMap((d) => nearest(at(y, d))), ...nearest(at(y + 1, [1, 1])),
    nth(y, 1, 3), nth(y, 2, 3), lastMonday(y, 5), nth(y, 9, 1), nth(y, 10, 2), nth(y, 11, 4, 4),
  ],
  // Victoria Day is the last Monday before 25 May.
  CA: (y, f) => [at(y, [1, 1]), f, add(at(y, [5, 24]), -((at(y, [5, 24]).getDay() + 6) % 7)), at(y, [7, 1]), nth(y, 9, 1), at(y, [9, 30]), nth(y, 10, 2), at(y, [11, 11]), at(y, [12, 25]), at(y, [12, 26])],
  AU: (y, f, m) => [...moved(y, [1, 1]), ...moved(y, [1, 26]), f, m, at(y, [4, 25]), ...moved(y, [12, 25], [12, 26])],
  NZ: (y, f, m) => [...moved(y, [1, 1], [1, 2]), ...moved(y, [2, 6]), f, m, ...moved(y, [4, 25]), nth(y, 6, 1), ...(MATARIKI[y] ? [at(y, MATARIKI[y])] : []), nth(y, 10, 4), ...moved(y, [12, 25], [12, 26])],
  ZA: (y, f, m) => [f, m, ...fromSunday(y, [1, 1], [3, 21], [4, 27], [5, 1], [6, 16], [8, 9], [9, 24], [12, 16], [12, 25], [12, 26])],
};

/** The holidays in each month of a year, as days of the month. None for a country we don't have. */
export function holidays(country: string, year: number): number[][] {
  const out: number[][] = Array.from({ length: 12 }, () => []);
  const sunday = easter(year);
  for (const d of RULES[country]?.(year, add(sunday, -2), add(sunday, 1)) ?? [])
    if (d.getFullYear() === year && !out[d.getMonth()].includes(d.getDate())) out[d.getMonth()].push(d.getDate());
  return out.map((m) => m.sort((a, b) => a - b));
}

/**
 * Where they probably are, from their browser. Its clock says more than its language, which is often American wherever
 * it is. A country we don't have is "", with nothing printed, never a guess at the nearest.
 */
export function countryFrom(zone: string, language: string): string {
  if (zone === "Europe/London") return "GB-EAW";
  if (zone === "Europe/Belfast") return "GB-NIR";
  if (zone === "Europe/Dublin") return "IE";
  if (zone === "Africa/Johannesburg") return "ZA";
  if (zone === "Pacific/Auckland" || zone === "Pacific/Chatham") return "NZ";
  if (zone.startsWith("Australia/")) return "AU";
  if (/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Moncton|Montreal|Whitehorse|Yellowknife|Iqaluit)$/.test(zone)) return "CA";
  if (/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Indiana\/.+|Kentucky\/.+|Indianapolis|Louisville)|Pacific\/Honolulu)$/.test(zone)) return "US";
  // Away from home, perhaps. A region other than America's was chosen by someone.
  const region = /-([A-Z]{2})\b/.exec(language)?.[1] ?? "";
  return region === "GB" ? "GB-EAW" : region !== "US" && RULES[region] ? region : "";
}

const NONE = "none";

/** Whose holidays their calendar has: the country they chose, or where they seem to be. */
export function countryOf(b: Book): Country | undefined {
  const chose = str(b, "c6.country");
  const id = chose || (typeof navigator === "undefined" ? "" : countryFrom(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "", navigator.language ?? ""));
  return id === NONE ? undefined : COUNTRIES.find((c) => c.id === id);
}
