import SelectorManager from "../../core/SelectorManager";
import { svg } from "../effects/FallingLayers";
import { SEASONAL_FEATURE_NAME } from "../settings";

export const COBWEB_CLASS = "hfx-cobweb";
export const COBWEB_HOST_CLASS = "hfx-cobweb-host";
export const COBWEB_STYLE_ID = "hfx-cobweb-style";
/** Title bars in the page, as for the snow piles; never the hidden login popup's. */
export const COBWEB_SELECTOR = "#content td.thead";

/*
 * A quarter-circle cobweb in each top corner of every title bar: radial threads
 * from the corner, joined by rings that sag toward it. Drawn once, static, and
 * behind the bar's text (isolation puts it above the bar's background), so it
 * never changes the bar's size or covers the title.
 */

const SIZE = 30;
// Angles of the radial threads, from along the top edge to down the side
const RADIALS = [0, 22.5, 45, 67.5, 90];
const RINGS = [8, 15, 22, 28];
// How far each ring sags toward the corner between two threads
const SAG = 0.8;

const STYLES = `
  /* :where() keeps this at zero specificity, so other features that position the
     bar win, e.g. Sticky Post Title pinning it with position: fixed */
  :where(td.thead.${COBWEB_HOST_CLASS}) { position: relative; isolation: isolate; }
  .${COBWEB_CLASS} {
    position: absolute; top: 0; width: ${SIZE}px; height: ${SIZE}px;
    pointer-events: none; z-index: -1; opacity: 0.5;
    overflow: hidden; border-top-left-radius: 6px;
  }
  .${COBWEB_CLASS}-left { left: 0; }
  /* The same web mirrored, so its rounded corner lands top-right */
  .${COBWEB_CLASS}-right { right: 0; transform: scaleX(-1); }
`;

const point = (radius: number, degrees: number): string => {
  const radians = (degrees * Math.PI) / 180;
  return `${(radius * Math.cos(radians)).toFixed(2)} ${(radius * Math.sin(radians)).toFixed(2)}`;
};

/** The web's threads as one path, with the corner at 0,0. */
export function cobwebPath(): string {
  const threads = RADIALS.map((angle) => `M0 0 L${point(SIZE, angle)}`);
  const rings = RINGS.map((radius) => {
    let d = `M${point(radius, RADIALS[0])}`;
    for (let i = 1; i < RADIALS.length; i++) {
      const middle = (RADIALS[i - 1] + RADIALS[i]) / 2;
      d += ` Q${point(radius * SAG, middle)} ${point(radius, RADIALS[i])}`;
    }
    return d;
  });
  return [...threads, ...rings].join(" ");
}

function buildWeb(side: "left" | "right"): SVGSVGElement {
  const web = svg("svg", {
    class: `${COBWEB_CLASS} ${COBWEB_CLASS}-${side}`,
    width: SIZE,
    height: SIZE,
    viewBox: `0 0 ${SIZE} ${SIZE}`,
    "aria-hidden": "true",
    focusable: "false",
  });
  web.appendChild(
    svg("path", {
      d: cobwebPath(),
      fill: "none",
      stroke: "#ecebf2",
      "stroke-width": 0.7,
      "stroke-linecap": "round",
    })
  );
  return web;
}

/** Cobwebs in the top corners of each title bar. Safe to call more than once. */
export function applyCobwebs(): void {
  const hosts = SelectorManager.getInstance()
    .queryAll<HTMLElement>(
      COBWEB_SELECTOR,
      document,
      true,
      SEASONAL_FEATURE_NAME
    )
    .filter((host) => !host.querySelector(`:scope > .${COBWEB_CLASS}`));
  if (hosts.length === 0) return;

  if (!document.getElementById(COBWEB_STYLE_ID)) {
    const style = document.createElement("style");
    style.id = COBWEB_STYLE_ID;
    style.textContent = STYLES;
    document.head.appendChild(style);
  }
  hosts.forEach((host) => {
    host.classList.add(COBWEB_HOST_CLASS);
    host.prepend(buildWeb("left"), buildWeb("right"));
  });
}
