import SeasonalEffects from "./SeasonalEffects";
import { Util } from "../../core/Util";
import { AUTO_HOLIDAY, SEASONAL_SETTINGS } from "../../seasonal/settings";
import { HOLIDAYS } from "../../seasonal/holidays";
import { Dropdown } from "../../configuration/configurables/Dropdown";
import { CONFETTI_ID } from "../../seasonal/newyear/Confetti";
import { HEARTS_ID } from "../../seasonal/valentines/Hearts";
import { HEART_PALETTE } from "../../seasonal/valentines/HeartLights";
import { DEFS_ID } from "../../seasonal/effects/LightStrand";
import { LANTERN_PALETTE } from "../../seasonal/lunarnewyear/Lanterns";
import { SPARKLES_ID } from "../../seasonal/lunarnewyear/GoldSparkles";
import { SHAMROCK_PALETTE } from "../../seasonal/stpatricks/ShamrockLights";
import { CLOVERS_ID } from "../../seasonal/stpatricks/Clovers";
import {
  STATIC_CLASS,
  STRAND_CLASS,
} from "../../seasonal/christmas/ChristmasLights";
import { SNOW_ID } from "../../seasonal/christmas/Snow";
import { PILE_CLASS, stopSnowPiles } from "../../seasonal/christmas/SnowPiles";

const threadPage = `<div class="post" id="post_1"><div class="post_wrapper">One</div></div>`;

const settings = (overrides: Record<string, unknown> = {}) => ({
  enabled: true,
  [SEASONAL_SETTINGS.TWINKLE]: true,
  [SEASONAL_SETTINGS.HOLIDAY]: AUTO_HOLIDAY,
  ...overrides,
});

const strandCount = () => document.querySelectorAll(`.${STRAND_CLASS}`).length;
const hasSnow = () => document.getElementById(SNOW_ID) !== null;

describe("SeasonalEffects", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = threadPage;
  });

  afterEach(() => {
    stopSnowPiles();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("touches nothing outside a holiday window", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 6, 4));

    SeasonalEffects.run(settings());

    expect(strandCount()).toBe(0);
    expect(hasSnow()).toBe(false);
    expect(document.head.children).toHaveLength(0);
  });

  it("hangs Christmas lights and snow during the Christmas window", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 20));

    SeasonalEffects.run(settings());

    expect(strandCount()).toBe(1);
    expect(hasSnow()).toBe(true);
  });

  it("snows on pages without posts", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 20));
    document.body.innerHTML = `<div id="content"></div>`;

    SeasonalEffects.run(settings());

    expect(hasSnow()).toBe(true);
    expect(strandCount()).toBe(0);
  });

  it("piles snow on headers", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 20));
    document.body.innerHTML = `<table><tr><td class="thead">Board Statistics</td></tr></table>`;

    SeasonalEffects.run(settings());

    expect(document.querySelector(`td.thead > .${PILE_CLASS}`)).not.toBeNull();
  });

  it("keeps only the style settings: lights, snow and piles have no on/off of their own", () => {
    const ids = SeasonalEffects.configurables?.map(
      (configurable) => configurable.id
    );

    expect(ids).toEqual(
      expect.arrayContaining([
        SEASONAL_SETTINGS.CHRISTMAS_PALETTE,
        SEASONAL_SETTINGS.TWINKLE,
        SEASONAL_SETTINGS.CHRISTMAS_SNOW_DENSITY,
      ])
    );
    ["christmasLights", "christmasSnow", "christmasSnowPiles"].forEach((id) =>
      expect(ids).not.toContain(id)
    );
  });

  it("shows nothing for Christmas when the feature is disabled", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 20));
    // As on any HF page: jsdom isn't on hackforums.net
    jest
      .spyOn(SeasonalEffects, "runnableSection")
      .mockReturnValue(SeasonalEffects.section);

    expect(SeasonalEffects.start({ ...settings(), enabled: false })).toBe(
      false
    );
    expect(strandCount()).toBe(0);
    expect(hasSnow()).toBe(false);
  });

  describe("New Year", () => {
    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(new Date(2026, 11, 31, 21));
      document.body.innerHTML = `<div id="content"></div>`;
    });

    it("shows only confetti on New Year's Eve: no Christmas effects", () => {
      SeasonalEffects.run(settings());

      expect(document.getElementById(CONFETTI_ID)).not.toBeNull();
      expect(hasSnow()).toBe(false);
      expect(document.body.children).toHaveLength(2);
    });

    it("has no setting of its own: confetti follows the feature being enabled", () => {
      expect(
        SeasonalEffects.configurables?.map((configurable) => configurable.id)
      ).not.toContain("newYearConfetti");
      // As on any HF page: jsdom isn't on hackforums.net
      jest
        .spyOn(SeasonalEffects, "runnableSection")
        .mockReturnValue(SeasonalEffects.section);

      expect(SeasonalEffects.start({ ...settings(), enabled: false })).toBe(
        false
      );
      expect(document.getElementById(CONFETTI_ID)).toBeNull();

      expect(SeasonalEffects.start(settings())).toBe(true);
      expect(document.getElementById(CONFETTI_ID)).not.toBeNull();
    });
  });

  describe("Valentine's Day", () => {
    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(new Date(2027, 1, 13, 20));
    });

    it("hangs heart lights on posts and floats hearts, with no Christmas or New Year effects", () => {
      SeasonalEffects.run(settings());

      expect(strandCount()).toBe(1);
      expect(
        document.getElementById(DEFS_ID)!.getAttribute("data-palette")
      ).toBe(HEART_PALETTE);
      expect(document.getElementById(HEARTS_ID)).not.toBeNull();
      expect(hasSnow()).toBe(false);
      expect(document.getElementById(CONFETTI_ID)).toBeNull();
    });

    it("floats hearts on pages without posts", () => {
      document.body.innerHTML = `<div id="content"></div>`;

      SeasonalEffects.run(settings());

      expect(document.getElementById(HEARTS_ID)).not.toBeNull();
      expect(strandCount()).toBe(0);
    });

    it("can be picked in the Holiday setting to show any time", () => {
      jest.setSystemTime(new Date(2026, 6, 4));

      SeasonalEffects.run(
        settings({ [SEASONAL_SETTINGS.HOLIDAY]: "valentines" })
      );

      expect(document.getElementById(HEARTS_ID)).not.toBeNull();
    });
  });

  it.each([
    ["Lunar New Year", new Date(2027, 1, 6, 20), LANTERN_PALETTE, SPARKLES_ID],
    [
      "St. Patrick's Day",
      new Date(2027, 2, 17, 20),
      SHAMROCK_PALETTE,
      CLOVERS_ID,
    ],
  ])(
    "on %s, hangs its lights on posts and fills the page, with nothing else",
    (_, date, palette, pageEffectId) => {
      jest.useFakeTimers().setSystemTime(date);

      SeasonalEffects.run(settings());

      expect(strandCount()).toBe(1);
      expect(
        document.getElementById(DEFS_ID)!.getAttribute("data-palette")
      ).toBe(palette);
      expect(document.getElementById(pageEffectId)).not.toBeNull();
      expect(hasSnow()).toBe(false);
      expect(document.getElementById(HEARTS_ID)).toBeNull();
    }
  );

  describe("Holiday setting", () => {
    const holidaySetting = () =>
      SeasonalEffects.configurables!.find(
        (configurable) => configurable.id === SEASONAL_SETTINGS.HOLIDAY
      ) as Dropdown;

    it("is offered in every build, defaulting to Auto, with each holiday listed", () => {
      jest.spyOn(Util, "isDevelopment").mockReturnValue(false);

      const setting = holidaySetting();
      expect(setting.label).toBe("Holiday");
      expect(setting.default).toBe(AUTO_HOLIDAY);
      expect(setting.options.map((option) => option.value)).toEqual([
        AUTO_HOLIDAY,
        ...HOLIDAYS.map((holiday) => holiday.id),
      ]);
    });

    it("on Auto, follows the schedule", () => {
      jest.useFakeTimers().setSystemTime(new Date(2026, 6, 4));
      SeasonalEffects.run(settings());
      expect(strandCount()).toBe(0);

      jest.setSystemTime(new Date(2026, 11, 20));
      SeasonalEffects.run(settings());
      expect(strandCount()).toBe(1);
    });

    describe("with a holiday picked", () => {
      beforeEach(() =>
        jest.useFakeTimers().setSystemTime(new Date(2026, 6, 4))
      );

      it("shows that holiday's effects outside its dates", () => {
        SeasonalEffects.run(
          settings({ [SEASONAL_SETTINGS.HOLIDAY]: "christmas" })
        );

        expect(strandCount()).toBe(1);
        expect(hasSnow()).toBe(true);
      });

      it("overrides the holiday the schedule would show", () => {
        jest.setSystemTime(new Date(2026, 11, 20));
        document.body.innerHTML = `<div id="content"></div>`;

        SeasonalEffects.run(
          settings({ [SEASONAL_SETTINGS.HOLIDAY]: "newYear" })
        );

        expect(document.getElementById(CONFETTI_ID)).not.toBeNull();
        expect(hasSnow()).toBe(false);
      });

      it("does so in production builds too", () => {
        jest.spyOn(Util, "isDevelopment").mockReturnValue(false);

        SeasonalEffects.run(
          settings({ [SEASONAL_SETTINGS.HOLIDAY]: "christmas" })
        );

        expect(strandCount()).toBe(1);
      });

      it("still applies the style settings", () => {
        SeasonalEffects.run(
          settings({
            [SEASONAL_SETTINGS.HOLIDAY]: "christmas",
            [SEASONAL_SETTINGS.TWINKLE]: false,
          })
        );

        expect(
          document
            .querySelector(`.${STRAND_CLASS}`)!
            .classList.contains(STATIC_CLASS)
        ).toBe(true);
      });

      it("falls back to the schedule for an unknown holiday", () => {
        SeasonalEffects.run(
          settings({ [SEASONAL_SETTINGS.HOLIDAY]: "unknown" })
        );

        expect(strandCount()).toBe(0);
      });
    });
  });
});
