import { applyLightStrand, HEART_BULB } from "../effects/LightStrand";
import { SEASONAL_SETTINGS } from "../settings";

export const HEART_PALETTE = "valentine";

/** [base colour, lit core colour] per bulb: reds and pinks. */
const COLORS: [string, string][] = [
  ["#ff2d55", "#ffc2cf"], // red
  ["#ff6fae", "#ffd6ea"], // pink
  ["#e0115f", "#ff9ec4"], // deep pink
  ["#ff9fc8", "#ffe3f0"], // light pink
  ["#ff4f7b", "#ffccd8"], // rose
];

type Settings = Record<string, any>;

/** Heart-shaped lights along the top of each thread post. */
export function applyHeartLights(settings: Settings): void {
  applyLightStrand({
    name: HEART_PALETTE,
    bulb: HEART_BULB,
    colors: COLORS,
    wireColor: "#7a3b52",
    socketColor: "#4a2433",
    // The Twinkle setting applies to every holiday's lights; unset means on
    twinkle: settings[SEASONAL_SETTINGS.TWINKLE] !== false,
  });
}
