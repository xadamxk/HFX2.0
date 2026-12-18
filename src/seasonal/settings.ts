/** Settings keys on the SeasonalEffects feature, shared with the holiday effects. */
export enum SEASONAL_SETTINGS {
  /** Which holiday to show: AUTO_HOLIDAY follows the calendar, or a holiday id shows it all year. */
  HOLIDAY = "holiday",
  /** Snow, confetti, hearts and other pieces falling or floating across the page. */
  DRIFTING_PARTICLES = "driftingParticles",
  /** Each holiday's string of lights on thread posts and title bars. */
  HOLIDAY_LIGHTS = "holidayLights",
  /** How many drifting particles there are (and how deep Christmas snow piles). */
  PARTICLE_AMOUNT = "particleAmount",
}

export const AUTO_HOLIDAY = "auto";

export enum PARTICLE_AMOUNTS {
  LIGHT = "light",
  MEDIUM = "medium",
  HEAVY = "heavy",
}

/** Multiplier on every particle effect's piece count, per amount. */
export const PARTICLE_SCALE: Record<PARTICLE_AMOUNTS, number> = {
  [PARTICLE_AMOUNTS.LIGHT]: 0.5,
  [PARTICLE_AMOUNTS.MEDIUM]: 1,
  [PARTICLE_AMOUNTS.HEAVY]: 1.8,
};

type Settings = Record<string, any>;

/** The chosen particle amount, falling back to light (the default) when unset or unknown. */
export function particleAmount(settings: Settings): PARTICLE_AMOUNTS {
  const value = settings[SEASONAL_SETTINGS.PARTICLE_AMOUNT];
  return Object.values(PARTICLE_AMOUNTS).includes(value)
    ? (value as PARTICLE_AMOUNTS)
    : PARTICLE_AMOUNTS.LIGHT;
}

/** Whether an on/off setting is on. Unset means on, as both default to on. */
export function isOn(settings: Settings, key: SEASONAL_SETTINGS): boolean {
  return settings[key] !== false;
}

/** Feature name, recorded with selector errors from the effects. */
export const SEASONAL_FEATURE_NAME = "Seasonal Effects";
