/** A calendar day. `month` is 1–12. */
export interface MonthDay {
  month: number;
  day: number;
}

/** Whole days, both ends inclusive. An end before the start runs into the next year. */
export interface DateWindow {
  start: MonthDay;
  end: MonthDay;
}

/**
 * A holiday's window for a given year, so moving holidays (e.g. Lunar New Year)
 * can differ per year. Undefined means no window that year.
 */
export type WindowForYear = (year: number) => DateWindow | undefined;

/** A window on the same dates every year. */
export function annualWindow(start: MonthDay, end: MonthDay): WindowForYear {
  return () => ({ start, end });
}

/**
 * A window around a date that moves each year, from `before` days before it to
 * `after` days after it. Years missing from `dates` have no window.
 */
export function movingWindow(
  dates: Record<number, MonthDay>,
  before: number,
  after: number
): WindowForYear {
  const monthDay = (date: Date): MonthDay => ({
    month: date.getMonth() + 1,
    day: date.getDate(),
  });
  return (year) => {
    const date = dates[year];
    if (!date) return undefined;
    // Date handles crossing month ends, e.g. Jan 31 + 3 days
    return {
      start: monthDay(new Date(year, date.month - 1, date.day - before)),
      end: monthDay(new Date(year, date.month - 1, date.day + after)),
    };
  };
}

function wrapsYear({ start, end }: DateWindow): boolean {
  return (
    end.month < start.month ||
    (end.month === start.month && end.day < start.day)
  );
}

/**
 * Whether `now` falls inside the window, in the browser's local time.
 * Checks the window starting this year and the one that started last year,
 * so a window that wraps into January (e.g. Dec 28 → Jan 2) still matches.
 */
export function isInWindow(windowForYear: WindowForYear, now: Date): boolean {
  const year = now.getFullYear();
  return [year, year - 1].some((startYear) => {
    const window = windowForYear(startYear);
    if (!window) return false;
    const endYear = wrapsYear(window) ? startYear + 1 : startYear;
    const start = new Date(startYear, window.start.month - 1, window.start.day);
    // Exclusive end: midnight after the last day. Date handles month/leap overflow.
    const end = new Date(endYear, window.end.month - 1, window.end.day + 1);
    return now >= start && now < end;
  });
}
