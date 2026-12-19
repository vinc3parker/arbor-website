// Which twelve months a plan covers (docs/arbor-year.md §2). From 1 November
// to 31 January it's the calendar year ("Plan 2027"); any other month it's
// this month to the same month next year. Seasons are named by their months,
// so they work in either hemisphere.

export type SeasonKey = "s1" | "s2" | "s3" | "s4";
export const SEASON_KEYS: SeasonKey[] = ["s1", "s2", "s3", "s4"];

export interface Season {
  key: SeasonKey;
  /** "Jan to Mar". */
  label: string;
  /** 'YYYY-MM-DD', the first day. */
  startsOn: string;
  /** 'YYYY-MM-DD', the last day. */
  endsOn: string;
}

export interface YearPeriod {
  mode: "calendar" | "rolling";
  /** "2027", or null for a rolling year. */
  year: number | null;
  /** "Your 2027" or "Your year ahead": what the result and Core call it. */
  title: string;
  /** "Your 2027 is…" / "Your year ahead is…". */
  subject: string;
  /** "Plan 2027" / "Plan your next twelve months". */
  cta: string;
  from: string;
  to: string;
  /** "December": for "By December, I want to…". */
  endMonth: string;
  seasons: Season[];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** 'YYYY-MM-DD' for a year and a 0-based month (which may run past 11). */
function firstOf(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-01`;
}

function lastOf(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month + 1, 0));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function periodFor(now: Date = new Date()): YearPeriod {
  const month = now.getMonth();
  const thisYear = now.getFullYear();
  const calendar = month === 10 || month === 11 || month === 0;
  const startYear = calendar ? (month === 0 ? thisYear : thisYear + 1) : thisYear;
  const startMonth = calendar ? 0 : month;

  const seasons: Season[] = SEASON_KEYS.map((key, i) => {
    const m = startMonth + i * 3;
    return {
      key,
      label: `${MONTHS[m % 12]} to ${MONTHS[(m + 2) % 12]}`,
      startsOn: firstOf(startYear, m),
      endsOn: lastOf(startYear, m + 2),
    };
  });
  const endMonth = MONTHS_LONG[(startMonth + 11) % 12];

  return calendar
    ? {
        mode: "calendar",
        year: startYear,
        title: `Your ${startYear}`,
        subject: `Your ${startYear}`,
        cta: `Plan ${startYear}`,
        from: seasons[0].startsOn,
        to: seasons[3].endsOn,
        endMonth,
        seasons,
      }
    : {
        mode: "rolling",
        year: null,
        title: "Your year ahead",
        subject: "Your year ahead",
        cta: "Plan your next twelve months",
        from: seasons[0].startsOn,
        to: seasons[3].endsOn,
        endMonth,
        seasons,
      };
}

/** The landing page's headline for today. */
export function landingHeadline(period: YearPeriod): string {
  return period.year ? `What's your ${period.year}?` : "What's your next twelve months?";
}

/** The season a day falls in, or null when it's outside the year. */
export function seasonOf(period: Pick<YearPeriod, "seasons">, day: string): Season | null {
  return period.seasons.find((s) => day >= s.startsOn && day <= s.endsOn) ?? null;
}
