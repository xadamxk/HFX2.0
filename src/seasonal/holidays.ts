import { applyChristmasLights } from "./christmas/ChristmasLights";
import { applySnow } from "./christmas/Snow";
import { applySnowPiles } from "./christmas/SnowPiles";
import { annualWindow, isInWindow, WindowForYear } from "./dateWindow";
import { applyConfetti } from "./newyear/Confetti";

export interface Holiday {
  /** Stable id, saved as the dev preview setting's value. */
  id: string;
  name: string;
  window: WindowForYear;
  /** Apply the holiday's effects to the current page using the feature's settings. */
  apply: (settings: Record<string, any>) => void;
}

/**
 * Every holiday with effects. When windows overlap, the first one listed wins.
 * To add a holiday: add a folder under src/seasonal/ with its effects, an entry
 * here, and its user settings on the SeasonalEffects feature.
 */
export const HOLIDAYS: Holiday[] = [
  {
    id: "christmas",
    name: "Christmas",
    // One week before Christmas, through Boxing Day
    window: annualWindow({ month: 12, day: 18 }, { month: 12, day: 26 }),
    apply: (settings) => {
      applyChristmasLights(settings);
      applySnow(settings);
      applySnowPiles(settings);
    },
  },
  {
    id: "newYear",
    name: "New Year",
    // New Year's Eve and New Year's Day
    window: annualWindow({ month: 12, day: 31 }, { month: 1, day: 1 }),
    apply: () => applyConfetti(),
  },
];

export function activeHoliday(
  now: Date,
  holidays: Holiday[] = HOLIDAYS
): Holiday | undefined {
  return holidays.find((holiday) => isInWindow(holiday.window, now));
}

export function findHoliday(id: string): Holiday | undefined {
  return HOLIDAYS.find((holiday) => holiday.id === id);
}
