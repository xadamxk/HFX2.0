import { applyChristmasLights } from "./christmas/ChristmasLights";
import { applySnow } from "./christmas/Snow";
import { applySnowPiles } from "./christmas/SnowPiles";
import { annualWindow, isInWindow, WindowForYear } from "./dateWindow";
import { applyConfetti } from "./newyear/Confetti";
import { applyGoldSparkles } from "./lunarnewyear/GoldSparkles";
import { applyLanterns } from "./lunarnewyear/Lanterns";
import { lunarNewYearWindow } from "./lunarnewyear/dates";
import { isOn, SEASONAL_SETTINGS } from "./settings";
import { applyClovers } from "./stpatricks/Clovers";
import { applyShamrockLights } from "./stpatricks/ShamrockLights";
import { goodWillMondayWindow } from "./goodwillmonday/dates";
import { applyOmniLights } from "./goodwillmonday/OmniLights";
import { applyBatsAndGhosts } from "./halloween/BatsAndGhosts";
import { applyCobwebs } from "./halloween/Cobwebs";
import { applyPumpkinLights } from "./halloween/PumpkinLights";
import { applyHeartLights } from "./valentines/HeartLights";
import { applyHearts } from "./valentines/Hearts";

type Settings = Record<string, any>;

/**
 * A holiday's effects, by kind, so the feature's settings can switch each kind
 * on or off for every holiday at once.
 */
export interface Holiday {
  /** Stable id, saved as the Holiday setting's value when picked. */
  id: string;
  name: string;
  window: WindowForYear;
  /** String of lights on thread posts and title bars; follows the Holiday Lights setting. */
  lights?: () => void;
  /** Pieces falling or floating across the page; follows the Drifting Particles setting. */
  particles?: (settings: Settings) => void;
  /** Anything else, always shown, e.g. snow piled on headers. */
  decorations?: (settings: Settings) => void;
}

/**
 * Every holiday with effects. When windows overlap, the first one listed wins.
 * To add a holiday: add a folder under src/seasonal/ with its effects and an
 * entry here; it's then listed in the Holiday setting automatically.
 */
export const HOLIDAYS: Holiday[] = [
  {
    id: "christmas",
    name: "Christmas",
    // One week before Christmas, through Boxing Day
    window: annualWindow({ month: 12, day: 18 }, { month: 12, day: 26 }),
    lights: applyChristmasLights,
    particles: applySnow,
    decorations: applySnowPiles,
  },
  {
    id: "newYear",
    name: "New Year",
    // New Year's Eve and New Year's Day
    window: annualWindow({ month: 12, day: 31 }, { month: 1, day: 1 }),
    particles: applyConfetti,
  },
  {
    id: "lunarNewYear",
    name: "Lunar New Year",
    // Moves each year; New Year's Eve through the third day. Listed before
    // Valentine's Day so it wins the years they overlap (e.g. 2029).
    window: lunarNewYearWindow,
    lights: applyLanterns,
    particles: applyGoldSparkles,
  },
  {
    id: "valentines",
    name: "Valentine's Day",
    // The two days before, and Valentine's Day itself
    window: annualWindow({ month: 2, day: 12 }, { month: 2, day: 14 }),
    lights: applyHeartLights,
    particles: applyHearts,
  },
  {
    id: "stPatricks",
    name: "St. Patrick's Day",
    // The day before, and St. Patrick's Day itself
    window: annualWindow({ month: 3, day: 16 }, { month: 3, day: 17 }),
    lights: applyShamrockLights,
    particles: applyClovers,
  },
  {
    id: "goodWillMonday",
    name: "Good Will Monday",
    // HF's own holiday: the first Monday of June
    window: goodWillMondayWindow,
    lights: applyOmniLights,
  },
  {
    id: "halloween",
    name: "Halloween",
    // The week leading up to Halloween
    window: annualWindow({ month: 10, day: 24 }, { month: 10, day: 31 }),
    lights: applyPumpkinLights,
    particles: applyBatsAndGhosts,
    decorations: applyCobwebs,
  },
];

/** Show a holiday's effects on the current page, as far as the settings allow. */
export function applyHoliday(holiday: Holiday, settings: Settings): void {
  if (holiday.lights && isOn(settings, SEASONAL_SETTINGS.HOLIDAY_LIGHTS)) {
    holiday.lights();
  }
  if (
    holiday.particles &&
    isOn(settings, SEASONAL_SETTINGS.DRIFTING_PARTICLES)
  ) {
    holiday.particles(settings);
  }
  holiday.decorations?.(settings);
}

export function activeHoliday(
  now: Date,
  holidays: Holiday[] = HOLIDAYS
): Holiday | undefined {
  return holidays.find((holiday) => isInWindow(holiday.window, now));
}

export function findHoliday(id: string): Holiday | undefined {
  return HOLIDAYS.find((holiday) => holiday.id === id);
}
