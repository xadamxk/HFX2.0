import {
  CONFETTI_ID,
  CONFETTI_LAYER_CLASS,
  CONFETTI_STYLE_ID,
  applyConfetti,
} from "./Confetti";
import { SNOW_ID } from "../christmas/Snow";

const pieces = () => document.querySelectorAll(`#${CONFETTI_ID} pattern > *`);

describe("applyConfetti", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = `<div id="content"></div>`;
  });

  it("adds three falling layers of confetti over the page", () => {
    applyConfetti({});

    const confetti = document.getElementById(CONFETTI_ID)!;
    expect(confetti.getAttribute("aria-hidden")).toBe("true");
    expect(confetti.querySelectorAll(`.${CONFETTI_LAYER_CLASS}`)).toHaveLength(
      3
    );
    expect(pieces().length).toBeGreaterThan(10);
    // Its own container and classes, separate from the snow
    expect(document.getElementById(SNOW_ID)).toBeNull();
  });

  it("mixes paper strips and dots in gold, silver and other colours", () => {
    applyConfetti({});

    const shapes = new Set(Array.from(pieces()).map((piece) => piece.tagName));
    const colors = new Set(
      Array.from(pieces()).map((piece) => piece.getAttribute("fill"))
    );
    expect(shapes).toEqual(new Set(["rect", "circle"]));
    expect(colors.has("#f5c542")).toBe(true);
    expect(colors.size).toBeGreaterThan(3);
  });

  it("is idempotent", () => {
    applyConfetti({});
    applyConfetti({});

    expect(document.querySelectorAll(`#${CONFETTI_ID}`)).toHaveLength(1);
    expect(document.querySelectorAll(`#${CONFETTI_STYLE_ID}`)).toHaveLength(1);
  });

  it("only animates whole layers, and is hidden for reduced motion", () => {
    applyConfetti({});

    const css = document.getElementById(CONFETTI_STYLE_ID)!.textContent!;
    expect(css).toContain("pointer-events: none");
    expect(css).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{\s*#hfx-confetti \{ display: none; \}/
    );
    const keyframeProperties = Array.from(
      css.matchAll(/@keyframes[^{]+\{([\s\S]*?\}\s*)\}/g)
    )
      .flatMap((match) => Array.from(match[1].matchAll(/([a-z-]+):/g)))
      .map((match) => match[1]);
    expect(new Set(keyframeProperties)).toEqual(new Set(["transform"]));
  });

  it("keeps every piece inside its tile at any angle", () => {
    applyConfetti({});

    document.querySelectorAll(`#${CONFETTI_ID} pattern`).forEach((pattern) => {
      const tile = Number(pattern.getAttribute("width"));
      pattern.querySelectorAll("rect, circle").forEach((piece) => {
        const isDot = piece.tagName === "circle";
        const width =
          Number(piece.getAttribute(isDot ? "r" : "width")) * (isDot ? 2 : 1);
        const height = isDot ? width : Number(piece.getAttribute("height"));
        const cx = isDot
          ? Number(piece.getAttribute("cx"))
          : Number(piece.getAttribute("x")) + width / 2;
        const cy = isDot
          ? Number(piece.getAttribute("cy"))
          : Number(piece.getAttribute("y")) + height / 2;
        const reach = Math.hypot(width, height) / 2;
        expect(cx - reach).toBeGreaterThanOrEqual(-0.2);
        expect(cy - reach).toBeGreaterThanOrEqual(-0.2);
        expect(cx + reach).toBeLessThanOrEqual(tile + 0.2);
        expect(cy + reach).toBeLessThanOrEqual(tile + 0.2);
      });
    });
  });
});
