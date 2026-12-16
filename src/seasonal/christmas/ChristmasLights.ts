import { applyLightStrand, C9_BULB } from "../effects/LightStrand";
import { CHRISTMAS_PALETTES, SEASONAL_SETTINGS } from "../settings";

export {
  BASE_PATTERN_ID,
  DEFS_ID,
  LAYER_CLASS,
  POST_CLASS,
  STATIC_CLASS,
  STRAND_CLASS,
  STYLE_ID,
  TWINKLE_CLASS,
  TWINKLE_PATTERN_ID,
} from "../effects/LightStrand";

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

type Settings = Record<string, any>;

/** C9 Christmas lights along the top of each thread post, in the chosen colours. */
export function applyChristmasLights(settings: Settings): void {
  const palette = Object.values(CHRISTMAS_PALETTES).includes(
    settings[SEASONAL_SETTINGS.CHRISTMAS_PALETTE]
  )
    ? (settings[SEASONAL_SETTINGS.CHRISTMAS_PALETTE] as CHRISTMAS_PALETTES)
    : CHRISTMAS_PALETTES.MULTICOLOR;

  applyLightStrand({
    name: palette,
    bulb: C9_BULB,
    colors: PALETTES[palette],
    wireColor: "#4b6e3f",
    socketColor: "#2f402f",
    // Unset means the default: twinkle on
    twinkle: settings[SEASONAL_SETTINGS.TWINKLE] !== false,
  });
}
