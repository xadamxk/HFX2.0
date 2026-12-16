import SelectorManager from "../../core/SelectorManager";
import { SEASONAL_SETTINGS, SNOW_DENSITIES } from "../settings";
import {
  applySnowPiles,
  createModel,
  deposit,
  landingSpots,
  meltAndSettle,
  PILE_CLASS,
  PILE_DEFS_ID,
  PILE_HOST_CLASS,
  PILE_STYLE_ID,
  refreshSnowPiles,
  shapeDrifts,
  snowDepth,
  stopSnowPiles,
} from "./SnowPiles";

const settings = (overrides: Record<string, unknown> = {}) => ({
  [SEASONAL_SETTINGS.CHRISTMAS_SNOW_DENSITY]: SNOW_DENSITIES.MEDIUM,
  ...overrides,
});

const page = `
  <table class="tborder"><tr><td class="thead">Hack Forums Official Information</td></tr></table>
  <table class="tborder"><tr><td class="thead">Board Statistics</td></tr></table>`;

/** Seeded random, so pile shapes are repeatable. */
function seeded(seed = 1): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function setWidths(width: number): void {
  document.querySelectorAll<HTMLElement>("td.thead").forEach((host) => {
    Object.defineProperty(host, "clientWidth", {
      configurable: true,
      value: width,
    });
  });
}

const pathOf = (host: Element) =>
  host.querySelector(`.${PILE_CLASS} path`)!.getAttribute("d");

describe("applySnowPiles", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    document.head.innerHTML = "";
    document.body.innerHTML = page;
    setWidths(900);
  });

  afterEach(() => {
    stopSnowPiles();
    jest.useRealTimers();
  });

  it("puts a pile on top of each header", () => {
    applySnowPiles(settings());

    document.querySelectorAll("td.thead").forEach((host) => {
      const pile = host.firstElementChild!;
      expect(pile.classList.contains(PILE_CLASS)).toBe(true);
      expect(pile.getAttribute("aria-hidden")).toBe("true");
      expect(host.classList.contains(PILE_HOST_CLASS)).toBe(true);
      expect(pathOf(host)).toMatch(/^M0 /);
    });
    expect(document.getElementById(PILE_DEFS_ID)).not.toBeNull();
    expect(document.getElementById(PILE_STYLE_ID)!.textContent).toContain(
      "pointer-events: none"
    );
  });

  it("stays still: nothing animates and nothing changes over time", () => {
    applySnowPiles(settings());
    const host = document.querySelector("td.thead")!;
    const before = pathOf(host);

    jest.advanceTimersByTime(60_000);

    expect(pathOf(host)).toBe(before);
    expect(jest.getTimerCount()).toBe(0);
    expect(document.getElementById(PILE_STYLE_ID)!.textContent).not.toMatch(
      /animation|@keyframes/
    );
  });

  it("is idempotent", () => {
    applySnowPiles(settings());
    applySnowPiles(settings());

    expect(document.querySelectorAll(`.${PILE_CLASS}`)).toHaveLength(2);
    expect(document.querySelectorAll(`#${PILE_STYLE_ID}`)).toHaveLength(1);
  });

  it("does nothing on pages without headers, and records no selector error", () => {
    document.body.innerHTML = `<div id="content"></div>`;
    const errorsBefore = SelectorManager.getInstance().getErrors().length;

    applySnowPiles(settings());

    expect(document.getElementById(PILE_STYLE_ID)).toBeNull();
    expect(SelectorManager.getInstance().getErrors()).toHaveLength(
      errorsBefore
    );
  });

  it("hides piles on headers too narrow or hidden, and draws them once shown", () => {
    setWidths(0);
    applySnowPiles(settings());

    const host = document.querySelector("td.thead")!;
    const pile = host.querySelector<HTMLElement>(`.${PILE_CLASS}`)!;
    expect(pile.style.display).toBe("none");
    expect(pathOf(host)).toBeNull();

    setWidths(900);
    refreshSnowPiles(seeded());
    expect(pile.style.display).toBe("");
    expect(pathOf(host)).toMatch(/^M0 /);
  });

  it("refits the same pile to its header after the window resizes", () => {
    applySnowPiles(settings());
    const host = document.querySelector("td.thead")!;
    const before = pathOf(host)!;

    setWidths(600);
    window.dispatchEvent(new Event("resize"));
    jest.advanceTimersByTime(200);

    const after = pathOf(host)!;
    expect(after).not.toBe(before);
    expect(after).toMatch(/L600 \d+ Z$/);
  });

  it("makes piles taller with heavier snow", () => {
    applySnowPiles(
      settings({ [SEASONAL_SETTINGS.CHRISTMAS_SNOW_DENSITY]: "light" })
    );
    const light = document.querySelector<HTMLElement>(`.${PILE_CLASS}`)!.style
      .height;
    stopSnowPiles();
    document.body.innerHTML = page;
    setWidths(900);
    applySnowPiles(
      settings({ [SEASONAL_SETTINGS.CHRISTMAS_SNOW_DENSITY]: "heavy" })
    );
    const heavy = document.querySelector<HTMLElement>(`.${PILE_CLASS}`)!.style
      .height;

    expect(parseInt(light)).toBeLessThan(parseInt(heavy));
  });
});

describe("pile shape", () => {
  const COUNT = 226; // a 900px header
  const middle = (values: (i: number) => number) =>
    Array.from({ length: COUNT - 40 }, (_, i) => values(i + 20));

  it("covers the whole header in a thin, uneven layer", () => {
    const model = createModel(COUNT, seeded(8));
    const depths = middle((i) => snowDepth(model, i));

    expect(Math.min(...depths)).toBeGreaterThanOrEqual(0.15);
    expect(Math.max(...depths)).toBeLessThanOrEqual(0.25);
    expect(Math.max(...depths) - Math.min(...depths)).toBeGreaterThan(0.03);
    // Tapers to nothing at the ends
    expect(snowDepth(model, 0)).toBe(0);
    expect(snowDepth(model, COUNT - 1)).toBe(0);
  });

  it("adds a few larger drifts on top, with stretches of just the base layer", () => {
    const random = seeded(5);
    const model = createModel(COUNT, random);
    shapeDrifts(model, random);
    const drifts = middle((i) => model.heights[i]);

    expect(Math.max(...drifts)).toBeGreaterThan(0.5);
    expect(Math.max(...drifts)).toBeLessThanOrEqual(1.3);
    expect(
      drifts.filter((h) => h < 0.1).length / drifts.length
    ).toBeGreaterThan(0.3);
    middle((i) => snowDepth(model, i)).forEach((depth) =>
      expect(depth).toBeGreaterThanOrEqual(0.15)
    );
  });

  it("lands most simulated flakes near the hotspots", () => {
    const random = seeded(4);
    const model = createModel(COUNT, random);
    const spots = Array.from({ length: 50 }, () =>
      landingSpots(model, 1, random)
    ).flat();
    const near = spots.filter((spot) =>
      model.hotspots.some((hotspot) => Math.abs(spot - hotspot.center) < 16)
    );
    expect(near.length / spots.length).toBeGreaterThan(0.65);
  });

  it("settles drifts back down to the base layer, never below it", () => {
    const model = createModel(COUNT, seeded(9));
    const baseAt = snowDepth(model, 100);
    for (let i = 0; i < 6; i++) deposit(model.heights, 100);
    expect(snowDepth(model, 100)).toBeGreaterThan(baseAt + 0.5);

    for (let i = 0; i < 60; i++) meltAndSettle(model.heights);
    expect(snowDepth(model, 100)).toBeCloseTo(baseAt, 2);
  });
});
