import { applySnowPiles, stopSnowPiles } from "./christmas/SnowPiles";
import { applyLightStrand, C9_BULB } from "./effects/LightStrand";
import { applyCobwebs } from "./halloween/Cobwebs";

/*
 * HFX's Sticky Post Title pins the thread's title bar (a td.thead) by adding a
 * class with position: fixed. Seasonal decorations on title bars must never
 * override that, or the pinned bar falls back into the table and breaks the
 * page while scrolling. So every rule that positions a title bar is wrapped in
 * :where(), which has zero specificity and loses to any other positioning rule.
 *
 * (jsdom doesn't apply :where()'s zero specificity when computing styles, so
 * this checks the rules themselves; in Chrome the pinned bar stays fixed.)
 */

/** [selector, declarations] for every rule in the page's styles. */
function cssRules(): [string, string][] {
  const css = Array.from(document.querySelectorAll("style"))
    .map((style) => style.textContent ?? "")
    .join("\n")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  return Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g)).map((match) => [
    match[1].trim(),
    match[2],
  ]);
}

describe("seasonal decorations and the sticky thread title", () => {
  beforeEach(() => {
    document.head.innerHTML = "";
    document.body.innerHTML = `
      <div id="content">
        <table class="tborder"><tr><td class="thead"><h1>Title</h1></td></tr></table>
      </div>`;
    applySnowPiles({});
    applyCobwebs();
    applyLightStrand({
      name: "test",
      bulb: C9_BULB,
      colors: [["#f00", "#fcc"]],
      wireColor: "#000",
      socketColor: "#000",
    });
  });

  afterEach(() => stopSnowPiles());

  it("positions title bars only with zero-specificity :where() rules", () => {
    const titleBar = document.querySelector("#content td.thead")!;
    const hostClasses = Array.from(titleBar.classList).filter((name) =>
      name.startsWith("hfx-")
    );
    // Snow piles, cobwebs and lights all decorate the bar
    expect(hostClasses).toHaveLength(3);

    const positioningTitleBars = cssRules().filter(
      ([selector, declarations]) =>
        /(^|[;\s])position\s*:/.test(declarations) &&
        hostClasses.some((name) =>
          // The rule targets the bar itself, not a child of it
          new RegExp(`\\.${name}\\)?\\s*$`).test(selector)
        )
    );
    expect(positioningTitleBars).toHaveLength(3);
    positioningTitleBars.forEach(([selector]) =>
      expect(selector).toMatch(/^:where\(/)
    );
  });
});
