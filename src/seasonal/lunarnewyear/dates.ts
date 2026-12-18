import { MonthDay, movingWindow } from "../dateWindow";

/**
 * First day of Lunar New Year, which moves each year with the lunar calendar.
 * Extend this table before 2040 runs out; years without an entry show nothing.
 */
export const LUNAR_NEW_YEAR_DATES: Record<number, MonthDay> = {
  2025: { month: 1, day: 29 },
  2026: { month: 2, day: 17 },
  2027: { month: 2, day: 6 },
  2028: { month: 1, day: 26 },
  2029: { month: 2, day: 13 },
  2030: { month: 2, day: 3 },
  2031: { month: 1, day: 23 },
  2032: { month: 2, day: 11 },
  2033: { month: 1, day: 31 },
  2034: { month: 2, day: 19 },
  2035: { month: 2, day: 8 },
  2036: { month: 1, day: 28 },
  2037: { month: 2, day: 15 },
  2038: { month: 2, day: 4 },
  2039: { month: 1, day: 24 },
  2040: { month: 2, day: 12 },
};

/** New Year's Eve through the third day of the new year. */
export const lunarNewYearWindow = movingWindow(LUNAR_NEW_YEAR_DATES, 1, 3);
