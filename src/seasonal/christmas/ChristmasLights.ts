import { getPosts } from "../../core/Posts";
import {
  CHRISTMAS_PALETTES,
  SEASONAL_FEATURE_NAME,
  SEASONAL_SETTINGS,
} from "../settings";

const SVG_NS = "http://www.w3.org/2000/svg";

export const STRAND_CLASS = "hfx-xmas-lights";
export const STATIC_CLASS = "hfx-xmas-static";
export const POST_CLASS = "hfx-xmas-post";
export const LAYER_CLASS = "hfx-xmas-layer";
export const TWINKLE_CLASS = "hfx-xmas-twinkle";
export const STYLE_ID = "hfx-xmas-style";
export const DEFS_ID = "hfx-xmas-defs";
export const BASE_PATTERN_ID = "hfx-xmas-base";
export const TWINKLE_PATTERN_ID = "hfx-xmas-twinkle";

/*
 * Performance: the strand is drawn once into SVG <pattern>s that tile across each
 * post, so a post holds a handful of tiny elements however wide it is. The twinkle
 * never repaints anything: each twinkle group is its own layer with the bright bulbs
 * and glows for every fourth-or-so bulb, and only that layer's opacity is animated,
 * which browsers run on the compositor. Animating anything inside an SVG instead
 * repaints the whole strand every frame.
 */

const BULB_SPACING = 40;
const STRAND_HEIGHT = 40;
// Bulbs per tile: a multiple of the colour count, wide enough that the repeat isn't obvious
const TILE_BULBS = 15;
const TILE_WIDTH = TILE_BULBS * BULB_SPACING;
// Wire tack height and how far it droops between tacks, where each bulb hangs
const WIRE_TOP = 3;
const WIRE_DROOP_CONTROL = 19;
const BULB_HANG_Y = 11;
const BULB_PATH = "M-3.6 4.5 C-6.2 8.5 -5.4 15 0 21 C5.4 15 6.2 8.5 3.6 4.5 Z";

// Twinkle group of each bulb in a tile, scattered so neighbours rarely dim together
const BULB_GROUPS = [2, 0, 3, 1, 2, 1, 0, 3, 0, 2, 3, 1, 3, 0, 1];
// Twinkle length and start per group (seconds), uneven so the strand never pulses in sync
const GROUP_TIMINGS = [
  { duration: 3.1, delay: 0 },
  { duration: 4.3, delay: -1.6 },
  { duration: 2.7, delay: -0.9 },
  { duration: 3.7, delay: -2.4 },
];

/** [base colour, lit core colour] per colour slot. */
const PALETTES: Record<CHRISTMAS_PALETTES, [string, string][]> = {
  [CHRISTMAS_PALETTES.MULTICOLOR]: [
    ["#ff2a2a", "#ffc2b8"], // red
    ["#18d455", "#c2ffd2"], // green
    ["#ffb000", "#fff1b8"], // gold
    ["#2f7bff", "#c8dcff"], // blue
    ["#ff6a12", "#ffd4b0"], // orange
  ],
  [CHRISTMAS_PALETTES.WARM_WHITE]: [
    ["#ffc25e", "#fff7e6"],
    ["#ffb84a", "#fff3dc"],
    ["#ffca70", "#fffaeb"],
    ["#ffbe55", "#fff5e0"],
    ["#ffc666", "#fff8e8"],
  ],
};

const STYLES = `
  /* div.post outranks HF's own .post padding rule */
  div.post.${POST_CLASS} { position: relative; padding-top: 30px; }
  .${STRAND_CLASS} {
    position: absolute; left: 0; right: 0; top: -4px; height: ${STRAND_HEIGHT}px;
    overflow: hidden; pointer-events: none; z-index: 2;
  }
  .${LAYER_CLASS} {
    position: absolute; left: 0; top: 0; display: block;
    width: 100%; height: ${STRAND_HEIGHT}px;
  }
  .${TWINKLE_CLASS} {
    animation-name: hfx-xmas-twinkle;
    animation-duration: var(--hfx-xmas-duration, 4s);
    animation-delay: calc(var(--hfx-xmas-delay, 0s) + var(--hfx-xmas-offset, 0s));
    animation-iteration-count: infinite;
    animation-timing-function: ease-in-out;
    will-change: opacity;
  }
  ${GROUP_TIMINGS.map(
    ({ duration, delay }, group) =>
      `.${TWINKLE_CLASS}-${group} { --hfx-xmas-duration: ${duration}s; --hfx-xmas-delay: ${delay}s; }`
  ).join("\n  ")}
  @keyframes hfx-xmas-twinkle {
    0%, 40%, 70%, 100% { opacity: 1; }
    52% { opacity: 0.1; }
  }
  .${STATIC_CLASS} .${TWINKLE_CLASS} { animation: none; will-change: auto; }
  @media (prefers-reduced-motion: reduce) {
    .${TWINKLE_CLASS} { animation: none; will-change: auto; }
  }
`;

type Settings = Record<string, any>;

/**
 * String lights along the top of each thread post.
 * Safe to call more than once: posts that already have a strand are skipped.
 */
export function applyChristmasLights(settings: Settings): void {
  const posts = getPosts({
    optional: true,
    featureName: SEASONAL_FEATURE_NAME,
  });
  if (posts.length === 0) return;

  const palette = Object.values(CHRISTMAS_PALETTES).includes(
    settings[SEASONAL_SETTINGS.CHRISTMAS_PALETTE]
  )
    ? (settings[SEASONAL_SETTINGS.CHRISTMAS_PALETTE] as CHRISTMAS_PALETTES)
    : CHRISTMAS_PALETTES.MULTICOLOR;
  // Unset means the default: twinkle on
  const twinkle = settings[SEASONAL_SETTINGS.TWINKLE] !== false;

  injectStyles();
  injectDefs(palette);
  const strand = buildStrand(twinkle);
  posts.forEach((post, index) => attach(post.el, strand, index));
}

function attach(post: HTMLElement, strand: HTMLElement, index: number): void {
  if (post.querySelector(`:scope > .${STRAND_CLASS}`)) return;
  const copy = strand.cloneNode(true) as HTMLElement;
  // Offset each copy so neighbouring posts don't twinkle in lockstep
  copy.style.setProperty(
    "--hfx-xmas-offset",
    `-${((index * 1.37) % 5).toFixed(2)}s`
  );
  post.classList.add(POST_CLASS);
  post.prepend(copy);
}

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = STYLES;
  document.head.appendChild(style);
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

function bulbTransform(index: number): string {
  const x = index * BULB_SPACING + BULB_SPACING / 2;
  const tilt = index % 2 === 0 ? -8 : 8;
  return `translate(${x} ${BULB_HANG_Y}) rotate(${tilt})`;
}

function tilePattern(id: string): SVGPatternElement {
  return svg("pattern", {
    id,
    patternUnits: "userSpaceOnUse",
    width: TILE_WIDTH,
    height: STRAND_HEIGHT,
  });
}

/**
 * One hidden <svg> holding the gradients and the tiles every strand references,
 * so the drawing exists once per page. Rebuilt if it exists, in case the palette changed.
 * Hidden by size rather than display:none, which stops references rendering in some browsers.
 */
function injectDefs(palette: CHRISTMAS_PALETTES): void {
  document.getElementById(DEFS_ID)?.remove();
  const root = svg("svg", {
    id: DEFS_ID,
    width: 0,
    height: 0,
    "aria-hidden": "true",
    focusable: "false",
    "data-palette": palette,
    style: "position:absolute;width:0;height:0;overflow:hidden",
  });
  const defs = svg("defs");
  const colors = PALETTES[palette];

  colors.forEach(([base, core], slot) => {
    // Unlit-ish bulb glass: what shows while the bulb's twinkle layer is dimmed
    const dim = svg("radialGradient", {
      id: `hfx-xmas-dim-${slot}`,
      cx: "40%",
      cy: "35%",
      r: "75%",
    });
    dim.append(
      svg("stop", { offset: "0%", "stop-color": base }),
      svg("stop", { offset: "100%", "stop-color": base, "stop-opacity": 0.7 })
    );
    // Lit bulb: bright core fading to the colour, drawn over the dim glass
    const lit = svg("radialGradient", {
      id: `hfx-xmas-lit-${slot}`,
      cx: "40%",
      cy: "35%",
      r: "75%",
    });
    lit.append(
      svg("stop", { offset: "0%", "stop-color": core }),
      svg("stop", { offset: "55%", "stop-color": base }),
      svg("stop", { offset: "100%", "stop-color": base, "stop-opacity": 0.85 })
    );
    const glow = svg("radialGradient", { id: `hfx-xmas-glow-${slot}` });
    glow.append(
      svg("stop", { offset: "0%", "stop-color": base, "stop-opacity": 0.8 }),
      svg("stop", { offset: "45%", "stop-color": base, "stop-opacity": 0.22 }),
      svg("stop", { offset: "100%", "stop-color": base, "stop-opacity": 0 })
    );
    defs.append(dim, lit, glow);
  });

  // Base tile: wire, sockets and dim bulbs
  const base = tilePattern(BASE_PATTERN_ID);
  let wire = `M0 ${WIRE_TOP}`;
  for (let i = 0; i < TILE_BULBS; i++) {
    const x = i * BULB_SPACING;
    wire += ` Q${x + BULB_SPACING / 2} ${WIRE_DROOP_CONTROL} ${x + BULB_SPACING} ${WIRE_TOP}`;
  }
  base.appendChild(
    svg("path", {
      d: wire,
      fill: "none",
      stroke: "#4b6e3f",
      "stroke-width": 2,
    })
  );
  for (let i = 0; i < TILE_BULBS; i++) {
    const slot = i % colors.length;
    const bulb = svg("g", { transform: bulbTransform(i) });
    bulb.append(
      svg("rect", {
        x: -2.6,
        y: -1,
        width: 5.2,
        height: 6,
        rx: 1.2,
        fill: "#2f402f",
      }),
      svg("path", { d: BULB_PATH, fill: `url(#hfx-xmas-dim-${slot})` })
    );
    base.appendChild(bulb);
  }
  defs.appendChild(base);

  // One tile per twinkle group: glow, lit glass and highlight for that group's bulbs
  GROUP_TIMINGS.forEach((_, group) => {
    const tile = tilePattern(`${TWINKLE_PATTERN_ID}-${group}`);
    BULB_GROUPS.forEach((bulbGroup, i) => {
      if (bulbGroup !== group) return;
      const slot = i % colors.length;
      const bulb = svg("g", { transform: bulbTransform(i) });
      bulb.append(
        svg("circle", {
          cx: 0,
          cy: 14,
          r: 14,
          fill: `url(#hfx-xmas-glow-${slot})`,
        }),
        svg("path", { d: BULB_PATH, fill: `url(#hfx-xmas-lit-${slot})` }),
        svg("ellipse", {
          cx: -1.7,
          cy: 10,
          rx: 1,
          ry: 2.6,
          fill: "#fff",
          "fill-opacity": 0.55,
        })
      );
      tile.appendChild(bulb);
    });
    defs.appendChild(tile);
  });

  root.appendChild(defs);
  document.body.appendChild(root);
}

/** A full-width layer filled with one of the shared tiles. */
function layer(patternId: string, className: string): SVGSVGElement {
  const element = svg("svg", { class: className, focusable: "false" });
  element.appendChild(
    svg("rect", { width: "100%", height: "100%", fill: `url(#${patternId})` })
  );
  return element;
}

/** The strand every post gets a copy of: the base layer plus one layer per twinkle group. */
function buildStrand(twinkle: boolean): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = twinkle
    ? STRAND_CLASS
    : `${STRAND_CLASS} ${STATIC_CLASS}`;
  wrapper.setAttribute("aria-hidden", "true");
  wrapper.appendChild(layer(BASE_PATTERN_ID, LAYER_CLASS));
  GROUP_TIMINGS.forEach((_, group) => {
    wrapper.appendChild(
      layer(
        `${TWINKLE_PATTERN_ID}-${group}`,
        `${LAYER_CLASS} ${TWINKLE_CLASS} ${TWINKLE_CLASS}-${group}`
      )
    );
  });
  return wrapper;
}
