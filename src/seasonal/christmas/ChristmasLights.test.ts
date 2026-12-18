import SelectorManager from "../../core/SelectorManager";
import {
  applyChristmasLights,
  CHRISTMAS_PALETTE,
  BASE_PATTERN_ID,
  DEFS_ID,
  LAYER_CLASS,
  POST_CLASS,
  HEADER_CLASS,
  STRAND_CLASS,
  STYLE_ID,
  TWINKLE_CLASS,
  TWINKLE_PATTERN_ID,
} from "./ChristmasLights";

const threadPage = `
  <div class="panel-nav-lower"></div>
  <div class="post" id="post_1"><div class="post_wrapper">One</div></div>
  <div class="post" id="post_2"><div class="post_wrapper">Two</div></div>`;

const strandsIn = (selector: string) =>
  document.querySelectorAll(`${selector} > .${STRAND_CLASS}`);

describe("applyChristmasLights", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = threadPage;
  });

  it("hangs one strand at the top of each post", () => {
    applyChristmasLights();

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
    applyChristmasLights();
    applyChristmasLights();

    expect(strandsIn(".post")).toHaveLength(2);
    expect(document.querySelectorAll(`#${STYLE_ID}`)).toHaveLength(1);
    expect(document.querySelectorAll(`#${DEFS_ID}`)).toHaveLength(1);
  });

  it("draws the strand once and gives each post only a few layers", () => {
    applyChristmasLights();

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
    applyChristmasLights();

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
    applyChristmasLights();

    const strand = document.querySelector(`.${STRAND_CLASS}`)!;
    expect(strand.getAttribute("aria-hidden")).toBe("true");
    expect(document.getElementById(STYLE_ID)!.textContent).toContain(
      "pointer-events: none"
    );
  });

  it("gives each post's strand its own twinkle offset", () => {
    applyChristmasLights();

    const [first, second] = Array.from(strandsIn(".post")) as HTMLElement[];
    expect(first.style.getPropertyValue("--hfx-lights-offset")).not.toBe(
      second.style.getPropertyValue("--hfx-lights-offset")
    );
  });

  describe("in title bars", () => {
    const forumPage = `
      <div id="header"><div id="quick_login" class="modal">
        <table class="tborder"><tr><td class="thead">Login</td></tr></table>
      </div></div>
      <div id="content">
        <table class="tborder clear">
          <tr><td class="thead" colspan="5">Site News</td></tr>
          <tr><td class="trow_sep" colspan="5">Pinned Threads</td></tr>
          <tr class="inline_row"><td class="trow2">Pinned thread</td></tr>
        </table>
      </div>`;

    beforeEach(() => {
      document.body.innerHTML = forumPage;
    });

    it("hangs a strand inside each title bar in the page, and nowhere else", () => {
      applyChristmasLights();

      const header = document.querySelector("#content td.thead")!;
      expect(header.firstElementChild!.classList.contains(STRAND_CLASS)).toBe(
        true
      );
      expect(header.classList.contains(HEADER_CLASS)).toBe(true);
      expect(document.querySelectorAll(`.${STRAND_CLASS}`)).toHaveLength(1);
      // Not the hidden login popup's bar, nor the separator or thread rows
      expect(
        document.querySelector(`#quick_login .${STRAND_CLASS}`)
      ).toBeNull();
      expect(document.querySelector(`td.trow_sep .${STRAND_CLASS}`)).toBeNull();
      expect(
        document.querySelector(`tr.inline_row .${STRAND_CLASS}`)
      ).toBeNull();
    });

    it("sits behind the title at 60%, with a halo on the text, keeping the bar's height", () => {
      applyChristmasLights();

      const css = document.getElementById(STYLE_ID)!.textContent!;
      const rule = (selector: string) =>
        css.match(
          new RegExp(`${selector.replace(/[.*>()]/g, "\\$&")} \\{([^}]*)\\}`)
        )?.[1] ?? "";

      // Behind the text but above the bar's background
      expect(rule(`:where(td.thead.${HEADER_CLASS})`)).toContain(
        "isolation: isolate"
      );
      const strand = rule(`.${HEADER_CLASS} > .${STRAND_CLASS}`);
      expect(strand).toContain("z-index: -1");
      expect(strand).toContain("opacity: 0.6");
      // No extra room added: the bar keeps HF's height
      expect(css).not.toMatch(/thead[^{]*\{[^}]*padding/);
      // Dark halo on the title and the icon glyphs
      expect(
        rule(`td.thead.${HEADER_CLASS}, td.thead.${HEADER_CLASS} *`)
      ).toContain("text-shadow");
    });

    it("is idempotent", () => {
      applyChristmasLights();
      applyChristmasLights();

      expect(document.querySelectorAll(`.${STRAND_CLASS}`)).toHaveLength(1);
    });

    it("leaves title bars alone on thread pages, where the posts have lights", () => {
      document.body.innerHTML = `
        <div id="content">
          <table class="tborder"><tr><td class="thead"><h1>API Test Thread</h1></td></tr></table>
          <div class="post" id="post_1"><div class="post_wrapper">One</div></div>
          <table class="tborder"><tr><td class="thead">Possibly Related Threads</td></tr></table>
        </div>`;

      applyChristmasLights();

      expect(
        document.querySelectorAll(`.post > .${STRAND_CLASS}`)
      ).toHaveLength(1);
      expect(document.querySelector(`td.thead .${STRAND_CLASS}`)).toBeNull();
      document
        .querySelectorAll("td.thead")
        .forEach((header) =>
          expect(header.classList.contains(HEADER_CLASS)).toBe(false)
        );
    });
  });

  it("does nothing on pages without posts, and records no selector error", () => {
    document.body.innerHTML = `<div id="content"></div>`;
    const errorsBefore = SelectorManager.getInstance().getErrors().length;

    applyChristmasLights();

    expect(document.getElementById(STYLE_ID)).toBeNull();
    expect(document.getElementById(DEFS_ID)).toBeNull();
    expect(SelectorManager.getInstance().getErrors()).toHaveLength(
      errorsBefore
    );
  });

  it("always uses the multicolour bulbs", () => {
    applyChristmasLights();

    expect(document.getElementById(DEFS_ID)!.getAttribute("data-palette")).toBe(
      CHRISTMAS_PALETTE
    );
  });

  it("always twinkles, except for reduced motion", () => {
    applyChristmasLights();

    expect(
      document.querySelectorAll(`.${TWINKLE_CLASS}`).length
    ).toBeGreaterThan(0);
    expect(document.getElementById(STYLE_ID)!.textContent).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{\s*\.hfx-lights-twinkle \{ animation: none/
    );
  });
});
