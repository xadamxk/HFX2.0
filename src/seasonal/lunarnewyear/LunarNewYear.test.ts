import { isInWindow } from "../dateWindow";
import { activeHoliday } from "../holidays";
import { SEASONAL_SETTINGS } from "../settings";
import { DEFS_ID, STATIC_CLASS, STRAND_CLASS } from "../effects/LightStrand";
import { LUNAR_NEW_YEAR_DATES, lunarNewYearWindow } from "./dates";
import { applyLanterns, LANTERN_BULB, LANTERN_PALETTE } from "./Lanterns";
import {
  applyGoldSparkles,
  SPARKLES_ID,
  SPARKLES_LAYER_CLASS,
} from "./GoldSparkles";

const at = (year: number, month: number, day: number, h = 0, m = 0) =>
  new Date(year, month - 1, day, h, m);

describe("Lunar New Year dates", () => {
  it.each([
    [at(2027, 2, 4, 23, 59), false],
    [at(2027, 2, 5), true], // New Year's Eve
    [at(2027, 2, 6, 12), true], // New Year's Day
    [at(2027, 2, 9, 23, 59), true], // third day after
    [at(2027, 2, 10), false],
  ])("in 2027 (Feb 6), %s is %s", (now, expected) => {
    expect(isInWindow(lunarNewYearWindow, now)).toBe(expected);
  });

  it("crosses month ends: 2033's (Jan 31) runs Jan 30 to Feb 3", () => {
    expect(isInWindow(lunarNewYearWindow, at(2033, 1, 29, 23))).toBe(false);
    expect(isInWindow(lunarNewYearWindow, at(2033, 1, 30))).toBe(true);
    expect(isInWindow(lunarNewYearWindow, at(2033, 2, 3, 23))).toBe(true);
    expect(isInWindow(lunarNewYearWindow, at(2033, 2, 4))).toBe(false);
  });

  it("shows nothing in years without a date", () => {
    expect(LUNAR_NEW_YEAR_DATES[2041]).toBeUndefined();
    expect(isInWindow(lunarNewYearWindow, at(2041, 2, 1))).toBe(false);
  });

  it("has a date for every year from 2025 to 2040, always late January to late February", () => {
    for (let year = 2025; year <= 2040; year++) {
      const { month, day } = LUNAR_NEW_YEAR_DATES[year];
      const dayOfYear = (month - 1) * 31 + day;
      expect(dayOfYear).toBeGreaterThanOrEqual(21);
      expect(dayOfYear).toBeLessThanOrEqual(31 + 20);
    }
  });

  it("wins over Valentine's Day in years they overlap", () => {
    // 2029: Lunar New Year Feb 13, Valentine's window Feb 12-14
    expect(activeHoliday(at(2029, 2, 13))?.id).toBe("lunarNewYear");
    // Once Lunar New Year ends, Valentine's Day takes over again
    expect(activeHoliday(at(2027, 2, 13))?.id).toBe("valentines");
  });
});

describe("Lunar New Year effects", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = `
      <div class="post" id="post_1"><div class="post_wrapper">One</div></div>`;
  });

  it("hangs red lanterns with gold caps and tassels on posts", () => {
    applyLanterns({});

    expect(document.querySelectorAll(`.post > .${STRAND_CLASS}`)).toHaveLength(
      1
    );
    const defs = document.getElementById(DEFS_ID)!;
    expect(defs.getAttribute("data-palette")).toBe(LANTERN_PALETTE);
    const lanterns = Array.from(defs.querySelectorAll("pattern path")).filter(
      (path) => path.getAttribute("d") === LANTERN_BULB.path
    );
    expect(lanterns.length).toBeGreaterThan(0);
    // Caps and tassel are drawn with every lantern
    const details = LANTERN_BULB.details!.map((detail) => detail.d);
    details.forEach((d) =>
      expect(
        defs.querySelectorAll(`pattern path[d="${d}"]`).length
      ).toBeGreaterThan(0)
    );
  });

  it("follows the Twinkle setting", () => {
    applyLanterns({ [SEASONAL_SETTINGS.TWINKLE]: false });

    expect(
      document
        .querySelector(`.${STRAND_CLASS}`)!
        .classList.contains(STATIC_CLASS)
    ).toBe(true);
  });

  it("drifts gold sparkles down the page", () => {
    applyGoldSparkles();
    applyGoldSparkles();

    const sparkles = document.getElementById(SPARKLES_ID)!;
    expect(document.querySelectorAll(`#${SPARKLES_ID}`)).toHaveLength(1);
    expect(sparkles.querySelectorAll(`.${SPARKLES_LAYER_CLASS}`)).toHaveLength(
      3
    );
    const fills = Array.from(sparkles.querySelectorAll("pattern path")).map(
      (path) => path.getAttribute("fill")
    );
    expect(fills.length).toBeGreaterThan(5);
    fills.forEach((fill) => expect(fill).toMatch(/^#(f|e)/));
  });
});
