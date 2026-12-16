import SelectorManager from "../../core/SelectorManager";
import { CHRISTMAS_PALETTES, SEASONAL_SETTINGS } from "../settings";
import {
  applyChristmasLights,
  BASE_PATTERN_ID,
  DEFS_ID,
  LAYER_CLASS,
  POST_CLASS,
  STATIC_CLASS,
  STRAND_CLASS,
  STYLE_ID,
  TWINKLE_CLASS,
  TWINKLE_PATTERN_ID,
} from "./ChristmasLights";

const threadPage = `
  <div class="panel-nav-lower"></div>
  <div class="post" id="post_1"><div class="post_wrapper">One</div></div>
  <div class="post" id="post_2"><div class="post_wrapper">Two</div></div>`;

const defaults = {
  [SEASONAL_SETTINGS.CHRISTMAS_PALETTE]: CHRISTMAS_PALETTES.MULTICOLOR,
  [SEASONAL_SETTINGS.TWINKLE]: true,
};

const strandsIn = (selector: string) =>
  document.querySelectorAll(`${selector} > .${STRAND_CLASS}`);

describe("applyChristmasLights", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = threadPage;
  });

  it("hangs one strand at the top of each post", () => {
    applyChristmasLights(defaults);

    document.querySelectorAll(".post").forEach((post) => {
      expect(post.firstElementChild?.classList.contains(STRAND_CLASS)).toBe(
        true
      );
      expect(post.classList.contains(POST_CLASS)).toBe(true);
    });
    expect(strandsIn(".post")).toHaveLength(2);
    expect(strandsIn(".panel-nav-lower")).toHaveLength(0);
  });

  it("is idempotent and injects its style and gradients once", () => {
    applyChristmasLights(defaults);
    applyChristmasLights(defaults);

    expect(strandsIn(".post")).toHaveLength(2);
    expect(document.querySelectorAll(`#${STYLE_ID}`)).toHaveLength(1);
    expect(document.querySelectorAll(`#${DEFS_ID}`)).toHaveLength(1);
  });

  it("draws the strand once and gives each post only a few layers", () => {
    applyChristmasLights(defaults);

    const defs = document.getElementById(DEFS_ID)!;
    expect(defs.querySelectorAll(`pattern#${BASE_PATTERN_ID}`)).toHaveLength(1);
    expect(
      defs.querySelectorAll(`pattern[id^="${TWINKLE_PATTERN_ID}-"]`)
    ).toHaveLength(4);

    strandsIn(".post").forEach((strand) => {
      const layers = strand.querySelectorAll(`:scope > .${LAYER_CLASS}`);
      expect(layers).toHaveLength(5);
      expect(strand.querySelectorAll(`.${TWINKLE_CLASS}`)).toHaveLength(4);
      // Per-post content is just one tile-filled rect per layer
      expect(strand.querySelectorAll("*")).toHaveLength(10);
    });
  });

  it("animates only whole layers, never anything inside an SVG", () => {
    applyChristmasLights(defaults);

    const css = document.getElementById(STYLE_ID)!.textContent!;
    expect(css).toContain("will-change: opacity");
    // The only animated selector is the twinkle layer class
    const animated = css
      .split("}")
      .filter((rule) => rule.includes("animation-name"))
      .map((rule) => rule.split("{")[0].trim());
    expect(animated).toEqual([`.${TWINKLE_CLASS}`]);
  });

  it("is hidden from screen readers and doesn't block clicks", () => {
    applyChristmasLights(defaults);

    const strand = document.querySelector(`.${STRAND_CLASS}`)!;
    expect(strand.getAttribute("aria-hidden")).toBe("true");
    expect(document.getElementById(STYLE_ID)!.textContent).toContain(
      "pointer-events: none"
    );
  });

  it("gives each post's strand its own twinkle offset", () => {
    applyChristmasLights(defaults);

    const [first, second] = Array.from(strandsIn(".post")) as HTMLElement[];
    expect(first.style.getPropertyValue("--hfx-lights-offset")).not.toBe(
      second.style.getPropertyValue("--hfx-lights-offset")
    );
  });

  it("does nothing on pages without posts, and records no selector error", () => {
    document.body.innerHTML = `<div id="content"></div>`;
    const errorsBefore = SelectorManager.getInstance().getErrors().length;

    applyChristmasLights(defaults);

    expect(document.getElementById(STYLE_ID)).toBeNull();
    expect(document.getElementById(DEFS_ID)).toBeNull();
    expect(SelectorManager.getInstance().getErrors()).toHaveLength(
      errorsBefore
    );
  });

  it("uses the chosen palette, falling back to multicolor", () => {
    applyChristmasLights({
      ...defaults,
      [SEASONAL_SETTINGS.CHRISTMAS_PALETTE]: CHRISTMAS_PALETTES.WARM_WHITE,
    });
    expect(document.getElementById(DEFS_ID)!.getAttribute("data-palette")).toBe(
      CHRISTMAS_PALETTES.WARM_WHITE
    );

    applyChristmasLights({
      ...defaults,
      [SEASONAL_SETTINGS.CHRISTMAS_PALETTE]: "unknown",
    });
    expect(document.getElementById(DEFS_ID)!.getAttribute("data-palette")).toBe(
      CHRISTMAS_PALETTES.MULTICOLOR
    );
  });

  it("marks the strand static when twinkle is off", () => {
    applyChristmasLights({ ...defaults, [SEASONAL_SETTINGS.TWINKLE]: false });

    expect(
      document
        .querySelector(`.${STRAND_CLASS}`)!
        .classList.contains(STATIC_CLASS)
    ).toBe(true);
  });

  it("twinkles by default and turns it off for reduced motion", () => {
    applyChristmasLights({});

    expect(
      document
        .querySelector(`.${STRAND_CLASS}`)!
        .classList.contains(STATIC_CLASS)
    ).toBe(false);
    expect(document.getElementById(STYLE_ID)!.textContent).toContain(
      "prefers-reduced-motion: reduce"
    );
  });
});
