import SelectorManager from "../../core/SelectorManager";
import {
  SEASONAL_FEATURE_NAME,
  SEASONAL_SETTINGS,
  SNOW_DENSITIES,
} from "../settings";

const SVG_NS = "http://www.w3.org/2000/svg";

export const PILE_CLASS = "hfx-snow-pile";
export const PILE_HOST_CLASS = "hfx-snow-pile-host";
export const PILE_STYLE_ID = "hfx-snow-pile-style";
export const PILE_DEFS_ID = "hfx-snow-pile-defs";
/** Thread title bars and forum category headers. */
export const PILE_SELECTOR = "td.thead";

/*
 * Each pile is static: a thin, gently uneven layer of snow along the whole top of
 * its header, with a few bigger drifts on top. It's shaped once when the header
 * first has a size, by quickly simulating snow landing under a few "hotspots"
 * (gusts) and settling, then drawn as one SVG path. Nothing animates and no timer
 * runs; it's only redrawn if the header's width changes.
 */

// Horizontal spacing of the height profile, in px
const COLUMN_WIDTH = 4;
// Headers narrower than this (e.g. collapsed or hidden ones) get no pile
const MIN_WIDTH = 200;
// Heights are fractions of the max height; the tallest drifts may rise a little above it
const OVERFILL = 1.3;
// Depth of the even layer of snow over the whole header, as a fraction of the max height
const BASE_MIN = 0.15;
const BASE_MAX = 0.25;
// Fraction of the width at each end where the pile tapers off, so it sits on rounded corners
const TAPER = 0.06;
// Snow one simulated flake adds, and how wide it spreads (columns)
const FLAKE_AMOUNT = 0.2;
const FLAKE_SPREAD = 2.5;
// Share of the drifts that melts each simulated step, plus a trace so bare spots end up bare
const MELT = 0.07;
const MELT_TRACE = 0.004;
// Hotspots: how far flakes scatter around one (columns), and how long one stays (steps)
const HOTSPOT_SPREAD = 10;
const HOTSPOT_MIN_LIFE = 12;
const HOTSPOT_MAX_LIFE = 36;
// Share of flakes that land anywhere rather than near a hotspot
const STRAY_SHARE = 0.25;
// Simulated steps used to shape a pile
const SHAPE_STEPS = 45;
// How much snow the simulation uses: the same on every page
const SNOW_LEVEL = 0.7;
// Redraw after the window stops resizing for this long (ms)
const RESIZE_DEBOUNCE_MS = 200;

const MAX_HEIGHT: Record<SNOW_DENSITIES, number> = {
  [SNOW_DENSITIES.LIGHT]: 10,
  [SNOW_DENSITIES.MEDIUM]: 15,
  [SNOW_DENSITIES.HEAVY]: 20,
};

const STYLES = `
  .${PILE_HOST_CLASS} { position: relative; }
  .${PILE_CLASS} {
    position: absolute; left: 0; right: 0; bottom: 100%;
    pointer-events: none; z-index: 3;
  }
  .${PILE_CLASS} svg {
    display: block; width: 100%; height: 100%; overflow: visible;
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.35));
  }
`;

type Settings = Record<string, any>;
type Random = () => number;

export interface Hotspot {
  /** Column the hotspot is centred on. */
  center: number;
  /** Columns it drifts per step. */
  drift: number;
  /** Steps left before it moves somewhere else. */
  life: number;
}

export interface PileModel {
  /** Drifts, built by the simulation. */
  heights: number[];
  /** Thin layer under the drifts, covering the whole header. */
  base: number[];
  hotspots: Hotspot[];
}

interface Pile {
  host: HTMLElement;
  element: HTMLElement;
  path: SVGPathElement;
  model: PileModel;
  maxHeight: number;
  visible: boolean;
  width: number;
}

let piles: Pile[] = [];
let observer: IntersectionObserver | undefined;
let resizeTimer: ReturnType<typeof setTimeout> | undefined;

function onResize(): void {
  if (resizeTimer) clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => refreshSnowPiles(), RESIZE_DEBOUNCE_MS);
}

/**
 * A static layer of snow with a few drifts on top of each header.
 * Safe to call more than once: headers that already have a pile are skipped.
 */
export function applySnowPiles(settings: Settings): void {
  const hosts = SelectorManager.getInstance()
    .queryAll<HTMLElement>(PILE_SELECTOR, document, true, SEASONAL_FEATURE_NAME)
    .filter((host) => !host.querySelector(`:scope > .${PILE_CLASS}`));
  if (hosts.length === 0) return;

  const density = Object.values(SNOW_DENSITIES).includes(
    settings[SEASONAL_SETTINGS.CHRISTMAS_SNOW_DENSITY]
  )
    ? (settings[SEASONAL_SETTINGS.CHRISTMAS_SNOW_DENSITY] as SNOW_DENSITIES)
    : SNOW_DENSITIES.MEDIUM;

  injectStyles();
  injectDefs();
  if (!observer && typeof IntersectionObserver === "function") {
    // Headers in hidden index tabs have no size yet: shape their piles when they're shown
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const pile = piles.find((candidate) => candidate.host === entry.target);
        if (!pile) return;
        pile.visible = entry.isIntersecting;
        if (pile.visible) updatePile(pile);
      });
    });
  }
  if (piles.length === 0) window.addEventListener("resize", onResize);

  hosts.forEach((host) => {
    const pile = buildPile(host, MAX_HEIGHT[density]);
    piles.push(pile);
    observer?.observe(host);
  });
  refreshSnowPiles();
}

/** Forget the piles and stop watching for headers being shown or resized. Their elements stay. */
export function stopSnowPiles(): void {
  observer?.disconnect();
  observer = undefined;
  window.removeEventListener("resize", onResize);
  if (resizeTimer) clearTimeout(resizeTimer);
  resizeTimer = undefined;
  piles = [];
}

/** Shape any visible pile that hasn't been yet, and redraw any whose header changed width. */
export function refreshSnowPiles(random: Random = Math.random): void {
  piles.forEach((pile) => {
    if (pile.visible) updatePile(pile, random);
  });
}

function newHotspot(count: number, random: Random): Hotspot {
  return {
    center: count * (TAPER + random() * (1 - 2 * TAPER)),
    drift: (random() - 0.5) * 2,
    life:
      HOTSPOT_MIN_LIFE +
      Math.floor(random() * (HOTSPOT_MAX_LIFE - HOTSPOT_MIN_LIFE)),
  };
}

/**
 * A pile with no drifts yet: just the base layer, gently uneven (two slow waves
 * with random phases), and hotspots spread along it, about one per 320px of header.
 */
export function createModel(count: number, random: Random): PileModel {
  const hotspots = Math.min(4, Math.max(2, Math.round(count / 80)));
  const phases = [random() * 2 * Math.PI, random() * 2 * Math.PI];
  return {
    heights: new Array<number>(count).fill(0),
    base: Array.from({ length: count }, (_, i) => {
      const wave =
        0.5 +
        0.3 * Math.sin(i / 17 + phases[0]) +
        0.2 * Math.sin(i / 7 + phases[1]);
      return BASE_MIN + (BASE_MAX - BASE_MIN) * wave;
    }),
    hotspots: Array.from({ length: hotspots }, () => newHotspot(count, random)),
  };
}

/** Drift each hotspot along, and move any whose time is up somewhere new. */
export function moveHotspots(model: PileModel, random: Random): void {
  const count = model.heights.length;
  model.hotspots = model.hotspots.map((hotspot) => {
    if (hotspot.life <= 1) return newHotspot(count, random);
    const center = hotspot.center + hotspot.drift;
    const inBounds = center > count * TAPER && center < count * (1 - TAPER);
    return {
      center: inBounds ? center : hotspot.center,
      drift: inBounds ? hotspot.drift : -hotspot.drift,
      life: hotspot.life - 1,
    };
  });
}

/** Columns where one step's flakes land: mostly around hotspots, some anywhere. */
export function landingSpots(
  model: PileModel,
  level: number,
  random: Random
): number[] {
  const count = model.heights.length;
  const flakes = Math.round(2 + 5 * level);
  return Array.from({ length: flakes }, () => {
    if (random() < STRAY_SHARE || model.hotspots.length === 0) {
      return random() * (count - 1);
    }
    const hotspot =
      model.hotspots[Math.floor(random() * model.hotspots.length)];
    // Sum of uniforms: a cheap bell curve around the hotspot
    const offset = (random() + random() + random() - 1.5) * HOTSPOT_SPREAD;
    return Math.min(count - 1, Math.max(0, hotspot.center + offset));
  });
}

/** Snow from one flake landing at `column`: a soft mound. */
export function deposit(heights: number[], column: number): void {
  const reach = Math.ceil(FLAKE_SPREAD * 2.5);
  const start = Math.max(0, Math.floor(column - reach));
  const end = Math.min(heights.length - 1, Math.ceil(column + reach));
  for (let i = start; i <= end; i++) {
    const distance = (i - column) / FLAKE_SPREAD;
    heights[i] = Math.min(
      OVERFILL,
      heights[i] + FLAKE_AMOUNT * Math.exp(-distance * distance)
    );
  }
}

/** Settle each spot into its neighbours, then melt the drifts a little everywhere. */
export function meltAndSettle(heights: number[]): void {
  const count = heights.length;
  const settled = heights.slice();
  for (let i = 0; i < count; i++) {
    const left = heights[Math.max(0, i - 1)];
    const right = heights[Math.min(count - 1, i + 1)];
    settled[i] = 0.6 * heights[i] + 0.2 * (left + right);
  }
  for (let i = 0; i < count; i++) {
    heights[i] = Math.max(0, settled[i] * (1 - MELT) - MELT_TRACE);
  }
}

/** Build the drifts: simulate snow landing and settling for a while, all at once. */
export function shapeDrifts(
  model: PileModel,
  random: Random,
  level = SNOW_LEVEL
): void {
  for (let i = 0; i < SHAPE_STEPS; i++) {
    moveHotspots(model, random);
    landingSpots(model, level, random).forEach((column) =>
      deposit(model.heights, column)
    );
    meltAndSettle(model.heights);
  }
}

/** Depth of snow at column `i` as a fraction of the max height: base layer plus drift, tapered at the ends. */
export function snowDepth(model: PileModel, i: number): number {
  const count = model.heights.length;
  return (model.base[i] + model.heights[i]) * taper(i, count);
}

/** Shape the pile on first sight, keep it fitted to its header's width, and draw it. */
function updatePile(pile: Pile, random: Random = Math.random): void {
  const width = pile.host.clientWidth;
  if (width < MIN_WIDTH) {
    pile.element.style.display = "none";
    return;
  }
  pile.element.style.display = "";
  if (width === pile.width) return;
  pile.width = width;

  const count = Math.ceil(width / COLUMN_WIDTH) + 1;
  if (pile.model.heights.length === 0) {
    pile.model = createModel(count, random);
    shapeDrifts(pile.model, random);
  } else if (pile.model.heights.length !== count) {
    pile.model.heights = resample(pile.model.heights, count);
    pile.model.base = resample(pile.model.base, count);
  }
  render(pile);
}

function resample(values: number[], count: number): number[] {
  const last = values.length - 1;
  return Array.from({ length: count }, (_, i) => {
    const position = (i / Math.max(1, count - 1)) * last;
    const low = Math.floor(position);
    const high = Math.min(last, low + 1);
    return values[low] + (values[high] - values[low]) * (position - low);
  });
}

function taper(i: number, count: number): number {
  const edge = Math.max(1, count * TAPER);
  const t = Math.min(1, Math.min(i, count - 1 - i) / edge);
  return t * t * (3 - 2 * t);
}

function boxHeight(maxHeight: number): number {
  return Math.ceil(maxHeight * (BASE_MAX + OVERFILL)) + 2;
}

function render(pile: Pile): void {
  const { model, width, maxHeight } = pile;
  const box = boxHeight(maxHeight);
  const count = model.heights.length;
  const point = (i: number): [number, number] => [
    Math.min(width, i * COLUMN_WIDTH),
    box - snowDepth(model, i) * maxHeight,
  ];

  const [x0, y0] = point(0);
  let d = `M0 ${box} L${x0} ${y0.toFixed(1)}`;
  for (let i = 0; i < count - 1; i++) {
    const [x, y] = point(i);
    const [nextX, nextY] = point(i + 1);
    d += ` Q${x} ${y.toFixed(1)} ${((x + nextX) / 2).toFixed(1)} ${((y + nextY) / 2).toFixed(1)}`;
  }
  const [lastX, lastY] = point(count - 1);
  d += ` L${lastX} ${lastY.toFixed(1)} L${width} ${box} Z`;
  pile.path.setAttribute("d", d);
}

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {}
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    element.setAttribute(name, String(value));
  }
  return element;
}

function buildPile(host: HTMLElement, maxHeight: number): Pile {
  const element = document.createElement("div");
  element.className = PILE_CLASS;
  element.setAttribute("aria-hidden", "true");
  element.style.height = `${boxHeight(maxHeight)}px`;
  const root = svg("svg", { focusable: "false" });
  const path = svg("path", { fill: `url(#${PILE_DEFS_ID}-fill)` });
  root.appendChild(path);
  element.appendChild(root);
  host.classList.add(PILE_HOST_CLASS);
  host.prepend(element);
  return {
    host,
    element,
    path,
    model: { heights: [], base: [], hotspots: [] },
    maxHeight,
    // Without IntersectionObserver every pile counts as on screen
    visible: !observer,
    width: 0,
  };
}

function injectStyles(): void {
  if (document.getElementById(PILE_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = PILE_STYLE_ID;
  style.textContent = STYLES;
  document.head.appendChild(style);
}

/** Shared snow shading: bright top fading to a cool shadow. Hidden by size, not display:none. */
function injectDefs(): void {
  if (document.getElementById(PILE_DEFS_ID)) return;
  const root = svg("svg", {
    id: PILE_DEFS_ID,
    width: 0,
    height: 0,
    "aria-hidden": "true",
    focusable: "false",
    style: "position:absolute;width:0;height:0;overflow:hidden",
  });
  const fill = svg("linearGradient", {
    id: `${PILE_DEFS_ID}-fill`,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 1,
  });
  fill.append(
    svg("stop", { offset: "0%", "stop-color": "#ffffff" }),
    svg("stop", { offset: "100%", "stop-color": "#d5e1f0" })
  );
  const defs = svg("defs");
  defs.appendChild(fill);
  root.appendChild(defs);
  document.body.appendChild(root);
}
