import { activeHoliday } from "../holidays";
import { DEFS_ID, STRAND_CLASS } from "../effects/LightStrand";
import { goodWillMonday } from "./dates";
import { applyOmniLights, OMNI_PALETTE } from "./OmniLights";

const at = (year: number, month: number, day: number, h = 0, m = 0) =>
  new Date(year, month - 1, day, h, m);

describe("Good Will Monday dates", () => {
  it.each([
    [2025, 2], // June 1 is a Sunday
    [2026, 1], // June 1 is itself a Monday
    [2027, 7], // June 1 is a Tuesday
    [2028, 5], // June 1 is a Thursday
    [2029, 4], // June 1 is a Friday
  ])("in %s is June %s", (year, day) => {
    const date = goodWillMonday(year);
    expect(date.getMonth()).toBe(5);
    expect(date.getDate()).toBe(day);
    expect(date.getDay()).toBe(1);
  });

  it("is always a Monday in the first week of June", () => {
    for (let year = 2025; year <= 2060; year++) {
      const date = goodWillMonday(year);
      expect(date.getDay()).toBe(1);
      expect(date.getMonth()).toBe(5);
      expect(date.getDate()).toBeLessThanOrEqual(7);
    }
  });

  it.each([
    [at(2027, 6, 6, 23, 59), undefined],
    [at(2027, 6, 7), "goodWillMonday"],
    [at(2027, 6, 7, 23, 59), "goodWillMonday"],
    [at(2027, 6, 8), undefined],
  ])("at %s the holiday is %s", (now, id) => {
    expect(activeHoliday(now)?.id).toBe(id);
  });
});

describe("Omni lights", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = `
      <div class="post" id="post_1"><div class="post_wrapper">One</div></div>`;
  });

  it("hangs Omni's head from every socket, with a glow behind it", () => {
    applyOmniLights();

    expect(document.querySelectorAll(`.post > .${STRAND_CLASS}`)).toHaveLength(
      1
    );
    const defs = document.getElementById(DEFS_ID)!;
    expect(defs.getAttribute("data-palette")).toBe(OMNI_PALETTE);

    const base = defs.querySelector("pattern#hfx-lights-base")!;
    const heads = base.querySelectorAll("image");
    expect(heads.length).toBe(base.querySelectorAll("rect").length);
    heads.forEach((head) => {
      expect(head.getAttribute("href")).toMatch(/assets\/seasonal\/omni\.png$/);
      expect(Number(head.getAttribute("width"))).toBeGreaterThan(0);
    });
    // No glass: the head is the bulb
    expect(base.querySelectorAll("g > path")).toHaveLength(0);
  });

  it("twinkles the glow behind the heads, drawing each head over its glow", () => {
    applyOmniLights();

    const twinkle = document.querySelector(
      `#${DEFS_ID} pattern#hfx-lights-twinkle-0`
    )!;
    twinkle.querySelectorAll("g").forEach((bulb) => {
      const [glow, head] = Array.from(bulb.children);
      expect(glow.tagName).toBe("circle");
      expect(head.tagName).toBe("image");
    });
  });
});
