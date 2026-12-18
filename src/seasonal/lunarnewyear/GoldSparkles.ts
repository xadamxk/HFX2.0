import {
  applyFallingLayers,
  DrawContext,
  FallingLayer,
  fallingClasses,
  svg,
} from "../effects/FallingLayers";
import { particleAmount } from "../settings";

const NAMES = fallingClasses("hfx-sparkles");
export const SPARKLES_ID = NAMES.container;
export const SPARKLES_STYLE_ID = NAMES.style;
export const SPARKLES_LAYER_CLASS = NAMES.layer;

interface SparkleLayer extends FallingLayer {
  /** Sparkle size range in px. */
  minSize: number;
  maxSize: number;
}

// Sparse and slow: a light shimmer of gold rather than a downpour
const LAYERS: SparkleLayer[] = [
  {
    name: "far",
    tile: 190,
    pieces: 6,
    minSize: 3,
    maxSize: 4.5,
    opacity: 0.5,
    fall: 18,
    sway: 9,
  },
  {
    name: "mid",
    tile: 250,
    pieces: 4,
    minSize: 5,
    maxSize: 7,
    opacity: 0.7,
    fall: 14,
    sway: 7,
  },
  {
    name: "near",
    tile: 330,
    pieces: 2,
    minSize: 8,
    maxSize: 10,
    opacity: 0.9,
    fall: 10,
    sway: 5.5,
  },
];

const COLORS = ["#ffd75e", "#f5c542", "#ffe9a8", "#e8b23a"];

// A four-point sparkle one unit across, centred on 0,0
const SPARKLE_PATH =
  "M0 -0.5 L0.11 -0.11 L0.5 0 L0.11 0.11 L0 0.5 L-0.11 0.11 L-0.5 0 L-0.11 -0.11 Z";

function drawSparkles({ layer, count, random, tile }: DrawContext) {
  const { minSize, maxSize } = layer as SparkleLayer;
  for (let i = 0; i < count; i++) {
    const size = minSize + random() * (maxSize - minSize);
    // Kept inside the tile at any angle
    const margin = size * 0.75 + 1;
    const x = margin + random() * (layer.tile - margin * 2);
    const y = margin + random() * (layer.tile - margin * 2);
    tile.appendChild(
      svg("path", {
        d: SPARKLE_PATH,
        fill: COLORS[Math.floor(random() * COLORS.length)],
        transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(random() * 45)}) scale(${size.toFixed(2)})`,
      })
    );
  }
}

/** Gold sparkles drifting down the page. Safe to call more than once. */
export function applyGoldSparkles(settings: Record<string, any>): void {
  applyFallingLayers({
    prefix: SPARKLES_ID,
    layers: LAYERS,
    amount: particleAmount(settings),
    draw: drawSparkles,
  });
}
