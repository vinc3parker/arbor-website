import { list, str, type Book } from "./book.ts";
import type { Mark } from "./derive.ts";

// The days already printed on the calendar on pages 26 to 29 (docs/arbor-year.md §5.7). They're worked out here from each
// country's rules, so nothing is looked up and nothing leaves the device. Only the days a whole country has off: not a
// state's or a province's own. Where one falls on a weekend and is moved, both days are marked. Britain's calendars have
// the days people plan around too, like Mother's Day, and those can be taken out.

export interface Country { id: string; name: string }

export const COUNTRIES: Country[] = [
  { id: "GB-EAW", name: "England and Wales" },
  { id: "GB-SCT", name: "Scotland" },
  { id: "GB-NIR", name: "Northern Ireland" },
  { id: "IE", name: "Ireland" },
  { id: "US", name: "United States" },
  { id: "CA", name: "Canada" },
  { id: "AU", name: "Australia" },
  { id: "NZ", name: "New Zealand" },
  { id: "ZA", name: "South Africa" },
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

export interface Printed {
  day: number;
  /** As it's called there, and shorter where the page needs it. */
  name: string;
  short?: string;
  mark: Mark;
  /** Not a day off, only one people plan around. It has a name to take it out by. */
  id?: string;
}
type Named = Omit<Printed, "day"> & { on: Date };
type Rest = Partial<Omit<Printed, "day" | "name">>;
const named = (on: Date, name: string, more?: Rest): Named => ({ on, name, mark: "sun", ...more });
type Fixed = [Day, string, Rest?];

/** One that's moved to the next working day when it falls on a weekend. Two together, like Christmas, both move. */
function moved(y: number, off: string, ...days: Fixed[]): Named[] {
  const own = days.map(([d, name, more]) => named(at(y, d), name, more));
  const taken = new Set(own.filter((x) => x.on.getDay() % 6).map((x) => Number(x.on)));
  return [...own, ...own.filter((x) => x.on.getDay() % 6 === 0).map((x) => {
    let n = add(x.on, 1);
    while (n.getDay() % 6 === 0 || taken.has(Number(n))) n = add(n, 1);
    taken.add(Number(n));
    return named(n, off);
  })];
}

/** Only from a Sunday, to the Monday. */
const fromSunday = (y: number, ...days: Fixed[]): Named[] => days.flatMap(([d, name, more]) => { const x = at(y, d); return [named(x, name, more), ...(x.getDay() ? [] : [named(add(x, 1), "Public holiday")])]; });
/** To the nearest weekday: back from a Saturday, on from a Sunday. */
const nearest = (x: Date, name: string, more?: Rest): Named[] => [named(x, name, more), ...(x.getDay() % 6 ? [] : [named(add(x, x.getDay() ? -1 : 1), "Day off")])];

const NEW: Fixed = [[1, 1], "New Year’s Day", { mark: "glass" }];
const XMAS: Fixed = [[12, 25], "Christmas Day", { short: "Christmas", mark: "gift" }];
const BOXING: Fixed = [[12, 26], "Boxing Day", { mark: "gift" }];
const NATION: Rest = { mark: "flag" };
const fixed = (y: number, ...all: Fixed[]): Named[] => all.map(([d, name, more]) => named(at(y, d), name, more));
const BANK = "Bank holiday";
const friday = (f: Date) => named(f, "Good Friday");
const monday = (m: Date) => named(m, "Easter Monday");

/** Matariki follows the moon, so New Zealand set its dates in law. */
const MATARIKI: Record<number, Day> = { 2026: [7, 10], 2027: [6, 25], 2028: [7, 14], 2029: [7, 6], 2030: [6, 21], 2031: [7, 11], 2032: [7, 2] };

const RULES: Record<string, (y: number, f: Date, m: Date) => Named[]> = {
  "GB-EAW": (y, f, m) => [...moved(y, BANK, NEW), friday(f), monday(m), ...[nth(y, 5, 1), lastMonday(y, 5), lastMonday(y, 8)].map((d) => named(d, BANK)), ...moved(y, BANK, XMAS, BOXING)],
  "GB-SCT": (y, f) => [...moved(y, BANK, NEW, [[1, 2], "2 January", { short: BANK }]), friday(f), ...[nth(y, 5, 1), lastMonday(y, 5), nth(y, 8, 1)].map((d) => named(d, BANK)), ...moved(y, BANK, [[11, 30], "St Andrew’s Day", NATION]), ...moved(y, BANK, XMAS, BOXING)],
  "GB-NIR": (y, f, m) => [...moved(y, BANK, NEW), ...moved(y, BANK, [[3, 17], "St Patrick’s Day", NATION]), friday(f), monday(m), ...[nth(y, 5, 1), lastMonday(y, 5), lastMonday(y, 8)].map((d) => named(d, BANK)), ...moved(y, BANK, [[7, 12], "The Twelfth", NATION]), ...moved(y, BANK, XMAS, BOXING)],
  // St Brigid's Day is the first Monday in February, unless the 1st is a Friday.
  IE: (y, _, m) => [...fixed(y, NEW, [[3, 17], "St Patrick’s Day", NATION], XMAS, [[12, 26], "St Stephen’s Day", { mark: "gift" }]), named(at(y, [2, 1]).getDay() === 5 ? at(y, [2, 1]) : nth(y, 2, 1), "St Brigid’s Day"), monday(m), ...[nth(y, 5, 1), nth(y, 6, 1), nth(y, 8, 1), lastMonday(y, 10)].map((d) => named(d, BANK))],
  US: (y) => [
    ...([NEW, [[6, 19], "Juneteenth", NATION], [[7, 4], "Independence Day", NATION], [[11, 11], "Veterans Day", NATION], XMAS] as Fixed[]).flatMap(([d, name, more]) => nearest(at(y, d), name, more)), ...nearest(at(y + 1, [1, 1]), "New Year’s Day"),
    named(nth(y, 1, 3), "Martin Luther King Jr. Day", { short: "MLK Day" }), named(nth(y, 2, 3), "Presidents’ Day"), named(lastMonday(y, 5), "Memorial Day"), named(nth(y, 9, 1), "Labor Day"), named(nth(y, 10, 2), "Columbus Day"), named(nth(y, 11, 4, 4), "Thanksgiving"),
  ],
  // Victoria Day is the last Monday before 25 May.
  CA: (y, f) => [...fixed(y, NEW, [[7, 1], "Canada Day", NATION], [[9, 30], "National Day for Truth and Reconciliation", { short: "Reconciliation" }], [[11, 11], "Remembrance Day"], XMAS, BOXING), friday(f), named(add(at(y, [5, 24]), -((at(y, [5, 24]).getDay() + 6) % 7)), "Victoria Day"), named(nth(y, 9, 1), "Labour Day"), named(nth(y, 10, 2), "Thanksgiving")],
  AU: (y, f, m) => [...moved(y, "Public holiday", NEW), ...moved(y, "Public holiday", [[1, 26], "Australia Day", NATION]), friday(f), monday(m), ...fixed(y, [[4, 25], "Anzac Day"]), ...moved(y, "Public holiday", XMAS, BOXING)],
  NZ: (y, f, m) => [...moved(y, "Public holiday", NEW, [[1, 2], "2 January", { short: "Holiday" }]), ...moved(y, "Public holiday", [[2, 6], "Waitangi Day", NATION]), friday(f), monday(m), ...moved(y, "Public holiday", [[4, 25], "Anzac Day"]), named(nth(y, 6, 1), "King’s Birthday"), ...(MATARIKI[y] ? [named(at(y, MATARIKI[y]), "Matariki", { mark: "spark" })] : []), named(nth(y, 10, 4), "Labour Day"), ...moved(y, "Public holiday", XMAS, BOXING)],
  ZA: (y, f, m) => [friday(f), named(m, "Family Day"), ...fromSunday(y, NEW, [[3, 21], "Human Rights Day"], [[4, 27], "Freedom Day", NATION], [[5, 1], "Workers’ Day"], [[6, 16], "Youth Day"], [[8, 9], "Women’s Day"], [[9, 24], "Heritage Day"], [[12, 16], "Day of Reconciliation", { short: "Reconciliation" }], XMAS, [[12, 26], "Day of Goodwill"])],
};

/** What people in Britain plan around, though nobody has it off. */
const around = (y: number, sunday: Date): Named[] => [
  named(add(sunday, -47), "Pancake Day", { id: "pancake", mark: "pan" }), named(at(y, [2, 14]), "Valentine’s Day", { id: "valentine", short: "Valentine’s", mark: "heart" }),
  named(add(sunday, -21), "Mother’s Day", { id: "mother", mark: "flower" }), named(sunday, "Easter Sunday", { id: "easter", mark: "egg" }), named(nth(y, 6, 3, 0), "Father’s Day", { id: "father", mark: "tie" }),
  named(at(y, [10, 31]), "Halloween", { id: "halloween", mark: "pumpkin" }), named(at(y, [11, 5]), "Bonfire Night", { id: "bonfire", mark: "spark" }),
  named(at(y, [12, 24]), "Christmas Eve", { id: "eve", mark: "tree" }), named(at(y, [12, 31]), "New Year’s Eve", { id: "newyear", mark: "glass" }),
];

/** A year's printed days, a month at a time, one to a day. None for a country we don't have. */
export function printedDays(country: string, year: number): Printed[][] {
  const out: Printed[][] = Array.from({ length: 12 }, () => []);
  const sunday = easter(year);
  const all = [...(RULES[country]?.(year, add(sunday, -2), add(sunday, 1)) ?? []), ...(country.startsWith("GB-") ? around(year, sunday) : [])];
  for (const { on, ...x } of all) {
    const month = out[on.getMonth()];
    if (on.getFullYear() === year && !month.some((p) => p.day === on.getDate())) month.push({ day: on.getDate(), ...x });
  }
  return out.map((m) => m.sort((a, b) => a.day - b.day));
}

/** The holidays in each month of a year, as days of the month: only the ones people have off. */
export const holidays = (country: string, year: number): number[][] => printedDays(country, year).map((m) => m.filter((p) => !p.id).map((p) => p.day));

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

/** What's printed on their calendar, without the days they've taken out. */
export function printed(b: Book): Printed[][] {
  const where = countryOf(b);
  const out = list<string>(b, "c6.off");
  return (where ? printedDays(where.id, b.year) : []).map((m) => m.filter((p) => !p.id || !out.includes(p.id)));
}
