import {
  applyFallingLayers,
  DrawContext,
  FallingLayer,
  fallingClasses,
  svg,
} from "../effects/FallingLayers";
import { particleAmount } from "../settings";

const NAMES = fallingClasses("hfx-confetti");
export const CONFETTI_ID = NAMES.container;
export const CONFETTI_STYLE_ID = NAMES.style;
export const CONFETTI_LAYER_CLASS = NAMES.layer;

interface ConfettiLayer extends FallingLayer {
  /** Size of the pieces in this layer: far pieces are smaller. */
  size: number;
}

// Same depth trick as the snow: far pieces small, faint and slow, near ones big and quick
const LAYERS: ConfettiLayer[] = [
  {
    name: "far",
    tile: 180,
    pieces: 10,
    size: 0.7,
    opacity: 0.6,
    fall: 15,
    sway: 8,
  },
  {
    name: "mid",
    tile: 240,
    pieces: 7,
    size: 1,
    opacity: 0.8,
    fall: 11,
    sway: 6,
  },
  {
    name: "near",
    tile: 320,
    pieces: 4,
    size: 1.35,
    opacity: 0.95,
    fall: 8,
    sway: 4.5,
  },
];

// Gold and silver first, so they come up most, then party colours
const COLORS = [
  "#f5c542", // gold
  "#d9dde3", // silver
  "#f5c542",
  "#d9dde3",
  "#ff4d5e", // red
  "#4da3ff", // blue
  "#3ddc84", // green
  "#b46bff", // purple
  "#ff7ac6", // pink
];

// Share of pieces that are round dots rather than paper strips
const DOT_SHARE = 0.3;

/** Paper strips at random angles, and a few round dots, in gold, silver and party colours. */
function drawConfetti({ layer, count, random, tile }: DrawContext) {
  const { size } = layer as ConfettiLayer;
  for (let i = 0; i < count; i++) {
    const fill = COLORS[Math.floor(random() * COLORS.length)];
    const dot = random() < DOT_SHARE;
    const width = (dot ? 3 : 4 + random() * 4) * size;
    const height = (dot ? width : 1.8 + random() * 1.6) * size;
    // Kept inside the tile at any angle, so no piece is cut at a tile edge
    const margin = Math.hypot(width, height) / 2 + 1;
    const x = margin + random() * (layer.tile - margin * 2);
    const y = margin + random() * (layer.tile - margin * 2);
    const angle = Math.round(random() * 180);
    tile.appendChild(
      dot
        ? svg("circle", {
            cx: x.toFixed(1),
            cy: y.toFixed(1),
            r: (width / 2).toFixed(2),
            fill,
          })
        : svg("rect", {
            x: (x - width / 2).toFixed(1),
            y: (y - height / 2).toFixed(1),
            width: width.toFixed(1),
            height: height.toFixed(1),
            rx: 0.6,
            fill,
            transform: `rotate(${angle} ${x.toFixed(1)} ${y.toFixed(1)})`,
          })
    );
  }
}

/**
 * Confetti falling over the whole page. Follows the Drifting Particles
 * settings. Safe to call more than once.
 */
export function applyConfetti(settings: Record<string, any>): void {
  applyFallingLayers({
    prefix: CONFETTI_ID,
    layers: LAYERS,
    amount: particleAmount(settings),
    draw: drawConfetti,
  });
}
