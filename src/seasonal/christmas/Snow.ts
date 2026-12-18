import {
  applyFallingLayers,
  DrawContext,
  FallingLayer,
  fallingClasses,
  svg,
} from "../effects/FallingLayers";
import { particleAmount } from "../settings";

const NAMES = fallingClasses("hfx-snow");
export const SNOW_ID = NAMES.container;
export const SNOW_STYLE_ID = NAMES.style;
export const SNOW_LAYER_CLASS = NAMES.layer;
export const SNOW_FALL_CLASS = NAMES.fall;

interface SnowLayer extends FallingLayer {
  minRadius: number;
  maxRadius: number;
}

// Far flakes are small, faint and slow, near ones big and quick, which reads as depth
const LAYERS: SnowLayer[] = [
  {
    name: "far",
    tile: 170,
    pieces: 14,
    minRadius: 0.8,
    maxRadius: 1.4,
    opacity: 0.55,
    fall: 16,
    sway: 9,
  },
  {
    name: "mid",
    tile: 230,
    pieces: 9,
    minRadius: 1.5,
    maxRadius: 2.3,
    opacity: 0.75,
    fall: 12,
    sway: 7,
  },
  {
    name: "near",
    tile: 310,
    pieces: 5,
    minRadius: 2.4,
    maxRadius: 3.6,
    opacity: 0.9,
    fall: 9,
    sway: 5.5,
  },
];

// Snow's own share at every particle amount: the flake counts above, scaled down by 25%
const SNOW_SCALE = 0.75;

type Settings = Record<string, any>;

/** Soft round flakes: a solid centre fading out. */
function drawFlakes({
  layer,
  count,
  random,
  idPrefix,
  defs,
  tile,
}: DrawContext) {
  const { minRadius, maxRadius } = layer as SnowLayer;
  const softId = `${idPrefix}-soft`;
  const soft = svg("radialGradient", { id: softId });
  soft.append(
    svg("stop", { offset: "0%", "stop-color": "#fff", "stop-opacity": 1 }),
    svg("stop", { offset: "60%", "stop-color": "#fff", "stop-opacity": 0.8 }),
    svg("stop", { offset: "100%", "stop-color": "#fff", "stop-opacity": 0 })
  );
  defs.appendChild(soft);

  for (let i = 0; i < count; i++) {
    const radius = minRadius + random() * (maxRadius - minRadius);
    // Kept inside the tile, so no flake is cut in half at a tile edge
    const span = layer.tile - radius * 2;
    tile.appendChild(
      svg("circle", {
        cx: (radius + random() * span).toFixed(1),
        cy: (radius + random() * span).toFixed(1),
        r: radius.toFixed(2),
        fill: `url(#${softId})`,
      })
    );
  }
}

/** Snow falling over the whole page. Safe to call more than once. */
export function applySnow(settings: Settings): void {
  applyFallingLayers({
    prefix: SNOW_ID,
    layers: LAYERS,
    amount: particleAmount(settings),
    scale: SNOW_SCALE,
    draw: drawFlakes,
  });
}
