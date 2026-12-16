import { Checkbox } from "../../configuration/configurables/Checkbox";
import { Dropdown } from "../../configuration/configurables/Dropdown";
import { Feature } from "../../core/Feature";
import Global from "../../sections/Global";
import {
  activeHoliday,
  applyHoliday,
  findHoliday,
  Holiday,
  HOLIDAYS,
} from "../../seasonal/holidays";
import {
  AUTO_HOLIDAY,
  SEASONAL_FEATURE_NAME,
  PARTICLE_AMOUNTS,
  SEASONAL_SETTINGS,
} from "../../seasonal/settings";

class SeasonalEffects extends Feature {
  constructor() {
    super({
      id: "SeasonalEffects",
      section: Global,
      name: SEASONAL_FEATURE_NAME,
      enabled: true,
      description:
        "Adds festive effects around holidays: Christmas (Dec 18–26), New Year (Dec 31–Jan 1), Lunar New Year (around its date each year), Valentine's Day (Feb 12–14), St. Patrick's Day (Mar 16–17), Good Will Monday (first Monday of June) and Halloween (Oct 24–31).",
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
        new Checkbox({
          id: SEASONAL_SETTINGS.DRIFTING_PARTICLES,
          label: "Drifting Particles",
          description:
            "Snow, confetti, hearts, bats and other pieces falling or floating across the page. Always hidden when your system asks for reduced motion.",
          default: true,
        }),
        new Dropdown({
          id: SEASONAL_SETTINGS.PARTICLE_AMOUNT,
          label: "Drifting Particle Amount",
          description:
            "How many particles drift across the page for every holiday. Also sets how deep Christmas snow piles on headers.",
          default: PARTICLE_AMOUNTS.LIGHT,
          options: [
            { label: "Light", value: PARTICLE_AMOUNTS.LIGHT },
            { label: "Medium", value: PARTICLE_AMOUNTS.MEDIUM },
            { label: "Heavy", value: PARTICLE_AMOUNTS.HEAVY },
          ],
        }),
        new Checkbox({
          id: SEASONAL_SETTINGS.HOLIDAY_LIGHTS,
          label: "Holiday Lights",
          description:
            "Each holiday's string of lights along the top of posts in threads, and behind the title bars on forum and index pages.",
          default: true,
        }),
      ],
    });
  }

  run(settings: any) {
    const holiday = this.holidayToShow(settings, new Date());
    if (!holiday) return;
    this.logger.debug(`Applying ${holiday.name} effects.`);
    applyHoliday(holiday, settings);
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
