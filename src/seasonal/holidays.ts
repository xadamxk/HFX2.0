import { applyChristmasLights } from "./christmas/ChristmasLights";
import { applySnow } from "./christmas/Snow";
import { applySnowPiles } from "./christmas/SnowPiles";
import { annualWindow, isInWindow, WindowForYear } from "./dateWindow";
import { applyConfetti } from "./newyear/Confetti";
import { applyGoldSparkles } from "./lunarnewyear/GoldSparkles";
import { applyLanterns } from "./lunarnewyear/Lanterns";
import { lunarNewYearWindow } from "./lunarnewyear/dates";
import { applyClovers } from "./stpatricks/Clovers";
import { applyShamrockLights } from "./stpatricks/ShamrockLights";
import { applyHeartLights } from "./valentines/HeartLights";
import { applyHearts } from "./valentines/Hearts";

export interface Holiday {
  /** Stable id, saved as the Holiday setting's value when picked. */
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
  {
    id: "lunarNewYear",
    name: "Lunar New Year",
    // Moves each year; New Year's Eve through the third day. Listed before
    // Valentine's Day so it wins the years they overlap (e.g. 2029).
    window: lunarNewYearWindow,
    apply: (settings) => {
      applyLanterns(settings);
      applyGoldSparkles();
    },
  },
  {
    id: "valentines",
    name: "Valentine's Day",
    // The two days before, and Valentine's Day itself
    window: annualWindow({ month: 2, day: 12 }, { month: 2, day: 14 }),
    apply: (settings) => {
      applyHeartLights(settings);
      applyHearts();
    },
  },
  {
    id: "stPatricks",
    name: "St. Patrick's Day",
    // The day before, and St. Patrick's Day itself
    window: annualWindow({ month: 3, day: 16 }, { month: 3, day: 17 }),
    apply: (settings) => {
      applyShamrockLights(settings);
      applyClovers();
    },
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
