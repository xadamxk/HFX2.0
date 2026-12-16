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

/** A holiday's window for a given year, so moving holidays (e.g. Easter) can be computed later. */
export type WindowForYear = (year: number) => DateWindow;

/** A window on the same dates every year. */
export function annualWindow(start: MonthDay, end: MonthDay): WindowForYear {
  return () => ({ start, end });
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
    const endYear = wrapsYear(window) ? startYear + 1 : startYear;
    const start = new Date(startYear, window.start.month - 1, window.start.day);
    // Exclusive end: midnight after the last day. Date handles month/leap overflow.
    const end = new Date(endYear, window.end.month - 1, window.end.day + 1);
    return now >= start && now < end;
  });
}
