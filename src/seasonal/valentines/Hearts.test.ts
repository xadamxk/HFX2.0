import {
  HEARTS_ID,
  HEARTS_LAYER_CLASS,
  HEARTS_STYLE_ID,
  applyHearts,
} from "./Hearts";
import { applySnow, SNOW_STYLE_ID } from "../christmas/Snow";

const hearts = () => document.querySelectorAll(`#${HEARTS_ID} pattern > path`);

/** The from/to translateY values of a falling-layers keyframe block. */
function fallKeyframes(styleId: string, prefix: string): [string, string] {
  const css = document.getElementById(styleId)!.textContent!;
  const block = css.match(
    new RegExp(`@keyframes ${prefix}-fall \\{([\\s\\S]*?\\}\\s*)\\}`)
  )![1];
  const values = Array.from(block.matchAll(/translateY\(([^)]*\)?)\)/g)).map(
    (match) => match[1]
  );
  return [values[0], values[1]];
}

describe("applyHearts", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = `<div id="content"></div>`;
  });

  it("adds three layers of pink and red hearts over the page", () => {
    applyHearts({});

    const container = document.getElementById(HEARTS_ID)!;
    expect(container.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelectorAll(`.${HEARTS_LAYER_CLASS}`)).toHaveLength(
      3
    );
    expect(hearts().length).toBeGreaterThan(5);
    const colors = new Set(
      Array.from(hearts()).map((heart) => heart.getAttribute("fill"))
    );
    expect(colors.size).toBeGreaterThan(2);
    colors.forEach((color) => expect(color).toMatch(/^#(f|e)/));
  });

  it("floats up, where snow falls down", () => {
    applyHearts({});
    applySnow({});

    const [heartFrom, heartTo] = fallKeyframes(HEARTS_STYLE_ID, HEARTS_ID);
    expect(heartFrom).toContain("--hfx-hearts-tile");
    expect(heartTo).toBe("0");

    const [snowFrom, snowTo] = fallKeyframes(SNOW_STYLE_ID, "hfx-snow");
    expect(snowFrom).toBe("0");
    expect(snowTo).toContain("--hfx-snow-tile");
  });

  it("is idempotent, and hidden for reduced motion", () => {
    applyHearts({});
    applyHearts({});

    expect(document.querySelectorAll(`#${HEARTS_ID}`)).toHaveLength(1);
    expect(document.getElementById(HEARTS_STYLE_ID)!.textContent).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{\s*#hfx-hearts \{ display: none; \}/
    );
  });

  it("keeps every heart inside its tile at any tilt", () => {
    applyHearts({});

    document.querySelectorAll(`#${HEARTS_ID} pattern`).forEach((pattern) => {
      const tile = Number(pattern.getAttribute("width"));
      pattern.querySelectorAll("path").forEach((heart) => {
        const [, x, y, scale] = heart
          .getAttribute("transform")!
          .match(/translate\(([\d.]+) ([\d.]+)\).*scale\(([\d.]+)\)/)!
          .map(Number);
        const reach = scale * 0.75;
        expect(x - reach).toBeGreaterThanOrEqual(0);
        expect(y - reach).toBeGreaterThanOrEqual(0);
        expect(x + reach).toBeLessThanOrEqual(tile);
        expect(y + reach).toBeLessThanOrEqual(tile);
      });
    });
  });
});
