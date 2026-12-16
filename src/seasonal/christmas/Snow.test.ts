import { SEASONAL_SETTINGS, SNOW_DENSITIES } from "../settings";
import {
  applySnow,
  SNOW_FALL_CLASS,
  SNOW_ID,
  SNOW_LAYER_CLASS,
  SNOW_STYLE_ID,
} from "./Snow";

const settings = (overrides: Record<string, unknown> = {}) => ({
  [SEASONAL_SETTINGS.CHRISTMAS_SNOW_DENSITY]: SNOW_DENSITIES.MEDIUM,
  ...overrides,
});

const flakeCount = () =>
  document.querySelectorAll(`#${SNOW_ID} pattern circle`).length;

describe("applySnow", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = `<div id="content"></div>`;
  });

  it("adds three falling layers over the page", () => {
    applySnow(settings());

    const snow = document.getElementById(SNOW_ID)!;
    expect(snow.getAttribute("aria-hidden")).toBe("true");
    expect(snow.querySelectorAll(`.${SNOW_LAYER_CLASS}`)).toHaveLength(3);
    expect(snow.querySelectorAll(`.${SNOW_FALL_CLASS}`)).toHaveLength(3);
    expect(flakeCount()).toBeGreaterThan(0);
  });

  it("is idempotent and injects its style once", () => {
    applySnow(settings());
    applySnow(settings());

    expect(document.querySelectorAll(`#${SNOW_ID}`)).toHaveLength(1);
    expect(document.querySelectorAll(`#${SNOW_STYLE_ID}`)).toHaveLength(1);
  });

  it("scales the flake count with density, falling back to medium", () => {
    const countFor = (density: unknown) => {
      document.body.innerHTML = "";
      applySnow(
        settings({ [SEASONAL_SETTINGS.CHRISTMAS_SNOW_DENSITY]: density })
      );
      return flakeCount();
    };

    const light = countFor(SNOW_DENSITIES.LIGHT);
    const medium = countFor(SNOW_DENSITIES.MEDIUM);
    const heavy = countFor(SNOW_DENSITIES.HEAVY);
    expect(light).toBeLessThan(medium);
    expect(medium).toBeLessThan(heavy);
    expect(countFor("unknown")).toBe(medium);
    expect(document.getElementById(SNOW_ID)!.getAttribute("data-density")).toBe(
      SNOW_DENSITIES.MEDIUM
    );
  });

  it("only animates transforms of whole layers, and doesn't block clicks", () => {
    applySnow(settings());

    const css = document.getElementById(SNOW_STYLE_ID)!.textContent!;
    expect(css).toContain("pointer-events: none");
    const animated = css
      .split("}")
      .filter((rule) => /\banimation:/.test(rule))
      .map((rule) => rule.split("{")[0].trim());
    expect(animated).toEqual([`.${SNOW_LAYER_CLASS}`, `.${SNOW_FALL_CLASS}`]);
    const keyframeProperties = Array.from(
      css.matchAll(/@keyframes[^{]+\{([\s\S]*?\}\s*)\}/g)
    )
      .flatMap((match) => Array.from(match[1].matchAll(/([a-z-]+):/g)))
      .map((match) => match[1]);
    expect(new Set(keyframeProperties)).toEqual(new Set(["transform"]));
  });

  it("is hidden entirely for reduced motion", () => {
    applySnow(settings());

    expect(document.getElementById(SNOW_STYLE_ID)!.textContent).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{\s*#hfx-snow \{ display: none; \}/
    );
  });

  it("keeps every flake inside its tile so the repeat has no cut flakes", () => {
    applySnow(
      settings({ [SEASONAL_SETTINGS.CHRISTMAS_SNOW_DENSITY]: "heavy" })
    );

    document.querySelectorAll(`#${SNOW_ID} pattern`).forEach((pattern) => {
      const tile = Number(pattern.getAttribute("width"));
      pattern.querySelectorAll("circle").forEach((flake) => {
        const r = Number(flake.getAttribute("r"));
        const cx = Number(flake.getAttribute("cx"));
        const cy = Number(flake.getAttribute("cy"));
        expect(cx - r).toBeGreaterThanOrEqual(-0.1);
        expect(cy - r).toBeGreaterThanOrEqual(-0.1);
        expect(cx + r).toBeLessThanOrEqual(tile + 0.1);
        expect(cy + r).toBeLessThanOrEqual(tile + 0.1);
      });
    });
  });
});
