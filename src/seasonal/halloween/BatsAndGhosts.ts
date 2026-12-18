import {
  applyFallingLayers,
  DrawContext,
  FallingLayer,
  fallingClasses,
  svg,
} from "../effects/FallingLayers";
import { ellipsePath } from "../effects/LightStrand";
import { particleAmount } from "../settings";

const NAMES = fallingClasses("hfx-spooky");
export const SPOOKY_ID = NAMES.container;
export const SPOOKY_STYLE_ID = NAMES.style;
export const SPOOKY_LAYER_CLASS = NAMES.layer;
export const BAT_CLASS = "hfx-bat";
export const GHOST_CLASS = "hfx-ghost";

interface SpookyLayer extends FallingLayer {
  /** Piece width range in px: far ones are smaller. */
  minSize: number;
  maxSize: number;
}

// Few and slow, like the hearts: the odd bat or ghost drifting up, not a swarm
const LAYERS: SpookyLayer[] = [
  {
    name: "far",
    tile: 210,
    pieces: 5,
    minSize: 7,
    maxSize: 9,
    opacity: 0.45,
    fall: 22,
    sway: 9,
  },
  {
    name: "mid",
    tile: 280,
    pieces: 3,
    minSize: 11,
    maxSize: 14,
    opacity: 0.65,
    fall: 17,
    sway: 7,
  },
  {
    name: "near",
    tile: 360,
    pieces: 2,
    minSize: 16,
    maxSize: 20,
    opacity: 0.85,
    fall: 13,
    sway: 5.5,
  },
];

// Share of pieces that are bats rather than ghosts
const BAT_SHARE = 0.6;
// Light enough to show on HF's dark background, still spooky
const BAT_COLOR = "#7a6890";
const GHOST_COLOR = "#ece8f4";
const GHOST_EYES = "#2b2238";

// A bat one unit across, centred on 0,0: scalloped wings, small body and ears
const BAT_PATH =
  "M0 -0.12 L0.04 -0.22 L0.07 -0.12 C0.14 -0.2 0.22 -0.2 0.26 -0.1 C0.36 -0.3 0.5 -0.3 0.6 -0.12 C0.55 -0.02 0.5 0.06 0.42 0.1 C0.36 0.02 0.3 0.04 0.26 0.1 C0.2 0.04 0.12 0.06 0.07 0.12 L0 0.2 L-0.07 0.12 C-0.12 0.06 -0.2 0.04 -0.26 0.1 C-0.3 0.04 -0.36 0.02 -0.42 0.1 C-0.5 0.06 -0.55 -0.02 -0.6 -0.12 C-0.5 -0.3 -0.36 -0.3 -0.26 -0.1 C-0.22 -0.2 -0.14 -0.2 -0.07 -0.12 L-0.04 -0.22 Z";

// A ghost one unit tall, centred on 0,0: round head, wavy hem
const GHOST_PATH =
  "M-0.34 0.45 L-0.34 -0.12 C-0.34 -0.48 0.34 -0.48 0.34 -0.12 L0.34 0.45 L0.23 0.35 L0.12 0.45 L0 0.35 L-0.12 0.45 L-0.23 0.35 Z";
const GHOST_EYES_PATH = [
  ellipsePath(-0.12, -0.1, 0.05, 0.08),
  ellipsePath(0.12, -0.1, 0.05, 0.08),
].join(" ");

/** Bats and ghosts, tilted a little either way. */
function drawSpooky({ layer, count, random, tile }: DrawContext) {
  const { minSize, maxSize } = layer as SpookyLayer;
  for (let i = 0; i < count; i++) {
    const size = minSize + random() * (maxSize - minSize);
    // Kept inside the tile at any tilt, so nothing is cut at a tile edge
    const margin = size * 0.75 + 1;
    const x = margin + random() * (layer.tile - margin * 2);
    const y = margin + random() * (layer.tile - margin * 2);
    const tilt = Math.round((random() - 0.5) * 30);
    const transform = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt}) scale(${size.toFixed(2)})`;
    if (random() < BAT_SHARE) {
      tile.appendChild(
        svg("path", {
          class: BAT_CLASS,
          d: BAT_PATH,
          fill: BAT_COLOR,
          transform,
        })
      );
    } else {
      const ghost = svg("g", { class: GHOST_CLASS, transform });
      ghost.append(
        svg("path", { d: GHOST_PATH, fill: GHOST_COLOR, "fill-opacity": 0.85 }),
        svg("path", { d: GHOST_EYES_PATH, fill: GHOST_EYES })
      );
      tile.appendChild(ghost);
    }
  }
}

/** Bats and ghosts floating slowly up the page. Safe to call more than once. */
export function applyBatsAndGhosts(settings: Record<string, any>): void {
  applyFallingLayers({
    prefix: SPOOKY_ID,
    layers: LAYERS,
    amount: particleAmount(settings),
    draw: drawSpooky,
    direction: "up",
  });
}
