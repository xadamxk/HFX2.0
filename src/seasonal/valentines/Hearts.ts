import {
  applyFallingLayers,
  DrawContext,
  FallingLayer,
  fallingClasses,
  svg,
} from "../effects/FallingLayers";
import { particleAmount } from "../settings";

const NAMES = fallingClasses("hfx-hearts");
export const HEARTS_ID = NAMES.container;
export const HEARTS_STYLE_ID = NAMES.style;
export const HEARTS_LAYER_CLASS = NAMES.layer;

interface HeartLayer extends FallingLayer {
  /** Heart width range in px: far hearts are smaller. */
  minSize: number;
  maxSize: number;
}

// Fewer pieces and slower than snow, so the hearts drift up gently rather than swarm
const LAYERS: HeartLayer[] = [
  {
    name: "far",
    tile: 200,
    pieces: 6,
    minSize: 5,
    maxSize: 7,
    opacity: 0.45,
    fall: 20,
    sway: 9,
  },
  {
    name: "mid",
    tile: 260,
    pieces: 4,
    minSize: 8,
    maxSize: 11,
    opacity: 0.65,
    fall: 16,
    sway: 7,
  },
  {
    name: "near",
    tile: 340,
    pieces: 2,
    minSize: 12,
    maxSize: 16,
    opacity: 0.85,
    fall: 12,
    sway: 5.5,
  },
];

const COLORS = [
  "#ff2d55", // red
  "#ff4f7b", // rose
  "#ff7aa8", // pink
  "#ffb3cc", // light pink
  "#e0115f", // deep pink
  "#ffe6ef", // blush white
];

// A heart one unit wide, centred on 0,0, point down
const HEART_PATH =
  "M0 0.36 C-0.55 -0.04 -0.6 -0.54 -0.28 -0.61 C-0.13 -0.65 -0.03 -0.57 0 -0.45 C0.03 -0.57 0.13 -0.65 0.28 -0.61 C0.6 -0.54 0.55 -0.04 0 0.36 Z";

/** Hearts in pinks and reds, tilted a little either way. */
function drawHearts({ layer, count, random, tile }: DrawContext) {
  const { minSize, maxSize } = layer as HeartLayer;
  for (let i = 0; i < count; i++) {
    const size = minSize + random() * (maxSize - minSize);
    // Kept inside the tile at any tilt, so no heart is cut at a tile edge
    const margin = size * 0.75 + 1;
    const x = margin + random() * (layer.tile - margin * 2);
    const y = margin + random() * (layer.tile - margin * 2);
    const tilt = Math.round((random() - 0.5) * 40);
    tile.appendChild(
      svg("path", {
        d: HEART_PATH,
        fill: COLORS[Math.floor(random() * COLORS.length)],
        transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt}) scale(${size.toFixed(2)})`,
      })
    );
  }
}

/**
 * Hearts floating gently up the page. Follows the Drifting Particles
 * settings. Safe to call more than once.
 */
export function applyHearts(settings: Record<string, any>): void {
  applyFallingLayers({
    prefix: HEARTS_ID,
    layers: LAYERS,
    amount: particleAmount(settings),
    draw: drawHearts,
    direction: "up",
  });
}
