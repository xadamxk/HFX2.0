import { activeHoliday } from "../holidays";
import { SEASONAL_SETTINGS } from "../settings";
import { DEFS_ID, STATIC_CLASS, STRAND_CLASS } from "../effects/LightStrand";
import {
  applyClovers,
  CLOVERS_ID,
  CLOVERS_LAYER_CLASS,
  CLOVERS_STYLE_ID,
} from "./Clovers";
import {
  applyShamrockLights,
  SHAMROCK_BULB,
  SHAMROCK_PALETTE,
} from "./ShamrockLights";

const at = (month: number, day: number, h = 0, m = 0) =>
  new Date(2027, month - 1, day, h, m);

describe("St. Patrick's Day dates", () => {
  it.each([
    [at(3, 15, 23, 59), undefined],
    [at(3, 16), "stPatricks"],
    [at(3, 17, 23, 59), "stPatricks"],
    [at(3, 18), undefined],
  ])("at %s the holiday is %s", (now, id) => {
    expect(activeHoliday(now)?.id).toBe(id);
  });
});

describe("St. Patrick's Day effects", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = `
      <div class="post" id="post_1"><div class="post_wrapper">One</div></div>`;
  });

  it("hangs shamrock-shaped lights in greens and gold on posts", () => {
    applyShamrockLights({});

    expect(document.querySelectorAll(`.post > .${STRAND_CLASS}`)).toHaveLength(
      1
    );
    const defs = document.getElementById(DEFS_ID)!;
    expect(defs.getAttribute("data-palette")).toBe(SHAMROCK_PALETTE);
    const shamrocks = Array.from(defs.querySelectorAll("pattern path")).filter(
      (path) => path.getAttribute("d") === SHAMROCK_BULB.path
    );
    expect(shamrocks.length).toBeGreaterThan(0);
    // Three leaves plus the centre and stem
    expect(SHAMROCK_BULB.path.match(/M/g)!.length).toBe(5);
  });

  it("follows the Twinkle setting", () => {
    applyShamrockLights({ [SEASONAL_SETTINGS.TWINKLE]: false });

    expect(
      document
        .querySelector(`.${STRAND_CLASS}`)!
        .classList.contains(STATIC_CLASS)
    ).toBe(true);
  });

  it("drifts green clovers down the page, hidden for reduced motion", () => {
    applyClovers();
    applyClovers();

    const clovers = document.getElementById(CLOVERS_ID)!;
    expect(document.querySelectorAll(`#${CLOVERS_ID}`)).toHaveLength(1);
    expect(clovers.querySelectorAll(`.${CLOVERS_LAYER_CLASS}`)).toHaveLength(3);
    const fills = Array.from(clovers.querySelectorAll("pattern path")).map(
      (path) => path.getAttribute("fill")
    );
    expect(fills.length).toBeGreaterThan(5);
    fills.forEach((fill) => expect(fill).toMatch(/^#[0-9a-f]{2}[89a-f]/));
    expect(document.getElementById(CLOVERS_STYLE_ID)!.textContent).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{\s*#hfx-clovers \{ display: none; \}/
    );
  });
});
