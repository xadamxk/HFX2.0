import ThemeCustomizer, { scaleColorToPeak } from "./ThemeCustomizer";

const settings = (overrides: object) => ({
  removeBackGroundOpacity: false,
  removeStyledCursor: false,
  theme: "default",
  customPrimaryColor: "#2f3b5d",
  changeSiteBackground: false,
  ...overrides,
});

const addedCss = () =>
  [...document.head.querySelectorAll("style")]
    .map((style) => style.textContent)
    .join("\n");

describe("ThemeCustomizer", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
  });

  it("leaves the background alone by default", () => {
    ThemeCustomizer.run(settings({ theme: "magenta" }));

    expect(addedCss()).toContain(".thead");
    expect(addedCss()).not.toContain("mosaic");
  });

  it("changes nothing for the Default theme, even with the background enabled", () => {
    ThemeCustomizer.run(settings({ changeSiteBackground: true }));

    expect(addedCss()).toBe("");
  });

  it.each([
    ["mobale_blue", "mosaic_mobile_blue.png"],
    ["cyan", "mosaic_cyan.png"],
    ["gray", "mosaic_gray.png"],
    ["magenta", "mosaic_magenta.png"],
    ["orange", "mosaic_orange.png"],
    ["orange_dark", "mosaic_orange_dark.png"],
    ["pink", "mosaic_pink.png"],
    ["pink_dark", "mosaic_pink_dark.png"],
    ["x_blue", "mosaic_x_blue.png"],
    ["yellow", "mosaic_yellow.png"],
  ])("uses the %s theme's mosaic", (theme, mosaic) => {
    ThemeCustomizer.run(settings({ theme, changeSiteBackground: true }));

    const css = addedCss();
    expect(css).toContain(`/assets/mosaics/${mosaic}")`);
    expect(css).toContain("body::before { opacity: 1 !important; }");
    expect(css).not.toContain("background-blend-mode");
  });

  it("tints the neutral mosaic with the custom color", () => {
    ThemeCustomizer.run(
      settings({
        theme: "custom",
        customPrimaryColor: "#bd5002",
        changeSiteBackground: true,
      })
    );

    const css = addedCss();
    expect(css).toMatch(
      /#481e01 url\("[^"]*\/assets\/mosaics\/mosaic_neutral\.png"\)/
    );
    expect(css).toContain("background-blend-mode: multiply");
  });
});

describe("scaleColorToPeak", () => {
  it("scales the strongest channel to the peak and keeps the hue", () => {
    expect(scaleColorToPeak("#1da1f2", 72)).toBe("#093048");
    expect(scaleColorToPeak("#807e7e", 72)).toBe("#484747");
  });

  it("handles black and invalid colors", () => {
    expect(scaleColorToPeak("#000000", 72)).toBe("#000000");
    expect(scaleColorToPeak("nope", 72)).toBe("#0e0e0e");
  });
});
