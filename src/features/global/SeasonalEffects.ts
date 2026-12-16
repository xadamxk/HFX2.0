import { Checkbox } from "../../configuration/configurables/Checkbox";
import { Dropdown } from "../../configuration/configurables/Dropdown";
import { Feature } from "../../core/Feature";
import Global from "../../sections/Global";
import {
  activeHoliday,
  findHoliday,
  Holiday,
  HOLIDAYS,
} from "../../seasonal/holidays";
import {
  AUTO_HOLIDAY,
  CHRISTMAS_PALETTES,
  SEASONAL_FEATURE_NAME,
  SEASONAL_SETTINGS,
  SNOW_DENSITIES,
} from "../../seasonal/settings";

class SeasonalEffects extends Feature {
  constructor() {
    super({
      id: "SeasonalEffects",
      section: Global,
      name: SEASONAL_FEATURE_NAME,
      enabled: true,
      description:
        "Adds festive effects around holidays: Christmas (Dec 18–26), New Year (Dec 31–Jan 1), Lunar New Year (around its date each year), Valentine's Day (Feb 12–14) and St. Patrick's Day (Mar 16–17).",
      configurables: [
        new Dropdown({
          id: SEASONAL_SETTINGS.HOLIDAY,
          label: "Holiday",
          description:
            "Auto shows each holiday's effects on its dates. Pick a holiday to show its effects all year instead.",
          default: AUTO_HOLIDAY,
          options: [
            { label: "Auto (by date)", value: AUTO_HOLIDAY },
            ...HOLIDAYS.map((holiday) => ({
              label: holiday.name,
              value: holiday.id,
            })),
          ],
        }),
        new Dropdown({
          id: SEASONAL_SETTINGS.CHRISTMAS_PALETTE,
          label: "Christmas Light Colors",
          description: "Colors of the Christmas lights.",
          default: CHRISTMAS_PALETTES.MULTICOLOR,
          options: [
            { label: "Multicolor", value: CHRISTMAS_PALETTES.MULTICOLOR },
            { label: "Warm White", value: CHRISTMAS_PALETTES.WARM_WHITE },
          ],
        }),
        new Checkbox({
          id: SEASONAL_SETTINGS.TWINKLE,
          label: "Twinkle",
          description:
            "Animates the holiday lights on posts. Always off when your system asks for reduced motion.",
          default: true,
        }),
        new Dropdown({
          id: SEASONAL_SETTINGS.CHRISTMAS_SNOW_DENSITY,
          label: "Snow Amount",
          description:
            "How heavily the Christmas snow falls, and how deep it piles on headers.",
          default: SNOW_DENSITIES.MEDIUM,
          options: [
            { label: "Light", value: SNOW_DENSITIES.LIGHT },
            { label: "Medium", value: SNOW_DENSITIES.MEDIUM },
            { label: "Heavy", value: SNOW_DENSITIES.HEAVY },
          ],
        }),
      ],
    });
  }

  run(settings: any) {
    const holiday = this.holidayToShow(settings, new Date());
    if (!holiday) return;
    this.logger.debug(`Applying ${holiday.name} effects.`);
    holiday.apply(settings);
  }

  /** The holiday the user picked, or on Auto (or an unknown pick) the one whose dates include `now`. */
  holidayToShow(settings: any, now: Date): Holiday | undefined {
    const chosen = settings?.[SEASONAL_SETTINGS.HOLIDAY];
    if (chosen && chosen !== AUTO_HOLIDAY) {
      const holiday = findHoliday(chosen);
      if (holiday) return holiday;
    }
    return activeHoliday(now);
  }
}

export default new SeasonalEffects();
