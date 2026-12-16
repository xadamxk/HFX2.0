import SelectorManager from "../../core/SelectorManager";
import { activeHoliday } from "../holidays";
import { DEFS_ID, STRAND_CLASS } from "../effects/LightStrand";
import {
  applyBatsAndGhosts,
  BAT_CLASS,
  GHOST_CLASS,
  SPOOKY_ID,
  SPOOKY_LAYER_CLASS,
  SPOOKY_STYLE_ID,
} from "./BatsAndGhosts";
import {
  applyCobwebs,
  COBWEB_CLASS,
  COBWEB_HOST_CLASS,
  COBWEB_STYLE_ID,
} from "./Cobwebs";
import {
  applyPumpkinLights,
  PUMPKIN_BULB,
  PUMPKIN_PALETTE,
} from "./PumpkinLights";

const at = (month: number, day: number, h = 0, m = 0) =>
  new Date(2027, month - 1, day, h, m);

describe("Halloween dates", () => {
  it.each([
    [at(10, 23, 23, 59), undefined],
    [at(10, 24), "halloween"],
    [at(10, 31, 23, 59), "halloween"],
    [at(11, 1), undefined],
  ])("at %s the holiday is %s", (now, id) => {
    expect(activeHoliday(now)?.id).toBe(id);
  });
});

describe("jack-o'-lantern lights", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = `
      <div class="post" id="post_1"><div class="post_wrapper">One</div></div>`;
  });

  it("hangs pumpkins with stems and glowing carved faces on posts", () => {
    applyPumpkinLights();

    expect(document.querySelectorAll(`.post > .${STRAND_CLASS}`)).toHaveLength(
      1
    );
    const defs = document.getElementById(DEFS_ID)!;
    expect(defs.getAttribute("data-palette")).toBe(PUMPKIN_PALETTE);
    const pumpkins = Array.from(defs.querySelectorAll("pattern path")).filter(
      (path) => path.getAttribute("d") === PUMPKIN_BULB.path
    );
    expect(pumpkins.length).toBeGreaterThan(0);
    // Ribs, stem, two eyes and a grin are drawn with every pumpkin
    expect(PUMPKIN_BULB.details).toHaveLength(5);
    PUMPKIN_BULB.details!.forEach(({ d }) =>
      expect(
        defs.querySelectorAll(`pattern path[d="${d}"]`).length
      ).toBeGreaterThan(0)
    );
  });

  it("is mostly orange", () => {
    applyPumpkinLights();

    const bases = Array.from(
      document.querySelectorAll(
        `#${DEFS_ID} [id^="hfx-lights-dim-"] stop:first-child`
      )
    ).map((stop) => stop.getAttribute("stop-color")!);
    const oranges = bases.filter((color) => /^#(f2|ff)[6-8]/.test(color));
    expect(oranges.length).toBeGreaterThan(bases.length / 2);
  });
});

describe("bats and ghosts", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = `<div id="content"></div>`;
  });

  it("floats a mix of bats and ghosts up the page", () => {
    applyBatsAndGhosts({});

    const container = document.getElementById(SPOOKY_ID)!;
    expect(container.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelectorAll(`.${SPOOKY_LAYER_CLASS}`)).toHaveLength(
      3
    );
    expect(container.querySelectorAll(`.${BAT_CLASS}`).length).toBeGreaterThan(
      0
    );
    expect(
      container.querySelectorAll(`.${GHOST_CLASS}`).length
    ).toBeGreaterThan(0);
    // Floats up, like the hearts: the loop runs from one tile down back to 0
    expect(document.getElementById(SPOOKY_STYLE_ID)!.textContent).toMatch(
      /@keyframes hfx-spooky-fall \{\s*from \{ transform: translateY\(var\(--hfx-spooky-tile\)\); \}\s*to \{ transform: translateY\(0\); \}/
    );
  });

  it("is idempotent, and hidden for reduced motion", () => {
    applyBatsAndGhosts({});
    applyBatsAndGhosts({});

    expect(document.querySelectorAll(`#${SPOOKY_ID}`)).toHaveLength(1);
    expect(document.getElementById(SPOOKY_STYLE_ID)!.textContent).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{\s*#hfx-spooky \{ display: none; \}/
    );
  });
});

describe("cobwebs", () => {
  const page = `
    <div id="header"><div id="quick_login" class="modal">
      <table class="tborder"><tr><td class="thead">Login</td></tr></table>
    </div></div>
    <div id="content">
      <table class="tborder"><tr><td class="thead">Site News</td></tr></table>
      <table class="tborder"><tr><td class="thead">Board Statistics</td></tr></table>
    </div>`;

  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = page;
  });

  it("puts a web in both top corners of each title bar in the page", () => {
    applyCobwebs();

    document.querySelectorAll("#content td.thead").forEach((header) => {
      expect(header.classList.contains(COBWEB_HOST_CLASS)).toBe(true);
      expect(header.querySelectorAll(`.${COBWEB_CLASS}-left`)).toHaveLength(1);
      expect(header.querySelectorAll(`.${COBWEB_CLASS}-right`)).toHaveLength(1);
    });
    expect(document.querySelector(`#quick_login .${COBWEB_CLASS}`)).toBeNull();
  });

  it("sits behind the text without changing the bar's size, and ignores clicks", () => {
    applyCobwebs();

    const css = document.getElementById(COBWEB_STYLE_ID)!.textContent!;
    expect(css).toContain("isolation: isolate");
    expect(css).toContain("z-index: -1");
    expect(css).toContain("position: absolute");
    expect(css).toContain("pointer-events: none");
    expect(css).not.toMatch(/padding/);
    expect(
      document.querySelector(`.${COBWEB_CLASS}`)!.getAttribute("aria-hidden")
    ).toBe("true");
  });

  it("is idempotent", () => {
    applyCobwebs();
    applyCobwebs();

    expect(document.querySelectorAll(`.${COBWEB_CLASS}`)).toHaveLength(4);
    expect(document.querySelectorAll(`#${COBWEB_STYLE_ID}`)).toHaveLength(1);
  });

  it("does nothing on pages without title bars, and records no selector error", () => {
    document.body.innerHTML = `<div id="content"></div>`;
    const errorsBefore = SelectorManager.getInstance().getErrors().length;

    applyCobwebs();

    expect(document.getElementById(COBWEB_STYLE_ID)).toBeNull();
    expect(SelectorManager.getInstance().getErrors()).toHaveLength(
      errorsBefore
    );
  });
});
