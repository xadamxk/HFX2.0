import { getPosts } from "../../core/Posts";
import SelectorManager from "../../core/SelectorManager";
import { SEASONAL_FEATURE_NAME } from "../settings";
import { svg } from "./FallingLayers";

/*
 * Shared building block: a string of lights along the top of each thread post,
 * and behind the text of forum and category title bars,
 * with any bulb shape and colours (Christmas C9 bulbs, Valentine's hearts, ...).
 *
 * Performance: the strand is drawn once into SVG <pattern>s that tile across each
 * post, so a post holds a handful of tiny elements however wide it is. The twinkle
 * never repaints anything: each twinkle group is its own layer with the bright bulbs
 * and glows for every fourth-or-so bulb, and only that layer's opacity is animated,
 * which browsers run on the compositor. Animating anything inside an SVG instead
 * repaints the whole strand every frame.
 */

export const STRAND_CLASS = "hfx-lights";
export const POST_CLASS = "hfx-lights-post";
export const HEADER_CLASS = "hfx-lights-header";
/**
 * Title bars of forum thread lists and index categories. Only in the
 * page content, so the hidden login popup's bar never gets one.
 */
export const HEADER_SELECTOR = "#content td.thead";
export const LAYER_CLASS = "hfx-lights-layer";
export const TWINKLE_CLASS = "hfx-lights-twinkle";
export const STYLE_ID = "hfx-lights-style";
export const DEFS_ID = "hfx-lights-defs";
export const BASE_PATTERN_ID = "hfx-lights-base";
export const TWINKLE_PATTERN_ID = "hfx-lights-twinkle";

/** A bulb hanging from its socket, in coordinates where the socket's bottom is at y≈5. */
export interface BulbShape {
  /** The glass, filled with the bulb's colour. Not needed when the bulb is an image. */
  path?: string;
  /** A picture hanging in place of glass, e.g. a face; the glow still twinkles behind it. */
  image?: BulbImage;
  /** Glow behind the lit bulb. */
  glow: { cy: number; r: number };
  /** Shine on the glass. */
  highlight?: { cx: number; cy: number; rx: number; ry: number };
  /** Fixed parts drawn over the glass whether lit or not, e.g. a lantern's caps and tassel. */
  details?: BulbDetail[];
}

export interface BulbImage {
  href: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BulbDetail {
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

/** A circle as a path, so several can be combined into one bulb shape. */
export function circlePath(cx: number, cy: number, r: number): string {
  return ellipsePath(cx, cy, r, r);
}

/** An ellipse as a path, so several can be combined into one bulb shape. */
export function ellipsePath(
  cx: number,
  cy: number,
  rx: number,
  ry: number
): string {
  return `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
}

/** The bulb itself: its glass filled with `fill`, or its image. */
function bodyElements(bulb: BulbShape, fill: string): SVGElement[] {
  if (bulb.image) {
    const { href, x, y, width, height } = bulb.image;
    return [svg("image", { href, x, y, width, height })];
  }
  return bulb.path ? [svg("path", { d: bulb.path, fill })] : [];
}

function detailElements(bulb: BulbShape): SVGPathElement[] {
  return (bulb.details ?? []).map((detail) =>
    svg("path", {
      d: detail.d,
      fill: detail.fill ?? "none",
      ...(detail.stroke
        ? { stroke: detail.stroke, "stroke-width": detail.strokeWidth ?? 1 }
        : {}),
      ...(detail.opacity !== undefined ? { opacity: detail.opacity } : {}),
    })
  );
}

/** Classic C9 Christmas bulb. */
export const C9_BULB: BulbShape = {
  path: "M-3.6 4.5 C-6.2 8.5 -5.4 15 0 21 C5.4 15 6.2 8.5 3.6 4.5 Z",
  glow: { cy: 14, r: 14 },
  highlight: { cx: -1.7, cy: 10, rx: 1, ry: 2.6 },
};

/** Heart, hanging point down with its notch under the socket. */
export const HEART_BULB: BulbShape = {
  path: "M0 20 C-7.5 14.5 -8 7 -4 5.6 C-2.2 5 -0.6 6 0 7.6 C0.6 6 2.2 5 4 5.6 C8 7 7.5 14.5 0 20 Z",
  glow: { cy: 12.5, r: 14 },
  highlight: { cx: -3.6, cy: 9, rx: 1.2, ry: 1.9 },
};

export interface LightStrandOptions {
  /** Recorded on the shared drawing, e.g. the palette in use. */
  name: string;
  bulb: BulbShape;
  /** [base colour, lit core colour] per bulb, repeating along the strand. */
  colors: [string, string][];
  wireColor: string;
  socketColor: string;
}

const BULB_SPACING = 40;
const STRAND_HEIGHT = 40;
// Bulbs per tile: a multiple of the colour count, wide enough that the repeat isn't obvious
const TILE_BULBS = 15;
const TILE_WIDTH = TILE_BULBS * BULB_SPACING;
// Wire tack height and how far it droops between tacks, where each bulb hangs
const WIRE_TOP = 3;
const WIRE_DROOP_CONTROL = 19;
const BULB_HANG_Y = 11;

// Twinkle group of each bulb in a tile, scattered so neighbours rarely dim together
const BULB_GROUPS = [2, 0, 3, 1, 2, 1, 0, 3, 0, 2, 3, 1, 3, 0, 1];
// Twinkle length and start per group (seconds), uneven so the strand never pulses in sync
const GROUP_TIMINGS = [
  { duration: 3.1, delay: 0 },
  { duration: 4.3, delay: -1.6 },
  { duration: 2.7, delay: -0.9 },
  { duration: 3.7, delay: -2.4 },
];

const STYLES = `
  /* div.post outranks HF's own .post padding rule */
  div.post.${POST_CLASS} { position: relative; padding-top: 30px; }
  /*
   * Title bars keep their height: the strand hangs behind the title, dimmed to 60%,
   * and the title and icons (Font Awesome glyphs, so text) get a dark halo to
   * stay readable over the bulbs. isolation puts the strand above the bar's
   * background but below its text.
   */
  /* :where() keeps this at zero specificity, so other features that position the
     bar win, e.g. Sticky Post Title pinning it with position: fixed */
  :where(td.thead.${HEADER_CLASS}) { position: relative; isolation: isolate; }
  .${HEADER_CLASS} > .${STRAND_CLASS} { top: -2px; z-index: -1; opacity: 0.6; }
  td.thead.${HEADER_CLASS}, td.thead.${HEADER_CLASS} * {
    text-shadow: 0 0 2px rgba(0, 0, 0, 0.95), 0 0 6px rgba(0, 0, 0, 0.85);
  }
  td.thead.${HEADER_CLASS} img {
    filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.95)) drop-shadow(0 0 4px rgba(0, 0, 0, 0.7));
  }
  .${STRAND_CLASS} {
    position: absolute; left: 0; right: 0; top: -4px; height: ${STRAND_HEIGHT}px;
    overflow: hidden; pointer-events: none; z-index: 2;
  }
  .${LAYER_CLASS} {
    position: absolute; left: 0; top: 0; display: block;
    width: 100%; height: ${STRAND_HEIGHT}px;
  }
  .${TWINKLE_CLASS} {
    animation-name: hfx-lights-twinkle;
    animation-duration: var(--hfx-lights-duration, 4s);
    animation-delay: calc(var(--hfx-lights-delay, 0s) + var(--hfx-lights-offset, 0s));
    animation-iteration-count: infinite;
    animation-timing-function: ease-in-out;
    will-change: opacity;
  }
  ${GROUP_TIMINGS.map(
    ({ duration, delay }, group) =>
      `.${TWINKLE_CLASS}-${group} { --hfx-lights-duration: ${duration}s; --hfx-lights-delay: ${delay}s; }`
  ).join("\n  ")}
  @keyframes hfx-lights-twinkle {
    0%, 40%, 70%, 100% { opacity: 1; }
    52% { opacity: 0.1; }
  }
  @media (prefers-reduced-motion: reduce) {
    .${TWINKLE_CLASS} { animation: none; will-change: auto; }
  }
`;

/**
 * Hang a strand of lights along the top of each thread post. Pages without posts
 * (forum thread lists, the index) get one behind each title bar's text instead;
 * thread pages don't, as the posts already have lights.
 * Safe to call more than once: places that already have a strand are skipped.
 */
export function applyLightStrand(options: LightStrandOptions): void {
  const posts = getPosts({
    optional: true,
    featureName: SEASONAL_FEATURE_NAME,
  });
  const headers =
    posts.length > 0
      ? []
      : SelectorManager.getInstance().queryAll<HTMLElement>(
          HEADER_SELECTOR,
          document,
          true,
          SEASONAL_FEATURE_NAME
        );
  if (posts.length === 0 && headers.length === 0) return;

  injectStyles();
  injectDefs(options);
  const strand = buildStrand();
  posts.forEach((post, index) => attach(post.el, strand, index, POST_CLASS));
  headers.forEach((header, index) =>
    attach(header, strand, posts.length + index, HEADER_CLASS)
  );
}

function attach(
  host: HTMLElement,
  strand: HTMLElement,
  index: number,
  hostClass: string
): void {
  if (host.querySelector(`:scope > .${STRAND_CLASS}`)) return;
  const copy = strand.cloneNode(true) as HTMLElement;
  // Offset each copy so neighbouring strands don't twinkle in lockstep
  copy.style.setProperty(
    "--hfx-lights-offset",
    `-${((index * 1.37) % 5).toFixed(2)}s`
  );
  host.classList.add(hostClass);
  host.prepend(copy);
}

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = STYLES;
  document.head.appendChild(style);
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
 * so the drawing exists once per page. Rebuilt if it exists, in case the look changed.
 * Hidden by size rather than display:none, which stops references rendering in some browsers.
 */
function injectDefs(options: LightStrandOptions): void {
  const { bulb, colors } = options;
  document.getElementById(DEFS_ID)?.remove();
  const root = svg("svg", {
    id: DEFS_ID,
    width: 0,
    height: 0,
    "aria-hidden": "true",
    focusable: "false",
    "data-palette": options.name,
    style: "position:absolute;width:0;height:0;overflow:hidden",
  });
  const defs = svg("defs");

  colors.forEach(([base, core], slot) => {
    // Unlit-ish bulb glass: what shows while the bulb's twinkle layer is dimmed
    const dim = svg("radialGradient", {
      id: `hfx-lights-dim-${slot}`,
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
      id: `hfx-lights-lit-${slot}`,
      cx: "40%",
      cy: "35%",
      r: "75%",
    });
    lit.append(
      svg("stop", { offset: "0%", "stop-color": core }),
      svg("stop", { offset: "55%", "stop-color": base }),
      svg("stop", { offset: "100%", "stop-color": base, "stop-opacity": 0.85 })
    );
    const glow = svg("radialGradient", { id: `hfx-lights-glow-${slot}` });
    glow.append(
      svg("stop", { offset: "0%", "stop-color": base, "stop-opacity": 0.8 }),
      svg("stop", { offset: "45%", "stop-color": base, "stop-opacity": 0.22 }),
      svg("stop", { offset: "100%", "stop-color": base, "stop-opacity": 0 })
    );
    defs.append(dim, lit, glow);
  });

  // Base tile: wire, sockets and dim bulbs
  const baseTile = tilePattern(BASE_PATTERN_ID);
  let wire = `M0 ${WIRE_TOP}`;
  for (let i = 0; i < TILE_BULBS; i++) {
    const x = i * BULB_SPACING;
    wire += ` Q${x + BULB_SPACING / 2} ${WIRE_DROOP_CONTROL} ${x + BULB_SPACING} ${WIRE_TOP}`;
  }
  baseTile.appendChild(
    svg("path", {
      d: wire,
      fill: "none",
      stroke: options.wireColor,
      "stroke-width": 2,
    })
  );
  for (let i = 0; i < TILE_BULBS; i++) {
    const slot = i % colors.length;
    const group = svg("g", { transform: bulbTransform(i) });
    group.append(
      svg("rect", {
        x: -2.6,
        y: -1,
        width: 5.2,
        height: 6,
        rx: 1.2,
        fill: options.socketColor,
      }),
      ...bodyElements(bulb, `url(#hfx-lights-dim-${slot})`),
      ...detailElements(bulb)
    );
    baseTile.appendChild(group);
  }
  defs.appendChild(baseTile);

  // One tile per twinkle group: glow, lit glass and highlight for that group's bulbs
  GROUP_TIMINGS.forEach((_, twinkleGroup) => {
    const tile = tilePattern(`${TWINKLE_PATTERN_ID}-${twinkleGroup}`);
    BULB_GROUPS.forEach((bulbGroup, i) => {
      if (bulbGroup !== twinkleGroup) return;
      const slot = i % colors.length;
      const group = svg("g", { transform: bulbTransform(i) });
      group.append(
        svg("circle", {
          cx: 0,
          cy: bulb.glow.cy,
          r: bulb.glow.r,
          fill: `url(#hfx-lights-glow-${slot})`,
        }),
        // The body again, lit, over the glow; then details so it doesn't cover them
        ...bodyElements(bulb, `url(#hfx-lights-lit-${slot})`),
        ...detailElements(bulb),
        ...(bulb.highlight
          ? [
              svg("ellipse", {
                ...bulb.highlight,
                fill: "#fff",
                "fill-opacity": 0.55,
              }),
            ]
          : [])
      );
      tile.appendChild(group);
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
function buildStrand(): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = STRAND_CLASS;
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
