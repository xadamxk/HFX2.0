import {
  applyFallingLayers,
  DrawContext,
  FallingLayer,
  fallingClasses,
  svg,
} from "../effects/FallingLayers";
import { particleAmount } from "../settings";
import { circlePath } from "../effects/LightStrand";

const NAMES = fallingClasses("hfx-clovers");
export const CLOVERS_ID = NAMES.container;
export const CLOVERS_STYLE_ID = NAMES.style;
export const CLOVERS_LAYER_CLASS = NAMES.layer;

interface CloverLayer extends FallingLayer {
  /** Clover width range in px: far clovers are smaller. */
  minSize: number;
  maxSize: number;
}

// Gentle like the hearts: a few clovers drifting, not a storm
const LAYERS: CloverLayer[] = [
  {
    name: "far",
    tile: 200,
    pieces: 6,
    minSize: 5,
    maxSize: 7,
    opacity: 0.5,
    fall: 18,
    sway: 9,
  },
  {
    name: "mid",
    tile: 260,
    pieces: 4,
    minSize: 8,
    maxSize: 11,
    opacity: 0.7,
    fall: 14,
    sway: 7,
  },
  {
    name: "near",
    tile: 340,
    pieces: 2,
    minSize: 12,
    maxSize: 15,
    opacity: 0.9,
    fall: 10,
    sway: 5.5,
  },
];

const COLORS = ["#1fb24a", "#0f8f3a", "#3ddc6e", "#22a845", "#5ee38a"];

// A shamrock one unit across, centred on 0,0
const CLOVER_PATH = [
  circlePath(0, -0.24, 0.26),
  circlePath(-0.26, 0.05, 0.26),
  circlePath(0.26, 0.05, 0.26),
  circlePath(0, -0.03, 0.17),
  "M-0.05 0.12 L0.05 0.12 L0.14 0.5 L0.04 0.5 Z",
].join(" ");

/** Green clovers at any angle. */
function drawClovers({ layer, count, random, tile }: DrawContext) {
  const { minSize, maxSize } = layer as CloverLayer;
  for (let i = 0; i < count; i++) {
    const size = minSize + random() * (maxSize - minSize);
    // Kept inside the tile at any angle, so no clover is cut at a tile edge
    const margin = size * 0.75 + 1;
    const x = margin + random() * (layer.tile - margin * 2);
    const y = margin + random() * (layer.tile - margin * 2);
    tile.appendChild(
      svg("path", {
        d: CLOVER_PATH,
        fill: COLORS[Math.floor(random() * COLORS.length)],
        transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(random() * 360)}) scale(${size.toFixed(2)})`,
      })
    );
  }
}

/** Clovers drifting down the page. Safe to call more than once. */
export function applyClovers(settings: Record<string, any>): void {
  applyFallingLayers({
    prefix: CLOVERS_ID,
    layers: LAYERS,
    amount: particleAmount(settings),
    draw: drawClovers,
  });
}
