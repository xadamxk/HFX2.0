import { WindowForYear } from "../dateWindow";

/** HF's Good Will Monday: the first Monday of June. */
export function goodWillMonday(year: number): Date {
  const firstOfJune = new Date(year, 5, 1);
  // Days from June 1 to the next Monday (getDay: Sunday 0, Monday 1)
  const offset = (8 - firstOfJune.getDay()) % 7;
  return new Date(year, 5, 1 + offset);
}

/** Just the day itself. */
export const goodWillMondayWindow: WindowForYear = (year) => {
  const day = { month: 6, day: goodWillMonday(year).getDate() };
  return { start: day, end: day };
};
