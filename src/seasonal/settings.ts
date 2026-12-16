/** Settings keys on the SeasonalEffects feature, shared with the holiday effects. */
export enum SEASONAL_SETTINGS {
  CHRISTMAS_PALETTE = "christmasPalette",
  CHRISTMAS_SNOW_DENSITY = "christmasSnowDensity",
  TWINKLE = "twinkle",
  /** Which holiday to show: AUTO_HOLIDAY follows the calendar, or a holiday id shows it all year. */
  HOLIDAY = "holiday",
}

export const AUTO_HOLIDAY = "auto";

export enum CHRISTMAS_PALETTES {
  MULTICOLOR = "multicolor",
  WARM_WHITE = "warmWhite",
}

export enum SNOW_DENSITIES {
  LIGHT = "light",
  MEDIUM = "medium",
  HEAVY = "heavy",
}

/** Feature name, recorded with selector errors from the effects. */
export const SEASONAL_FEATURE_NAME = "Seasonal Effects";
