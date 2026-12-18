import { applyLightStrand, C9_BULB } from "../effects/LightStrand";

export {
  BASE_PATTERN_ID,
  DEFS_ID,
  LAYER_CLASS,
  POST_CLASS,
  HEADER_CLASS,
  STRAND_CLASS,
  STYLE_ID,
  TWINKLE_CLASS,
  TWINKLE_PATTERN_ID,
} from "../effects/LightStrand";

export const CHRISTMAS_PALETTE = "multicolor";

/** [base colour, lit core colour] per bulb. */
const COLORS: [string, string][] = [
  ["#ff2a2a", "#ffc2b8"], // red
  ["#18d455", "#c2ffd2"], // green
  ["#ffb000", "#fff1b8"], // gold
  ["#2f7bff", "#c8dcff"], // blue
  ["#ff6a12", "#ffd4b0"], // orange
];

/** Multicolour C9 Christmas lights along the top of each thread post. */
export function applyChristmasLights(): void {
  applyLightStrand({
    name: CHRISTMAS_PALETTE,
    bulb: C9_BULB,
    colors: COLORS,
    wireColor: "#4b6e3f",
    socketColor: "#2f402f",
  });
}
