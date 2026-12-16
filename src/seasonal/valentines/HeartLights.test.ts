import { SEASONAL_SETTINGS } from "../settings";
import {
  DEFS_ID,
  HEART_BULB,
  STATIC_CLASS,
  STRAND_CLASS,
} from "../effects/LightStrand";
import { applyHeartLights, HEART_PALETTE } from "./HeartLights";

const threadPage = `
  <div class="post" id="post_1"><div class="post_wrapper">One</div></div>
  <div class="post" id="post_2"><div class="post_wrapper">Two</div></div>`;

describe("applyHeartLights", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = threadPage;
  });

  it("hangs a strand of heart-shaped bulbs on each post", () => {
    applyHeartLights({});

    expect(document.querySelectorAll(`.post > .${STRAND_CLASS}`)).toHaveLength(
      2
    );
    const defs = document.getElementById(DEFS_ID)!;
    expect(defs.getAttribute("data-palette")).toBe(HEART_PALETTE);
    const bulbs = Array.from(defs.querySelectorAll("pattern path")).filter(
      (path) => path.getAttribute("d") === HEART_BULB.path
    );
    expect(bulbs.length).toBeGreaterThan(0);
  });

  it("uses reds and pinks", () => {
    applyHeartLights({});

    const colors = Array.from(
      document.querySelectorAll(`#${DEFS_ID} [id^="hfx-lights-lit-"] stop`)
    ).map((stop) => stop.getAttribute("stop-color"));
    expect(colors.length).toBeGreaterThan(0);
    colors.forEach((color) => expect(color).toMatch(/^#(f|e)/));
  });

  it("follows the Twinkle setting", () => {
    applyHeartLights({ [SEASONAL_SETTINGS.TWINKLE]: false });
    expect(
      document
        .querySelector(`.${STRAND_CLASS}`)!
        .classList.contains(STATIC_CLASS)
    ).toBe(true);

    document.body.innerHTML = threadPage;
    applyHeartLights({});
    expect(
      document
        .querySelector(`.${STRAND_CLASS}`)!
        .classList.contains(STATIC_CLASS)
    ).toBe(false);
  });
});
