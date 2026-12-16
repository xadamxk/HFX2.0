import {
  applyLightStrand,
  BulbShape,
  circlePath,
} from "../effects/LightStrand";
import { SEASONAL_SETTINGS } from "../settings";

export const SHAMROCK_PALETTE = "shamrock";

/** Three round leaves and a stem, hanging from the socket. */
export const SHAMROCK_BULB: BulbShape = {
  path: [
    circlePath(0, 9, 3.4),
    circlePath(-3.5, 12.9, 3.4),
    circlePath(3.5, 12.9, 3.4),
    circlePath(0, 11.8, 2.2),
    "M-0.7 14 L0.7 14 L1.8 20.5 L0.4 20.5 Z",
  ].join(" "),
  glow: { cy: 12.5, r: 14 },
  highlight: { cx: -1.2, cy: 7.8, rx: 0.9, ry: 1.4 },
};

/** [base colour, lit core colour] per bulb: greens, with the odd gold one. */
const COLORS: [string, string][] = [
  ["#1fb24a", "#b8f5c8"],
  ["#0f8f3a", "#9fe8b3"],
  ["#3ddc6e", "#d0ffdc"],
  ["#ffc21a", "#fff1b8"],
  ["#22a845", "#bdf2cb"],
];

type Settings = Record<string, any>;

/** Shamrock-shaped lights along the top of each thread post. */
export function applyShamrockLights(settings: Settings): void {
  applyLightStrand({
    name: SHAMROCK_PALETTE,
    bulb: SHAMROCK_BULB,
    colors: COLORS,
    wireColor: "#2f5a2f",
    socketColor: "#1f3a1f",
    // The Twinkle setting applies to every holiday's lights; unset means on
    twinkle: settings[SEASONAL_SETTINGS.TWINKLE] !== false,
  });
}
