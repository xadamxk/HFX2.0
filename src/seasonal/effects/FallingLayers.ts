/*
 * Shared building block: things falling over the whole page (snow, confetti, ...).
 *
 * Performance: a few full-screen layers (far, mid, near), each a tile of pieces
 * drawn once into an SVG <pattern>. A layer falls by sliding the whole layer down
 * one tile height and looping, and sways by sliding sideways, so only transforms
 * are animated. Browsers run those on the compositor: no per-piece work, no
 * repaints and no JavaScript once it's on the page.
 */

import { PARTICLE_AMOUNTS, PARTICLE_SCALE } from "../settings";

const SVG_NS = "http://www.w3.org/2000/svg";

// How far a layer sways either side, in px; the layer is widened by this much so no edge shows
const SWAY_DISTANCE = 24;

export interface FallingLayer {
  name: string;
  /** Tile size in px; a layer loops after falling one tile. */
  tile: number;
  /** Pieces per tile before scaling. */
  pieces: number;
  opacity: number;
  /** Seconds to fall one tile. */
  fall: number;
  /** Seconds for one sideways sway. */
  sway: number;
}

export interface DrawContext {
  layer: FallingLayer;
  /** How many pieces to draw in this tile. */
  count: number;
  /** Seeded per layer, so the tile looks the same on every page. */
  random: () => number;
  /** Prefix for any ids the drawing defines (e.g. gradients), unique per layer. */
  idPrefix: string;
  defs: SVGDefsElement;
  /** Draw pieces into this; keep them inside the tile so none are cut at its edges. */
  tile: SVGPatternElement;
}

export interface FallingOptions {
  /** Id of the container, and prefix of its class names and keyframes. */
  prefix: string;
  layers: FallingLayer[];
  /** The Drifting Particle Amount setting, applied to every layer's piece count. */
  amount: PARTICLE_AMOUNTS;
  /** This effect's own multiplier on top of the amount, e.g. to make snow a bit lighter. */
  scale?: number;
  draw: (context: DrawContext) => void;
  /** Which way the pieces drift: down like snow (default) or up like floating hearts. */
  direction?: "down" | "up";
}

/** Class names for a prefix, so effects and tests agree on them. */
export function fallingClasses(prefix: string) {
  return {
    container: prefix,
    style: `${prefix}-style`,
    layer: `${prefix}-layer`,
    fall: `${prefix}-fall`,
  };
}

function styles(prefix: string, direction: "down" | "up"): string {
  const names = fallingClasses(prefix);
  // Sliding one tile and looping looks the same either way; only the order differs
  const [from, to] =
    direction === "up"
      ? [`var(--${prefix}-tile)`, "0"]
      : ["0", `var(--${prefix}-tile)`];
  return `
  #${names.container} {
    position: fixed; inset: 0; overflow: hidden;
    pointer-events: none; z-index: 9998;
  }
  .${names.layer} {
    position: absolute; top: 0; bottom: 0;
    left: -${SWAY_DISTANCE}px; right: -${SWAY_DISTANCE}px;
    animation: ${prefix}-sway var(--${prefix}-sway, 8s) ease-in-out infinite alternate;
    will-change: transform;
  }
  .${names.fall} {
    position: absolute; left: 0; display: block; width: 100%;
    top: calc(-1 * var(--${prefix}-tile));
    height: calc(100% + var(--${prefix}-tile));
    animation: ${prefix}-fall var(--${prefix}-fall, 12s) linear infinite;
    will-change: transform;
  }
  @keyframes ${prefix}-fall {
    from { transform: translateY(${from}); }
    to { transform: translateY(${to}); }
  }
  @keyframes ${prefix}-sway {
    from { transform: translateX(-${SWAY_DISTANCE}px); }
    to { transform: translateX(${SWAY_DISTANCE}px); }
  }
  /* Falling pieces are all motion, so they're left out entirely rather than frozen */
  @media (prefers-reduced-motion: reduce) {
    #${names.container} { display: none; }
  }
`;
}

export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {}
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    element.setAttribute(name, String(value));
  }
  return element;
}

/** Small seeded PRNG (mulberry32), so tiles look the same on every page. */
export function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Add the falling layers to the page. Does nothing if they're already there. */
export function applyFallingLayers(options: FallingOptions): void {
  const names = fallingClasses(options.prefix);
  if (document.getElementById(names.container)) return;

  if (!document.getElementById(names.style)) {
    const style = document.createElement("style");
    style.id = names.style;
    style.textContent = styles(options.prefix, options.direction ?? "down");
    document.head.appendChild(style);
  }

  const container = document.createElement("div");
  container.id = names.container;
  container.setAttribute("aria-hidden", "true");
  container.setAttribute("data-amount", options.amount);
  options.layers.forEach((layer) =>
    container.appendChild(buildLayer(options, layer))
  );
  document.body.appendChild(container);
}

function buildLayer(options: FallingOptions, layer: FallingLayer): HTMLElement {
  const { prefix } = options;
  const names = fallingClasses(prefix);
  const idPrefix = `${prefix}-${layer.name}`;

  const sway = document.createElement("div");
  sway.className = `${names.layer} ${names.layer}-${layer.name}`;
  sway.style.setProperty(`--${prefix}-sway`, `${layer.sway}s`);
  sway.style.setProperty(`--${prefix}-tile`, `${layer.tile}px`);
  sway.style.opacity = String(layer.opacity);

  const fall = svg("svg", {
    class: names.fall,
    focusable: "false",
    style: `--${prefix}-fall: ${layer.fall}s`,
  });
  const defs = svg("defs");
  const tile = svg("pattern", {
    id: `${idPrefix}-tile`,
    patternUnits: "userSpaceOnUse",
    width: layer.tile,
    height: layer.tile,
  });
  options.draw({
    layer,
    count: Math.max(
      1,
      Math.round(
        layer.pieces * (options.scale ?? 1) * PARTICLE_SCALE[options.amount]
      )
    ),
    random: seededRandom(layer.tile),
    idPrefix,
    defs,
    tile,
  });
  defs.appendChild(tile);
  fall.append(
    defs,
    svg("rect", {
      width: "100%",
      height: "100%",
      fill: `url(#${idPrefix}-tile)`,
    })
  );
  sway.appendChild(fall);
  return sway;
}
